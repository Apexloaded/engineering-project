import {
  Injectable,
  BadRequestException,
  Logger,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '@/shared/database/prisma/prisma.service';
import {
  Prisma,
  TransactionStatus,
  TransactionType,
  LedgerEntry,
  WalletAccountType,
  SystemWallet,
  UserWallet,
} from '@/generated/prisma/client';
import { CreateEntryDto, TransactionContext } from '../dto';
import { Decimal } from '@prisma/client/runtime/client';

/**
 * Represents a resolved wallet with its current balance state.
 * Used internally to track balance changes within a transaction batch.
 *
 * @interface ResolvedWallet
 * @property {string} id - The wallet UUID (either UserWallet or SystemWallet)
 * @property {Decimal} cachedBalance - The wallet's current cached balance at transaction start
 * @property {boolean} isUser - True if this is a UserWallet, false if SystemWallet
 */
interface ResolvedWallet {
  id: string;
  cachedBalance: Decimal;
  isUser: boolean;
}

/**
 * Configuration constants for dynamic transaction timeout calculation.
 * Timeouts scale with the number of entries to prevent unnecessary waits
 * for small transactions while accommodating large batches.
 */
const BASE_TIMEOUT_MS = 5000; // Minimum timeout for any transaction (5s)
const TIME_PER_ENTRY_MS = 500; // Additional time per entry (500ms per entry)
const MAX_TIMEOUT_MS = 30000; // Hard cap to prevent extremely long waits (30s)

/**
 * LedgerService — Double-Entry Accounting Ledger Implementation
 *
 * This service is the authoritative ledger for all financial transactions in the system.
 * It enforces double-entry accounting principles, ensuring that every transaction is balanced
 * (total debits = total credits) and all changes are atomic.
 *
 * ## Core Responsibilities
 *
 * 1. **Transaction Creation**: Atomically creates balanced transaction entries with idempotency guarantees
 * 2. **Balance Tracking**: Maintains running balances for both user and system wallets
 * 3. **Concurrency Safety**: Handles concurrent requests gracefully (idempotency, no race conditions)
 * 4. **Balance Reversal**: Supports full and partial transaction reversals with state safety
 * 5. **Reconciliation**: Detects and repairs balance discrepancies between cache and ledger
 *
 * ## Architecture
 *
 * **Account ↔ Wallet Mapping**:
 * - Each Account references exactly one wallet (either UserWallet or SystemWallet)
 * - UserWallet: For end-user funds (subject to negative balance restrictions)
 * - SystemWallet: For platform/escrow funds (always allowed, represents platform liability/asset)
 * - The mapping is immutable for a given account
 *
 * **Balance Tracking Strategy**:
 * - cachedBalance: Fast-path balance in the wallet record (updated atomically within transactions)
 * - Ledger sum: Authoritative balance (sum of all completed entries)
 * - Running balance: Historical balance at each ledger entry (seeded from cachedBalance, mutated in-memory during batch)
 *
 * **Transaction Lifecycle**:
 * - PENDING: Transaction created, entries being written
 * - COMPLETED: All entries written, wallet balances flushed to cache
 * - FAILED: An error occurred; idempotency key is free to retry
 * - REVERSED: Transaction has been reversed (immutable state, cannot reverse again)
 *
 * ## Critical Invariants
 *
 * 1. **Double-Entry Balance**: For every transaction, total debits = total credits
 *    - Validated before any DB writes
 *    - Checked at entry creation time
 * 2. **Atomicity**: A transaction either fully succeeds or fully fails (no partial writes)
 * 3. **Idempotency**: Same idempotencyKey always returns the same result
 *    - Enforced via DB unique constraint + retry logic for P2002 collisions
 * 4. **No Negative User Balances**: User wallets must never go below zero
 *    - Validated before write phase
 *    - System wallets have no such restriction
 * 5. **Wallet Consistency**: cachedBalance always equals sum of completed ledger entries
 *    - Updated atomically with entry writes
 *    - Reconciliation detects/repairs drift
 *
 * ## Concurrency Considerations
 *
 * - Multiple simultaneous transactions are safe; each runs in its own DB transaction
 * - Idempotency key collisions are handled explicitly (P2002 catch block)
 * - Running balance cache is in-memory only; not shared across transactions
 * - cachedBalance updates are atomic with entry writes
 *
 * @example
 * ```ts
 * const { transactionId, entries } = await ledgerService.createTransaction(
 *   [
 *     { debitAccountId: userA, creditAccountId: userB, amount: new Decimal('100.00'), currencyCode: 'USD' },
 *     { debitAccountId: userB, creditAccountId: escrow, amount: new Decimal('2.50'), currencyCode: 'USD' },
 *   ],
 *   { transactionType: TransactionType.TRANSFER, idempotencyKey: 'txn_123', currencyCode: 'USD' }
 * );
 * ```
 *
 * @injectable
 */
@Injectable()
export class LedgerService {
  private readonly logger = new Logger(LedgerService.name);
  constructor(private prisma: PrismaService) {}

  /**
   * Calculate a dynamic timeout based on the number of ledger entries.
   *
   * Prevents inefficient waits: small transactions don't wait 30s, while large batches
   * get sufficient time. Formula: BASE (5s) + (entryCount * 500ms), capped at 30s.
   *
   * @param {number} entryCount - Number of ledger entries in the transaction
   * @returns {number} Timeout in milliseconds
   *
   * @example
   * ```ts
   * calculateTimeout(10) // => 10,000 (5s base + 5s for 10 entries)
   * calculateTimeout(100) // => 30,000 (capped at max)
   * ```
   */
  private calculateTimeout(entryCount: number): number {
    const timeout = BASE_TIMEOUT_MS + entryCount * TIME_PER_ENTRY_MS;
    return Math.min(timeout, MAX_TIMEOUT_MS);
  }

  /**
   * Create a balanced double-entry transaction atomically.
   *
   * This is the **primary** method for ledger entry creation. It enforces strict
   * double-entry accounting (debits = credits), validates against negative balances,
   * and handles concurrent requests gracefully via idempotency.
   *
   * ## Behavior by Idempotency Key Status
   *
   * 1. **COMPLETED**: Returns cached result (idempotent replay)
   * 2. **PENDING**: Throws conflict (concurrent request in flight)
   * 3. **FAILED**: Retries (replaces stale record, tries again)
   * 4. **Not Found**: Creates new transaction
   *
   * ## High-Level Flow
   *
   * 1. Validate input (entries, balance, duplicate accounts)
   * 2. Pre-check idempotency key (fast-path for replays)
   * 3. Start DB transaction:
   *    a. Batch-fetch all referenced accounts and wallets (no N+1)
   *    b. Verify negative balance protection (per-wallet sum before writes)
   *    c. Create LedgerTransaction header (PENDING status)
   *    d. Initialize in-memory balance cache from cachedBalance
   *    e. Write each LedgerEntry, mutating cache as we go
   *    f. Flush final balance to all affected wallets in parallel
   *    g. Mark transaction as COMPLETED
   * 4. Handle P2002 race condition: return winner's committed result
   *
   * ## Key Optimizations
   *
   * - **No N+1**: Single batch query for all accounts, wallets (not per-entry)
   * - **In-Memory Cache**: Subsequent entries see prior mutations without DB reads
   * - **Parallel Wallet Updates**: All balance writes happen in parallel
   * - **Dynamic Timeout**: Scales with entry count (not a fixed 30s wait)
   *
   * @param {CreateEntryDto[]} entries - List of debit/credit pairs to create
   * @param {TransactionContext} context - Transaction metadata (type, idempotency key, currency)
   * @param {Prisma.TransactionClient?} prismaClient - Optional outer transaction (for composition)
   *
   * @returns {Promise<{ transactionId: string; entries: LedgerEntry[] }>}
   *   - transactionId: Unique UUID of the created transaction
   *   - entries: Array of created LedgerEntry records
   *
   * @throws {BadRequestException}
   *   - If entries array is empty
   *   - If debit and credit account are the same
   *   - If entries don't balance (debits ≠ credits)
   *   - If multiple currencies used
   *   - If account(s) not found
   *   - If wallet has insufficient balance (user wallets only)
   *   - If PENDING transaction already in progress
   *
   * @throws {ConflictException}
   *   - If concurrent transaction with same idempotency key is in progress
   *
   * @example
   * ```ts
   * // Simple transfer: Alice sends $100 to Bob
   * const result = await ledgerService.createTransaction(
   *   [
   *     {
   *       debitAccountId: aliceAcctId,
   *       creditAccountId: bobAcctId,
   *       amount: new Decimal('100.00'),
   *       currencyCode: 'USD',
   *       description: 'Payment'
   *     }
   *   ],
   *   {
   *     transactionType: TransactionType.TRANSFER,
   *     idempotencyKey: 'transfer_123',
   *     currencyCode: 'USD',
   *     metadata: { orderId: 'order_456' }
   *   }
   * );
   * ```
   */
  async createTransaction(
    entries: CreateEntryDto[],
    context: TransactionContext,
    prismaClient?: Prisma.TransactionClient,
  ): Promise<{ transactionId: string; entries: LedgerEntry[] }> {
    // ── Input validation (cheap, before any DB IO) ─────────────────────────
    // Performs synchronous checks: non-empty array, required fields, positive amounts,
    // distinct accounts, single currency, and balanced debits/credits.
    this.validateEntries(entries);

    // ── Idempotency pre-check ─────────────────────────────────────────────
    // Fast check to see if this work has already been done. The DB unique constraint
    // on idempotencyKey is the authoritative guard; this just avoids an unnecessary
    // write round-trip on replay.  Any concurrent collision is caught in the try/catch below.
    const client = prismaClient ?? this.prisma;

    const existing = await client.ledgerTransaction.findUnique({
      where: { idempotencyKey: context.idempotencyKey },
    });

    if (existing) {
      switch (existing.status) {
        case TransactionStatus.COMPLETED: {
          // Replay: idempotent request for an already-completed transaction.
          // Fetch and return the prior result.
          const existingEntries = await client.ledgerEntry.findMany({
            where: { transactionId: existing.id },
          });
          return { transactionId: existing.id, entries: existingEntries };
        }

        case TransactionStatus.PENDING:
          // Concurrent request collision: another request with the same idempotency key
          // is currently in flight. Reject to force the client to retry.
          throw new BadRequestException(
            'Transaction already in progress (concurrent request detected)',
          );

        case TransactionStatus.FAILED:
          // A prior attempt with the same idempotency key failed. Log it and continue
          // to retry below. The stale FAILED record will be cleaned up inside execute().
          this.logger.warn(
            `Retrying previously FAILED transaction — idempotencyKey: ${context.idempotencyKey}, ` +
              `reason: ${existing.failureReason ?? 'unknown'}`,
          );
          break;
      }
    }

    // ── Atomic write ──────────────────────────────────────────────────────
    // All logic inside execute() runs within a single DB transaction.
    // Either everything succeeds and is committed, or everything rolls back.
    const execute = async (tx: Prisma.TransactionClient) => {
      // If we're retrying a FAILED transaction, delete the stale record so the
      // unique constraint on idempotencyKey doesn't block re-insertion.
      if (existing?.status === TransactionStatus.FAILED) {
        await tx.ledgerTransaction.delete({ where: { id: existing.id } });
      }

      // Collect the full set of account IDs referenced by all entries and resolve
      // them in two queries (accounts, then wallets), rather than one query-pair per
      // entry inside the loop.
      const allAccountIds = entries.flatMap((e) => [
        e.debitAccountId,
        e.creditAccountId,
      ]);
      const uniqueAccountIds = [...new Set(allAccountIds)];

      const accounts = await tx.account.findMany({
        where: { id: { in: uniqueAccountIds } },
        select: { id: true, userWalletId: true, systemWalletId: true },
      });

      console.log(accounts)

      // Verify all referenced accounts exist (fail fast if any are missing).
      if (accounts.length !== uniqueAccountIds.length) {
        const found = new Set(accounts.map((a) => a.id));
        const missing = uniqueAccountIds.filter((id) => !found.has(id));
        throw new BadRequestException(
          `Account(s) not found: ${missing.join(', ')}`,
        );
      }

      // Collect distinct wallet IDs per type to minimize DB round-trips.
      // Group by wallet type so we can fetch UserWallet and SystemWallet in parallel.
      const userWalletIds = [
        ...new Set(
          accounts.filter((a) => a.userWalletId).map((a) => a.userWalletId!),
        ),
      ];
      const systemWalletIds = [
        ...new Set(
          accounts
            .filter((a) => a.systemWalletId)
            .map((a) => a.systemWalletId!),
        ),
      ];

      // Parallel wallet fetches: fetch both types simultaneously.
      const [userWallets, systemWallets] = await Promise.all([
        userWalletIds.length
          ? tx.userWallet.findMany({ where: { id: { in: userWalletIds } } })
          : Promise.resolve([] as UserWallet[]),
        systemWalletIds.length
          ? tx.systemWallet.findMany({
              where: { id: { in: systemWalletIds } },
            })
          : Promise.resolve([] as SystemWallet[]),
      ]);

      // Build accountId → ResolvedWallet lookup.
      // Maps each account to its wallet details (balance, type).
      const walletByAccountId = new Map<string, ResolvedWallet>();

      for (const account of accounts) {
        // Resolve wallet type from FK presence (userWalletId or systemWalletId),
        // not from account.type enum, which can be stale or incorrect.
        if (account.userWalletId) {
          const w = userWallets.find((uw) => uw.id === account.userWalletId);
          if (!w)
            throw new BadRequestException(
              `UserWallet ${account.userWalletId} not found for account ${account.id}`,
            );
          walletByAccountId.set(account.id, {
            id: w.id,
            cachedBalance: w.cachedBalance,
            isUser: true,
          });
        } else if (account.systemWalletId) {
          const w = systemWallets.find(
            (sw) => sw.id === account.systemWalletId,
          );
          if (!w)
            throw new BadRequestException(
              `SystemWallet ${account.systemWalletId} not found for account ${account.id}`,
            );
          walletByAccountId.set(account.id, {
            id: w.id,
            cachedBalance: w.cachedBalance,
            isUser: false,
          });
        } else {
          throw new BadRequestException(
            `Account ${account.id} has no associated wallet`,
          );
        }
      }

      // Aggregate the net debit per wallet across ALL entries before writing anything.
      // This ensures a multi-entry batch can't slip through with individually valid
      // amounts that cumulatively overdraft a user wallet.
      //
      // Example: if a user has $100 and two entries each withdraw $80, this guard
      // prevents both from succeeding (total would be -$60).
      const netDebitByWalletId = new Map<string, Decimal>();
      for (const entry of entries) {
        const dw = walletByAccountId.get(entry.debitAccountId)!;
        netDebitByWalletId.set(
          dw.id,
          (netDebitByWalletId.get(dw.id) ?? new Decimal(0)).add(entry.amount),
        );
      }
      for (const [walletId, netDebit] of netDebitByWalletId) {
        // Find wallet info — all debit accounts are in walletByAccountId
        const wallet = [...walletByAccountId.values()].find(
          (w) => w.id === walletId,
        )!;
        // Only user wallets have balance restrictions; system wallets are platform liabilities.
        if (wallet.isUser && wallet.cachedBalance.lessThan(netDebit)) {
          throw new BadRequestException(
            `Insufficient balance in wallet ${walletId}: ` +
              `available ${wallet.cachedBalance.toFixed(2)}, required ${netDebit.toFixed(2)}`,
          );
        }
      }

      // ── Create the transaction header (PENDING) ───────────────────────────
      // The transaction record tracks metadata and lifecycle state.
      // Status starts as PENDING and transitions to COMPLETED once all entries are written.
      const totalAmount = entries.reduce(
        (sum, e) => sum.add(e.amount),
        new Decimal(0),
      );

      const transaction = await tx.ledgerTransaction.create({
        data: {
          transactionType: context.transactionType,
          status: TransactionStatus.PENDING,
          idempotencyKey: context.idempotencyKey,
          totalAmount,
          currencyCode: context.currencyCode,
          // Explicit null coalescing prevents Prisma omitting the column
          // (which would leave it NULL instead of an empty JSON object).
          metadata: context.metadata ?? Prisma.JsonNull,
          walletCommandId: context.walletCommandId ?? null,
        },
      });

      // ── In-memory running balance cache ───────────────────────────────────
      // Keyed by wallet.id. Seeded from cachedBalance at the start of this tx.
      // Each entry mutates the cache so that sequential entries in the same
      // batch see each other's balance mutations without a DB round-trip.
      //
      // This is critical for performance and correctness:
      // - Performance: avoid O(n) DB reads for running balance lookups
      // - Correctness: entries in the same batch are instantly aware of prior
      //   balance mutations (e.g., entry #2 sees balance after entry #1)
      const balanceCache = new Map<string, Decimal>();
      for (const wallet of walletByAccountId.values()) {
        if (!balanceCache.has(wallet.id)) {
          balanceCache.set(wallet.id, wallet.cachedBalance);
        }
      }

      // ── Write ledger entries ──────────────────────────────────────────────
      // Each entry is a physical row in the ledger. We create them sequentially
      // within the same DB transaction so they're all-or-nothing (atomic).
      const entriesCreated: LedgerEntry[] = [];

      for (const [index, entry] of entries.entries()) {
        const debitWallet = walletByAccountId.get(entry.debitAccountId)!;
        const creditWallet = walletByAccountId.get(entry.creditAccountId)!;

        // Fetch the prior balance from cache (not DB).
        const prevDebitBalance = balanceCache.get(debitWallet.id)!;
        const prevCreditBalance = balanceCache.get(creditWallet.id)!;

        // Calculate new balances after this entry.
        // Debit: losing money (subtract)
        // Credit: gaining money (add)
        const newDebitBalance = prevDebitBalance.sub(entry.amount);
        const newCreditBalance = prevCreditBalance.add(entry.amount);

        // Mutate cache immediately — subsequent entries in this batch see the
        // updated balance without a DB read.
        balanceCache.set(debitWallet.id, newDebitBalance);
        balanceCache.set(creditWallet.id, newCreditBalance);

        const newEntry = await tx.ledgerEntry.create({
          data: {
            transactionId: transaction.id,
            debitAccountId: entry.debitAccountId,
            creditAccountId: entry.creditAccountId,
            amount: entry.amount,
            currencyCode: entry.currencyCode,
            description: entry.description ?? null,
            metadata: entry.metadata ?? Prisma.JsonNull,
            entrySequence: index, // Order within the transaction batch
            // Convention: runningBalance stores the debit account's post-entry balance.
            // The credit account's running balance is tracked in balanceCache and
            // flushed to cachedBalance on the wallet below.
            runningBalance: newDebitBalance,
          },
        });

        entriesCreated.push(newEntry);
      }

      // Compute the final balance once per wallet and flush in parallel.
      // This avoids redundant writes and parallelizes all updates.
      const walletUpdatePromises: Promise<unknown>[] = [];
      const flushed = new Set<string>(); // Track which wallets we've already queued

      for (const wallet of walletByAccountId.values()) {
        if (flushed.has(wallet.id)) continue;
        flushed.add(wallet.id);

        const finalBalance = balanceCache.get(wallet.id)!;
        const now = new Date();

        walletUpdatePromises.push(
          wallet.isUser
            ? tx.userWallet.update({
                where: { id: wallet.id },
                data: { cachedBalance: finalBalance, lastSyncedAt: now },
              })
            : tx.systemWallet.update({
                where: { id: wallet.id },
                data: { cachedBalance: finalBalance, lastSyncedAt: now },
              }),
        );
      }

      // Execute all wallet updates in parallel (still within same DB transaction).
      await Promise.all(walletUpdatePromises);

      // Mark transaction as COMPLETED. This is the last write; once committed,
      // the transaction is durable and can be returned to the client.
      await tx.ledgerTransaction.update({
        where: { id: transaction.id },
        data: {
          status: TransactionStatus.COMPLETED,
          completedAt: new Date(),
        },
      });

      return { transactionId: transaction.id, entries: entriesCreated };
    };

    // ── Begin DB transaction with dynamic timeout ──────────────────────────
    // If a prismaClient is provided, we're composing inside an outer transaction
    // (e.g., called from createReversal). Otherwise, start a new transaction.
    try {
      const timeout = this.calculateTimeout(entries.length);
      return prismaClient
        ? await execute(prismaClient)
        : await this.prisma.$transaction(execute, { timeout });
    } catch (err: unknown) {
      // Handle concurrent idempotency key collision gracefully.
      // Two requests that both pass the pre-check simultaneously will race at
      // ledgerTransaction.create; the loser gets P2002 (unique constraint violation).
      // We recover by returning the winner's committed result instead of throwing a 500.
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        const settled = await this.prisma.ledgerTransaction.findUnique({
          where: { idempotencyKey: context.idempotencyKey },
          include: { entries: true },
        });

        if (settled?.status === TransactionStatus.COMPLETED) {
          return { transactionId: settled.id, entries: settled.entries };
        }

        throw new ConflictException(
          'Concurrent transaction with the same idempotency key is in progress. Retry shortly.',
        );
      }

      throw err;
    }
  }

  /**
   * Get the authoritative balance for an account by summing all completed ledger entries.
   *
   * This is the **definitive** balance (not a cache). It queries the ledger to compute:
   * `balance = sum(credits) - sum(debits) where status = COMPLETED`
   *
   * This method is slower than getBalanceFast but always accurate. Use it for:
   * - Periodic audits / reconciliation
   * - High-precision balance queries (e.g., before large transactions)
   * - Recovery from cache discrepancies
   *
   * ## Performance
   *
   * - **Time Complexity**: O(log n) with proper indexes (two aggregate queries)
   * - **Isolation**: Runs inside a read transaction to prevent mid-query changes
   *
   * ## Implementation Notes
   *
   * Both aggregates run inside $transaction to ensure read consistency:
   * a concurrent entry completion between reads could otherwise produce
   * an inconsistent sum (e.g., credits see the new entry, debits don't yet).
   *
   * @param {string} accountId - The account UUID to query
   * @returns {Promise<Decimal>} The computed balance (can be negative for overdrafts)
   * @throws {BadRequestException} If account not found
   *
   * @example
   * ```ts
   * const balance = await ledgerService.getBalance(accountId);
   * console.log(balance.toFixed(2)); // => "150.25"
   * ```
   */
  async getBalance(accountId: string): Promise<Prisma.Decimal> {
    // Verify account exists (fail fast if not).
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: { id: true },
    });

    if (!account) {
      throw new BadRequestException('Account not found');
    }

    // Run both aggregates within a read transaction for consistency.
    const [credits, debits] = await this.prisma.$transaction([
      this.prisma.ledgerEntry.aggregate({
        where: {
          creditAccountId: accountId,
          transaction: { status: TransactionStatus.COMPLETED },
        },
        _sum: { amount: true },
      }),
      this.prisma.ledgerEntry.aggregate({
        where: {
          debitAccountId: accountId,
          transaction: { status: TransactionStatus.COMPLETED },
        },
        _sum: { amount: true },
      }),
    ]);

    const creditSum = credits._sum.amount ?? new Prisma.Decimal(0);
    const debitSum = debits._sum.amount ?? new Prisma.Decimal(0);

    // Double-entry principle: balance = inflows (credits) - outflows (debits)
    return creditSum.sub(debitSum);
  }

  /**
   * Get balance with cached optimization and automatic refresh.
   *
   * Fast-path for balance queries. Returns the wallet's cachedBalance if recent (< 5 min),
   * otherwise recomputes from the ledger and persists the fresh value.
   *
   * ## Cache Strategy
   *
   * - **Cache Hit** (< 5 min old): Return immediately (zero DB cost)
   * - **Cache Miss** (stale): Recompute via getBalance(), update wallet, return new value
   * - **No Cache Age**: Compute and cache on first call
   *
   * ## When to Use
   *
   * - Balance queries in high-throughput paths (API responses, dashboards)
   * - Acceptable staleness of < 5 minutes
   * - When exact-balance guarantees are not required
   *
   * ## When NOT to Use
   *
   * - Before large debits (balance might be stale; use getBalance() instead)
   * - During reconciliation (always use getBalance() for authoritative)
   * - In compliance/audit contexts (always use getBalance())
   *
   * @param {string} accountId - The account UUID to query
   * @returns {Promise<Decimal>} The cached or freshly computed balance
   * @throws {BadRequestException} If account or wallet not found
   *
   * @example
   * ```ts
   * // Fast balance query (likely returns cached value)
   * const balance = await ledgerService.getBalanceFast(accountId);
   *
   * // If cache is stale (> 5 min), automatically refreshes:
   * // 1. Sums ledger entries
   * // 2. Updates wallet.cachedBalance
   * // 3. Returns the new value
   * ```
   */
  async getBalanceFast(accountId: string): Promise<Prisma.Decimal> {
    // Fetch account with wallet binding.
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: { userWalletId: true, systemWalletId: true, type: true },
    });

    if (!account) {
      throw new BadRequestException('Account not found');
    }

    const isUser = account.type === WalletAccountType.USER_WALLET;
    const walletId = account.userWalletId ?? account.systemWalletId;
    if (!walletId) {
      throw new BadRequestException('Associated wallet not found for account');
    }

    // Fetch wallet with cache metadata.
    const wallet = isUser
      ? await this.prisma.userWallet.findUnique({
          where: { id: walletId },
          select: { cachedBalance: true, lastSyncedAt: true },
        })
      : await this.prisma.systemWallet.findUnique({
          where: { id: walletId },
          select: { cachedBalance: true, lastSyncedAt: true },
        });

    if (!wallet) {
      throw new BadRequestException('Wallet not found for account');
    }

    // If cached balance is recent (< 5 minutes), return it immediately.
    const cacheAge = Date.now() - wallet.lastSyncedAt.getTime();
    if (cacheAge < 5 * 60 * 1000) {
      return wallet.cachedBalance;
    }

    // Cache is stale. Recompute from the ledger and persist the fresh value.
    const balance = await this.getBalance(accountId);
    const now = new Date();

    await (isUser
      ? this.prisma.userWallet.update({
          where: { id: walletId },
          data: { cachedBalance: balance, lastSyncedAt: now },
        })
      : this.prisma.systemWallet.update({
          where: { id: walletId },
          data: { cachedBalance: balance, lastSyncedAt: now },
        }));

    return balance;
  }

  /**
   * Reconcile cached wallet balances with the authoritative ledger.
   *
   * Detects and repairs balance discrepancies that may arise from bugs, failed writes,
   * or manual database changes. Should be run periodically (e.g., hourly) to maintain
   * system integrity.
   *
   * ## Behavior
   *
   * Compares cachedBalance to the sum of completed ledger entries for each account:
   * - **Match**: Account is consistent; no action
   * - **Mismatch**: Logs discrepancy, updates cachedBalance to match ledger
   *
   * ## Usage
   *
   * **Full reconciliation** (all accounts, batched):
   * ```ts
   * const { reconciled, mismatches } = await ledgerService.reconcileBalances();
   * if (mismatches.length > 0) {
   *   logger.warn(`Fixed ${mismatches.length} balance discrepancies`);
   *   for (const m of mismatches) {
   *     logger.error(`Account ${m.accountId}`, m); // log each mismatch
   *   }
   * }
   * ```
   *
   * **Targeted reconciliation** (specific accounts):
   * ```ts
   * const { reconciled, mismatches } = await ledgerService.reconcileBalances([acctId1, acctId2]);
   * ```
   *
   * ## Notes
   *
   * - The ledger is the **source of truth**; reconciliation always trusts the ledger
   * - No entries are modified; only cachedBalance is updated
   * - Reconciliation is non-blocking; can run concurrent with transactions
   * - Large reconciliations are batched to avoid OOM/timeout (takes 100-1000 accounts per call)
   *
   * @param {string[]} accountIds - Optional list of specific account UUIDs to reconcile
   *   If omitted, reconciles up to 1000 accounts (call multiple times for complete sweep)
   *
   * @returns {Promise<{ reconciled: number; mismatches: Array<...> }>}
   *   - reconciled: Count of accounts with correct balance
   *   - mismatches: Array of discrepancies found (and fixed)
   *     * accountId: UUID of the account
   *     * cachedBalance: The (now stale) value we found
   *     * actualBalance: The correct balance per ledger
   *     * discrepancy: Difference (actualBalance - cachedBalance)
   *
   * @example
   * ```ts
   * // Periodic reconciliation task
   * setInterval(async () => {
   *   const result = await ledgerService.reconcileBalances();
   *   if (result.mismatches.length > 0) {
   *     console.warn(`Reconciliation fixed ${result.mismatches.length} discrepancies`);
   *   }
   * }, 60_000); // Every minute
   * ```
   */
  async reconcileBalances(accountIds?: string[]): Promise<{
    reconciled: number;
    mismatches: Array<{
      accountId: string;
      cachedBalance: Decimal;
      actualBalance: Decimal;
      discrepancy: Decimal;
    }>;
  }> {
    // Fetch accounts to reconcile (either specified list or a batch of 1000).
    const accounts = accountIds
      ? await this.prisma.account.findMany({
          where: { id: { in: accountIds } },
          select: {
            id: true,
            userWalletId: true,
            systemWalletId: true,
            type: true,
          },
        })
      : await this.prisma.account.findMany({
          select: {
            id: true,
            userWalletId: true,
            systemWalletId: true,
            type: true,
          },
          take: 1000, // Limit batch size to avoid timeout / OOM
        });

    const mismatches: Array<{
      accountId: string;
      cachedBalance: Decimal;
      actualBalance: Decimal;
      discrepancy: Decimal;
    }> = [];

    // Check each account's cached balance against ledger.
    for (const account of accounts) {
      const walletId = account.userWalletId || account.systemWalletId;
      if (!walletId) continue; // Skip accounts with no wallet.

      // Fetch wallet's current cached balance.
      const wallet =
        account.type === WalletAccountType.USER_WALLET
          ? await this.prisma.userWallet.findUnique({
              where: { id: walletId },
              select: { cachedBalance: true },
            })
          : await this.prisma.systemWallet.findUnique({
              where: { id: walletId },
              select: { cachedBalance: true },
            });

      if (!wallet) continue;

      // Compute authoritative balance from ledger.
      const actualBalance = await this.getBalance(account.id);

      // Compare: if they don't match, log and fix.
      if (!actualBalance.equals(wallet.cachedBalance)) {
        mismatches.push({
          accountId: account.id,
          cachedBalance: wallet.cachedBalance,
          actualBalance,
          discrepancy: actualBalance.sub(wallet.cachedBalance),
        });

        // Auto-fix: update cachedBalance to match the ledger.
        if (account.type === WalletAccountType.USER_WALLET) {
          await this.prisma.userWallet.update({
            where: { id: walletId },
            data: {
              cachedBalance: actualBalance,
              lastSyncedAt: new Date(),
            },
          });
        } else {
          await this.prisma.systemWallet.update({
            where: { id: walletId },
            data: {
              cachedBalance: actualBalance,
              lastSyncedAt: new Date(),
            },
          });
        }
      }
    }

    return {
      reconciled: accounts.length - mismatches.length,
      mismatches,
    };
  }

  /**
   * Create a reversal (chargeback/void) for a previously completed transaction.
   *
   * Reverses a transaction by creating a new transaction with debit/credit sides swapped.
   * Supports both full reversals (all entries) and partial reversals (subset of entries).
   *
   * ## Reversal Rules
   *
   * 1. Original transaction must be COMPLETED (not PENDING, FAILED, or already REVERSED)
   * 2. Cannot reverse an already-reversed transaction (idempotent guard)
   * 3. Full reversal: All entries are reversed
   * 4. Partial reversal: Only entries matching specified accountIds are reversed
   * 5. Reversal creates a new transaction with type REVERSAL
   *
   * ## Reversal Mechanics
   *
   * For each entry to reverse:
   * - debit account of original becomes credit account of reversal
   * - credit account of original becomes debit account of reversal
   * - amount stays the same (both sides still balanced)
   *
   * Example: Original `debit A 100, credit B 100` becomes `debit B 100, credit A 100`
   *
   * ## Composition & Atomicity
   *
   * Reversal is composed inside a single outer transaction, ensuring:
   * - Original transaction marked REVERSED atomically with reversal entries created
   * - If reversal creation fails, original remains COMPLETED (safe to retry)
   * - All-or-nothing semantics
   *
   * ## Idempotency
   *
   * Reversal key format:
   * - Full: `reversal:${originalId}`
   * - Partial: `reversal:${originalId}:partial:${stableHash(accountIds)}`
   *
   * This ensures replaying the same reversal request idempotently returns the same result.
   *
   * @param {string} originalTransactionId - UUID of transaction to reverse
   * @param {string} reason - Human-readable reason for the reversal (e.g., "Customer disputed charge")
   * @param {object?} partial - Optional partial reversal spec
   *   @param {string[]} partial.accountIds - List of account IDs to reverse (only entries
   *     involving these accounts are reversed; others remain)
   *
   * @returns {Promise<string>} The reversalTransactionId (the new transaction that reversed the original)
   *
   * @throws {BadRequestException}
   *   - Original transaction not found
   *   - Original is not COMPLETED
   *   - Original is already reversed
   *   - Partial reversal specifies no matching entries
   *   - Reversal is marked as non-reversible
   *
   * @example
   * ```ts
   * // Full reversal
   * const reversalId = await ledgerService.createReversal(txnId, 'Customer disputed charge');
   *
   * // Partial reversal: only undo Alice's portion of a multi-party transaction
   * const reversalId = await ledgerService.createReversal(txnId, 'Partial refund', {
   *   accountIds: [aliceAcctId]
   * });
   * ```
   */
  async createReversal(
    originalTransactionId: string,
    reason: string,
    partial?: { accountIds: string[] },
  ): Promise<string> {
    // Reversal logic runs inside a single DB transaction for atomicity.
    return this.prisma.$transaction(
      async (tx) => {
        // Fetch original transaction including all entries.
        const original = await tx.ledgerTransaction.findUnique({
          where: { id: originalTransactionId },
          include: { entries: true },
        });

        if (!original) {
          throw new BadRequestException('Original transaction not found');
        }

        // Can only reverse COMPLETED transactions.
        if (original.status !== TransactionStatus.COMPLETED) {
          throw new BadRequestException(
            'Can only reverse completed transactions',
          );
        }

        // Check reversal eligibility via metadata.
        // Some transactions may be marked as non-reversible (e.g., irreversible transfers).
        const reversalMetadata = (original.metadata as any)?.reversalLocked;
        if (reversalMetadata) {
          throw new BadRequestException(
            'This transaction cannot be reversed (locked from further modifications)',
          );
        }

        // Check if already reversed with atomic flag.
        // Prevents double-reversal (trying to reverse an already-reversed transaction).
        if (original.reversedByTransactionId) {
          throw new BadRequestException(
            'Transaction has already been reversed',
          );
        }

        // Atomically claim this transaction for reversal. If another request is
        // reversing the same transaction concurrently, updateMany will return count=0
        // and we'll detect the collision below.
        const claimed = await tx.ledgerTransaction.updateMany({
          where: {
            id: originalTransactionId,
            reversedByTransactionId: null, // Not yet reversed
            status: TransactionStatus.COMPLETED, // Still completed
          },
          data: { status: TransactionStatus.REVERSED },
        });

        if (claimed.count === 0) {
          throw new BadRequestException(
            'Transaction has already been reversed (concurrent request)',
          );
        }

        // Determine which entries to reverse.
        const entriesToReverse = partial
          ? original.entries.filter(
              (e) =>
                (e.debitAccountId &&
                  partial.accountIds.includes(e.debitAccountId)) ||
                (e.creditAccountId &&
                  partial.accountIds.includes(e.creditAccountId)),
            )
          : original.entries; // Full reversal: all entries

        if (entriesToReverse.length === 0) {
          throw new BadRequestException(
            `No entries matched the specified accountIds for partial reversal`,
          );
        }

        // Create reversed entries by swapping debit ↔ credit.
        const reversedEntries: CreateEntryDto[] = entriesToReverse.map(
          (entry) => {
            return {
              debitAccountId: entry.creditAccountId!, // Credit becomes debit
              creditAccountId: entry.debitAccountId!, // Debit becomes credit
              amount: entry.amount, // Amount unchanged (still balanced)
              currencyCode: entry.currencyCode,
              description: `Reversal: ${reason}`,
              metadata: {
                originalEntryId: entry.id,
                originalTransactionId: original.id,
              },
            };
          },
        );

        // Generate idempotency key for reversal (stable across replays).
        // Include hash of account IDs for partial reversals.
        const reversalIdempotencyKey = partial
          ? `reversal:${originalTransactionId}:partial:${this.stableHash(partial.accountIds)}`
          : `reversal:${originalTransactionId}`;

        // Create the reversal transaction. This is composed inside the same outer
        // transaction (tx parameter), so it's all-or-nothing with marking the original as REVERSED.
        const reversal = await this.createTransaction(
          reversedEntries,
          {
            transactionType: TransactionType.REVERSAL,
            idempotencyKey: reversalIdempotencyKey,
            currencyCode: original.currencyCode,
            metadata: { reason, originalTransactionId },
          },
          tx, // Pass outer transaction for composition
        );

        // Mark original as reversed (immutable). Include metadata for audit trail.
        await tx.ledgerTransaction.update({
          where: { id: originalTransactionId },
          data: {
            status: TransactionStatus.REVERSED,
            reversedByTransactionId: reversal.transactionId,
            metadata: {
              ...(original.metadata as any),
              reversedAt: new Date().toISOString(),
              partial: !!partial,
              reversalReason: reason,
              reversalLocked: true, // Prevent double-reversal
            },
          },
        });

        this.logger.log(
          `Transaction ${originalTransactionId} reversed by ${reversal.transactionId}`,
        );

        return reversal.transactionId;
      },
      { timeout: MAX_TIMEOUT_MS },
    );
  }

  /**
   * Validate a list of ledger entries for structural and balance correctness.
   *
   * This is a synchronous pre-check before any database work. It verifies:
   * 1. Non-empty list
   * 2. All entries have required fields (debit, credit, amount, currency)
   * 3. All amounts are positive
   * 4. Debit and credit are different accounts
   * 5. All entries use the same currency
   * 6. Total debits equal total credits (balanced)
   *
   * This is called at the start of createTransaction and as a standalone validator.
   *
   * @param {CreateEntryDto[]} entries - Array of entries to validate
   * @throws {BadRequestException} If any validation fails (descriptive message)
   *
   * @private
   */
  private validateEntries(entries: CreateEntryDto[]): void {
    // Empty list check.
    if (!entries || entries.length === 0) {
      throw new BadRequestException('At least one ledger entry is required');
    }

    // Per-entry validation: required fields, positive amounts, distinct accounts.
    for (const e of entries) {
      if (!e.debitAccountId || !e.creditAccountId) {
        throw new BadRequestException(
          'Both debitAccountId and creditAccountId must be provided',
        );
      }
      if (e.amount.lessThanOrEqualTo(0)) {
        throw new BadRequestException('Entry amount must be greater than zero');
      }
      if (e.debitAccountId === e.creditAccountId) {
        throw new BadRequestException(
          'Debit and credit accounts cannot be the same',
        );
      }
    }

    // Single-currency check: all entries must use the same currency code.
    const currencies = new Set(entries.map((e) => e.currencyCode));
    if (currencies.size > 1) {
      throw new BadRequestException(
        `All entries must use the same currency. Found: ${[...currencies].join(', ')}`,
      );
    }

    // Double-entry balance check: sum all debits and credits across the entry set.
    // If the transaction is balanced, each account's net change sums to zero.
    const netByAccount = new Map<string, Decimal>();
    const set = (id: string, delta: Decimal) =>
      netByAccount.set(id, (netByAccount.get(id) ?? new Decimal(0)).add(delta));

    for (const e of entries) {
      set(e.debitAccountId, e.amount.negated()); // Debit: negative flow
      set(e.creditAccountId, e.amount); // Credit: positive flow
    }

    let net = new Decimal(0);
    for (const v of netByAccount.values()) net = net.add(v);

    // CRITICAL: Net must be zero (balanced), within rounding tolerance.
    if (!net.equals(0)) {
      throw new BadRequestException(
        'Transaction is unbalanced: total debits do not equal total credits',
      );
    }
  }

  /**
   * Generate a stable hash for a list of account IDs.
   *
   * Used to create deterministic idempotency keys for partial reversals.
   * Ensures the same set of account IDs always produces the same hash,
   * even if provided in different order.
   *
   * ## Algorithm
   *
   * Uses FNV-1a 32-bit hashing:
   * 1. Sort input IDs to ensure order-independence
   * 2. Join with null byte (safe separator in UUIDs)
   * 3. Apply FNV-1a hash (fast, good distribution for small inputs)
   * 4. Return as 8-character hex string
   *
   * ## Properties
   *
   * - **Deterministic**: Same input always produces same output
   * - **Stable**: Order-independent (sorted before hashing)
   * - **Fast**: O(n) where n is total character length
   * - **Collision-resistant**: 32-bit space sufficient for account ID sets
   *
   * @param {string[]} ids - List of account UUIDs
   * @returns {string} Hexadecimal hash (8 characters, e.g., "a3f42b1c")
   *
   * @private
   *
   * @example
   * ```ts
   * stableHash(['id1', 'id2', 'id3']) // => "a3f42b1c"
   * stableHash(['id3', 'id1', 'id2']) // => "a3f42b1c" (same order, same hash)
   * ```
   */
  private stableHash(ids: string[]): string {
    // Sort IDs to ensure order-independence, join with null byte (safe in UUIDs).
    const sorted = [...ids].sort().join('\x00');
    // FNV-1a 32-bit hash (fast, good distribution for small inputs).
    let h = 0x811c9dc5; // Offset basis
    for (let i = 0; i < sorted.length; i++) {
      h ^= sorted.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0; // FNV prime, keep 32-bit unsigned
    }
    return h.toString(16).padStart(8, '0');
  }
}
