import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  Logger,
  ConflictException,
} from '@nestjs/common';
import { LedgerService } from '../../transaction/services/ledger.service';
import {
  WalletStatus,
  TransactionType,
  Prisma,
  UserWalletType,
  SystemWalletType,
  WalletAccountType,
  TransactionStatus,
} from '@/generated/prisma/client';
import {
  CreateWalletDto,
  GetWalletResponseDto,
  TransferDto,
  TransferFeePayer,
} from '../dto';
import { PrismaService } from '@/shared/database/prisma/prisma.service';
import { SystemWalletService } from './system-wallet.service';
import { Decimal } from '@prisma/client/runtime/client';
import { UserWallet } from '@/generated/prisma/browser';
import { plainToInstance } from 'class-transformer';
import { CreditWalletDto } from '../dto/credit-wallet.dto';
import { CreateEntryDto } from '@/transaction/dto';

/**
 * Wallet Service — High-Level Wallet & Transfer Operations
 *
 * This service provides user-friendly wallet operations (create, credit, debit, transfer)
 * that are composed on top of the authoritative LedgerService. It handles:
 *
 * ## Core Responsibilities
 *
 * 1. **Wallet Lifecycle**: Create, retrieve, freeze wallets
 * 2. **User Deposits**: Credit wallets from external sources (bank transfers, cards, etc.)
 * 3. **User Withdrawals**: Debit wallets to external destinations
 * 4. **Inter-wallet Transfers**: Move funds between user wallets with fee collection
 * 5. **Limit Enforcement**: Track and enforce daily/monthly transfer limits
 * 6. **Balance Queries**: Fast and authoritative balance retrieval
 * 7. **Wallet Freeze**: Prevent transactions on compromised/suspicious wallets
 *
 * ## Architecture
 *
 * **Wallet → Account Mapping**:
 * - Each UserWallet has exactly one Account (type: USER_WALLET)
 * - Each SystemWallet has exactly one Account (type: SYSTEM_WALLET)
 * - Transactions reference accounts, not wallets directly
 * - This ensures double-entry balance consistency at the ledger level
 *
 * **Composable Design**:
 * - All operations delegate to LedgerService for atomic entry creation
 * - Wallet state changes (freeze, daily limits) are orthogonal to ledger
 * - Enables easy extension with additional business logic
 *
 * ## Operation Semantics
 *
 * **Deposit (credit)**:
 * - Debit: Platform reserve wallet (system liability decreases)
 * - Credit: User wallet (user asset increases)
 * - Example: User transfers $100 from bank → user balance increases $100
 *
 * **Withdrawal (debit)**:
 * - Debit: User wallet (user asset decreases)
 * - Credit: Platform reserve wallet (system liability increases)
 * - Example: User requests payout → user balance decreases $100
 *
 * **Transfer (with fee)**:
 * - Entry 1: Debit from sender, credit to receiver (main amount)
 * - Entry 2: Debit from sender, credit to platform (fee)
 * - Both entries are in the same transaction (all-or-nothing)
 * - Example: User A sends $100 to User B with 1% fee
 *   * A loses $101 (100 + 1 fee)
 *   * B gains $100
 *   * Platform gains $1 fee
 *
 * ## Concurrency & Idempotency
 *
 * - All operations are idempotent (same idempotencyKey = same result)
 * - Concurrent requests with same idempotencyKey are serialized by ledger
 * - Daily limits use atomic upsert (safe for concurrent updates)
 * - Balance checks use fast-path cache when possible
 *
 * ## Error Handling Strategy
 *
 * | Error | Cause | Resolution |
 * |-------|-------|-----------|
 * | BadRequestException | Wallet not found, invalid amount | Fix request, retry |
 * | ForbiddenException | Wallet frozen, daily limit exceeded | Manual intervention |
 * | ConflictException | Concurrent idempotency key collision | Retry with exponential backoff |
 * | Ledger exceptions | Insufficient balance, invalid entry | Request invalid (check balance first) |
 *
 * @example
 * ```ts
 * // Deposit from external source
 * const txnId = await walletService.credit(
 *   walletId,
 *   new Decimal('100.00'),
 *   'USD',
 *   'bank_transfer',
 *   'deposit_12345'
 * );
 *
 * // Transfer with fee
 * const txnId = await walletService.transfer({
 *   fromWalletId: userA,
 *   toWalletId: userB,
 *   amount: new Decimal('50.00'),
 *   currencyCode: 'USD',
 *   idempotencyKey: 'transfer_67890',
 *   memo: 'Payment for invoice',
 * });
 * ```
 *
 * @injectable
 */
@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(
    private prisma: PrismaService,
    private ledgerService: LedgerService,
    private systemWallet: SystemWalletService,
  ) {}

  /**
   * Create a new wallet for a user with automatic account binding.
   *
   * This is an atomic operation that:
   * 1. Checks for duplicate wallets (same user, currency, type)
   * 2. Creates the UserWallet record
   * 3. Creates a linked Account (with type: USER_WALLET)
   * 4. Initializes cachedBalance to zero
   *
   * The account binding is immutable; it establishes the wallet → account relationship
   * used by the ledger for all future transactions.
   *
   * ## Idempotency
   *
   * Returns existing wallet if already created for this user/currency/type combo.
   * Safe to call multiple times with the same parameters.
   *
   * @param {CreateWalletDto} dto
   *   @param {string} userId - UUID of the wallet owner (user)
   *   @param {string} currencyCode - ISO 4217 currency code (e.g., 'USD', 'GBP')
   *   @param {UserWalletType} type - Wallet classification (DEPOSIT, TRADING, etc.)
   *
   * @returns {Promise<UserWallet>} Created or existing wallet record
   *
   * @throws {BadRequestException}
   *   - If userId or currencyCode is missing
   *   - If wallet type is invalid
   *
   * @example
   * ```ts
   * const wallet = await walletService.createWallet({
   *   userId: 'user_123',
   *   currencyCode: 'USD',
   *   type: UserWalletType.DEPOSIT,
   * });
   * // wallet.id, wallet.accountId, wallet.cachedBalance available
   * ```
   */
  async createWallet(dto: CreateWalletDto) {
    const { type, currencyCode, userId } = dto;

    // Validate input
    if (!userId || !currencyCode || !type) {
      throw new BadRequestException(
        'userId, currencyCode, and type are required',
      );
    }

    // Check if wallet already exists (idempotent)
    const existing = await this.prisma.userWallet.findFirst({
      where: { userId, currencyCode, type },
      include: { account: true },
    });

    if (existing) {
      this.logger.debug(
        `Wallet already exists for user ${userId}, currency ${currencyCode}, type ${type}`,
      );
      return existing;
    }

    try {
      // Create wallet with automatic account binding in a transaction
      return await this.prisma.$transaction(async (tx) => {
        // Create the account first (immutable binding point)
        const account = await tx.account.create({
          data: {
            type: WalletAccountType.USER_WALLET,
            currency: {
              connect: { code: currencyCode },
            },
          },
        });

        // Create the wallet with reference to account
        const wallet = await tx.userWallet.create({
          data: {
            user: { connect: { id: userId } },
            currency: { connect: { code: currencyCode } },
            type,
            account: { connect: { id: account.id } },
            cachedBalance: new Decimal(0), // Start with zero balance
            status: WalletStatus.ACTIVE,
          },
          include: { account: true },
        });

        // Back-fill Account.userWalletId — Prisma cannot set this during the
        // nested create because the wallet ID does not exist yet at that point.
        await tx.account.update({
          where: { id: account.id },
          data: { userWalletId: wallet.id },
        });

        this.logger.log(
          `Wallet created: ${wallet.id} for user ${userId}, currency ${currencyCode}`,
        );

        return wallet;
      });
    } catch (err) {
      this.logger.error(
        `Failed to create wallet for user ${userId}, currency ${currencyCode}`,
        err,
      );
      throw err;
    }
  }

  /**
   * Retrieve a single wallet by ID with full balance information.
   *
   * Returns the wallet record including current cached balance. For authoritative
   * balance (as of latest ledger entry), call getWalletWithBalance() instead.
   *
   * ## Access Control
   *
   * If userId is provided, verifies ownership (wallet must belong to the requested user).
   * If userId is omitted, returns the wallet regardless of owner (admin operation).
   *
   * @param {string} walletId - UUID of the wallet to retrieve
   * @param {string?} userId - Optional user ID for authorization check. If provided,
   *   only returns wallet if it belongs to this user.
   *
   * @returns {Promise<UserWallet>} Wallet record with all fields
   *
   * @throws {BadRequestException} If wallet not found or inactive
   * @throws {ForbiddenException} If userId provided and wallet belongs to different user
   *
   * @example
   * ```ts
   * // Get wallet (public operation, returns cached balance)
   * const wallet = await walletService.getWallet(walletId);
   *
   * // Get wallet with authorization check
   * const wallet = await walletService.getWallet(walletId, userId);
   * ```
   */
  async getWallet(walletId: string, userId?: string) {
    const wallet = await this.prisma.userWallet.findUnique({
      where: { id: walletId },
    });

    if (!wallet) {
      throw new BadRequestException('Wallet not found');
    }

    if (wallet.status !== WalletStatus.ACTIVE) {
      throw new BadRequestException(
        `Wallet is ${wallet.status.toLowerCase()} and cannot be used`,
      );
    }

    // Authorization check if userId provided
    if (userId && wallet.userId !== userId) {
      throw new ForbiddenException('You do not own this wallet');
    }

    const transformedWallet = this.transformWallet(wallet);
    return transformedWallet;
  }

  /**
   * Get wallet with authoritative balance (computed from ledger).
   *
   * Combines wallet metadata with the authoritative balance computed from
   * completed ledger entries. Use this when balance accuracy is critical.
   *
   * ## Performance Notes
   *
   * - Slower than getWallet() (requires ledger aggregation)
   * - Use sparingly; cache the result if possible
   * - For UI display, consider getWalletWithCachedBalance() instead
   *
   * @param {string} walletId - UUID of the wallet
   * @param {string?} userId - Optional user ID for authorization check
   *
   * @returns {Promise<{ wallet: UserWallet; balance: Decimal }>}
   *
   * @throws {BadRequestException} If wallet or account not found
   *
   * @example
   * ```ts
   * const { wallet, balance } = await walletService.getWalletWithBalance(walletId);
   * console.log(`Account balance: ${balance.toFixed(2)} ${wallet.currencyCode}`);
   * ```
   */
  async getWalletWithBalance(walletId: string, userId?: string) {
    const wallet = await this.getWallet(walletId, userId);

    // Compute authoritative balance from ledger
    const balance = await this.ledgerService.getBalance(wallet.accountId);

    return { wallet, balance };
  }

  /**
   * Get wallet with cached balance (fast path).
   *
   * Returns wallet with cached balance (updated infrequently). Cache is refreshed
   * automatically if > 5 minutes stale. Use this for high-throughput endpoints
   * where slight staleness is acceptable.
   *
   * @param {string} walletId - UUID of the wallet
   * @param {string?} userId - Optional user ID for authorization check
   *
   * @returns {Promise<{ wallet: UserWallet; balance: Decimal }>}
   *
   * @throws {BadRequestException} If wallet or account not found
   *
   * @example
   * ```ts
   * // Dashboard balance display (fast, slight delay acceptable)
   * const { wallet, balance } = await walletService.getWalletWithCachedBalance(walletId);
   * ```
   */
  async getWalletWithCachedBalance(walletId: string, userId?: string) {
    const wallet = await this.getWallet(walletId, userId);

    // Use fast-path cached balance (auto-refreshes if stale)
    const balance = await this.ledgerService.getBalanceFast(wallet.accountId);

    return { wallet, balance };
  }

  /**
   * Get all active wallets for a user across all currencies.
   *
   * Returns all wallets owned by the user that are currently active. Note: this does NOT
   * include balances; use getWalletsWithBalances() to fetch balances in parallel.
   *
   * @param {string} userId - UUID of the user
   *
   * @returns {Promise<UserWallet[]>} Array of wallet records (empty if none exist)
   *
   * @throws {BadRequestException} If userId is invalid
   *
   * @example
   * ```ts
   * const wallets = await walletService.getWallets(userId);
   * // Efficiently paginate through wallets
   * for (const wallet of wallets) {
   *   console.log(`${wallet.currencyCode} wallet: ${wallet.id}`);
   * }
   * ```
   */
  async getWallets(userId: string) {
    if (!userId) {
      throw new BadRequestException('userId is required');
    }

    const wallets = await this.prisma.userWallet.findMany({
      where: { userId, status: WalletStatus.ACTIVE },
      include: { account: true },
      orderBy: { currencyCode: 'asc' },
    });

    const transformedWallets = wallets.map((w) => this.transformWallet(w));
    return transformedWallets;
  }

  /**
   * Get the main wallet for a user in a specific currency.
   *
   * @param {string} userId - UUID of the user
   * @param {string} currencyCode - Currency code of the wallet
   * @returns {Promise<UserWallet | undefined>} The main wallet for the specified currency, or undefined if not found
   */
  async getMainWallet(userId: string, currencyCode: string) {
    const wallets = await this.getWallets(userId);
    console.log(wallets);
    return wallets.find(
      (w) =>
        w.currencyCode === currencyCode &&
        w.type === UserWalletType.MAIN_WALLET,
    );
  }

  /**
   * Get all wallets for a user with cached balances.
   *
   * Efficiently fetches all active wallets and their cached balances in parallel.
   * Use this for dashboard displays where slight balance staleness is acceptable.
   *
   * @param {string} userId - UUID of the user
   *
   * @returns {Promise<Array<{ wallet: UserWallet; balance: Decimal }>>}
   *   Array of wallet + balance tuples
   *
   * @example
   * ```ts
   * const walletsWithBalance = await walletService.getWalletsWithCachedBalances(userId);
   * for (const { wallet, balance } of walletsWithBalance) {
   *   console.log(`${wallet.currencyCode}: ${balance.toFixed(2)}`);
   * }
   * ```
   */
  async getWalletsWithCachedBalances(userId: string) {
    const wallets = await this.getWallets(userId);

    if (wallets.length === 0) {
      return [];
    }

    // Fetch all balances in parallel
    const balances = await Promise.all(
      wallets.map((w) => this.ledgerService.getBalanceFast(w.accountId)),
    );

    return wallets.map((wallet, i) => ({
      wallet,
      balance: balances[i],
    }));
  }

  /**
   * Credit (deposit) funds into a user wallet from external source.
   *
   * This creates a double-entry transaction:
   * - **Debit**: Platform reserve wallet (system liability decreases)
   * - **Credit**: User wallet (user asset increases)
   *
   * Represents funds flowing INTO the platform (bank transfer, card deposit, etc.).
   *
   * ## Preconditions
   *
   * - Wallet must exist and be ACTIVE
   * - Currency must match wallet currency
   * - Amount must be positive
   * - idempotencyKey must be unique (or replay will return same result)
   *
   * ## Side Effects
   *
   * - Creates a DEPOSIT transaction in the ledger
   * - Updates wallet cachedBalance
   * - Logs the deposit for audit trail
   *
   * ## Idempotency
   *
   * Replaying the same idempotencyKey returns the prior transactionId (idempotent).
   * Safe to retry on network error.
   *
   * @param {string} walletId - UUID of the user wallet being credited
   * @param {Decimal} amount - Amount to credit (must be > 0)
   * @param {string} currencyCode - Currency code (must match wallet)
   * @param {string} source - Description of deposit source (e.g., 'bank_transfer', 'card')
   * @param {string} idempotencyKey - Unique request ID for this deposit operation
   *
   * @returns {Promise<string>} The transaction ID of the created DEPOSIT transaction
   *
   * @throws {BadRequestException}
   *   - If wallet not found or inactive
   *   - If currency mismatch
   *   - If amount <= 0
   * @throws {ConflictException}
   *   - If concurrent deposit with same idempotencyKey in progress
   *
   * @example
   * ```ts
   * const txnId = await walletService.credit(
   *   walletId,
   *   new Decimal('100.00'),
   *   'USD',
   *   'bank_transfer',
   *   'deposit_2024_001'
   * );
   *
   * // Later, replaying with same idempotencyKey returns same txnId:
   * const txnId2 = await walletService.credit(
   *   walletId,
   *   new Decimal('100.00'),
   *   'USD',
   *   'bank_transfer',
   *   'deposit_2024_001'
   * ); // Returns txnId === txnId2
   * ```
   */
  async credit(payload: CreditWalletDto): Promise<string> {
    const {
      walletId,
      amount: _amount,
      currencyCode,
      source,
      reference: idempotencyKey,
    } = payload;
    const amount = new Decimal(_amount);

    // Validate input
    if (!amount || amount.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Amount must be greater than zero');
    }

    // Resolve user wallet and its account
    const wallet = await this.getWallet(walletId);

    if (wallet.currencyCode !== currencyCode) {
      throw new BadRequestException(
        `Currency mismatch: wallet uses ${wallet.currencyCode}, requested ${currencyCode}`,
      );
    }

    // Get platform reserve account for this currency
    const reserveWallet = await this.systemWallet.getWallet(
      SystemWalletType.PLATFORM_RESERVE,
      currencyCode,
    );

    if (!reserveWallet.accountId) {
      throw new BadRequestException(
        `System wallet not properly configured for ${currencyCode}`,
      );
    }

    try {
      // Create atomic deposit transaction
      const result = await this.ledgerService.createTransaction(
        [
          {
            // Debit: platform loses money (liability decreases)
            debitAccountId: reserveWallet.accountId,
            creditAccountId: wallet.accountId,
            amount,
            currencyCode,
            description: `Deposit from ${source}`,
            metadata: { source },
          },
        ],
        {
          transactionType: TransactionType.DEPOSIT,
          idempotencyKey,
          currencyCode,
          metadata: { source },
        },
      );

      this.logger.log(
        `Deposit completed: ${result.transactionId} into wallet ${walletId}, ` +
          `amount ${amount.toFixed(2)} ${currencyCode}, source ${source}`,
      );

      return result.transactionId;
    } catch (err) {
      this.logger.error(
        `Deposit failed: wallet ${walletId}, amount ${amount.toFixed(2)} ${currencyCode}`,
        err,
      );
      throw err;
    }
  }

  /**
   * Debit (withdraw) funds from a user wallet to external destination.
   *
   * This creates a double-entry transaction:
   * - **Debit**: User wallet (user asset decreases)
   * - **Credit**: Platform reserve wallet (system liability increases)
   *
   * Represents funds flowing OUT of the platform (payout to bank, card withdrawal, etc.).
   *
   * ## Preconditions
   *
   * - Wallet must exist and be ACTIVE
   * - Wallet must have sufficient balance (authoritative check via ledger)
   * - Currency must match
   * - idempotencyKey must be unique
   *
   * ## Balance Validation
   *
   * Uses authoritative balance (computed from ledger) to ensure accurate checks.
   * This is slightly slower than cache, but prevents overdrafts in high-concurrency scenarios.
   *
   * ## Idempotency
   *
   * Replaying the same idempotencyKey returns the prior transactionId.
   * Safe to retry on network error without double-debit risk.
   *
   * @param {string} walletId - UUID of the user wallet being debited
   * @param {Decimal} amount - Amount to withdraw (must be > 0)
   * @param {string} currencyCode - Currency code (must match wallet)
   * @param {string} destination - Description of withdrawal destination
   * @param {string} idempotencyKey - Unique request ID for this withdrawal
   *
   * @returns {Promise<string>} The transaction ID of the created WITHDRAWAL transaction
   *
   * @throws {BadRequestException}
   *   - If wallet not found or inactive
   *   - If currency mismatch
   *   - If amount <= 0
   *   - If insufficient balance
   * @throws {ConflictException}
   *   - If concurrent withdrawal with same idempotencyKey in progress
   *
   * @example
   * ```ts
   * const txnId = await walletService.debit(
   *   walletId,
   *   new Decimal('50.00'),
   *   'USD',
   *   'bank_withdrawal',
   *   'withdrawal_2024_001'
   * );
   * ```
   */
  async debit(
    walletId: string,
    amount: Decimal,
    currencyCode: string,
    destination: string,
    idempotencyKey: string,
  ): Promise<string> {
    // Validate input
    if (!amount || amount.lessThanOrEqualTo(0)) {
      throw new BadRequestException('Amount must be greater than zero');
    }

    // Resolve user wallet and its account
    const wallet = await this.getWallet(walletId);

    if (wallet.currencyCode !== currencyCode) {
      throw new BadRequestException(
        `Currency mismatch: wallet uses ${wallet.currencyCode}, requested ${currencyCode}`,
      );
    }

    // Check balance (authoritative source: ledger, not cache)
    // This is critical for preventing overdrafts in high-concurrency scenarios
    const balance = await this.ledgerService.getBalance(wallet.accountId);

    if (balance.lessThan(amount)) {
      throw new BadRequestException(
        `Insufficient balance. Available: ${balance.toFixed(2)} ${currencyCode}, ` +
          `Requested: ${amount.toFixed(2)} ${currencyCode}`,
      );
    }

    // Get platform reserve account for this currency
    const reserveWallet = await this.systemWallet.getWallet(
      SystemWalletType.PLATFORM_RESERVE,
      currencyCode,
    );

    if (!reserveWallet.accountId) {
      throw new BadRequestException(
        `System wallet not properly configured for ${currencyCode}`,
      );
    }

    try {
      // Create atomic withdrawal transaction
      const result = await this.ledgerService.createTransaction(
        [
          {
            // Debit: user loses money (asset decreases)
            debitAccountId: wallet.accountId,
            creditAccountId: reserveWallet.accountId,
            amount,
            currencyCode,
            description: `Withdrawal to ${destination}`,
            metadata: { destination },
          },
        ],
        {
          transactionType: TransactionType.WITHDRAWAL,
          idempotencyKey,
          currencyCode,
          metadata: { destination },
        },
      );

      this.logger.log(
        `Withdrawal completed: ${result.transactionId} from wallet ${walletId}, ` +
          `amount ${amount.toFixed(2)} ${currencyCode}, destination ${destination}`,
      );

      return result.transactionId;
    } catch (err) {
      this.logger.error(
        `Withdrawal failed: wallet ${walletId}, amount ${amount.toFixed(2)} ${currencyCode}`,
        err,
      );
      throw err;
    }
  }

  /**
   * Reverse a previous debit/credit transaction (refund).
   *
   * @param transactionId The ID of the transaction to reverse.
   * @param reason A human-readable reason for the reversal.
   * @returns The ID of the new reversal transaction.
   * @throws BadRequestException if the transaction ID is invalid.
   * @throws ConflictException if the transaction has already been reversed.
   */
  async reverseDebit(transactionId: string, reason: string): Promise<string> {
    return this.ledgerService.createReversal(transactionId, reason);
  }

  /**
   * Transfer funds between user wallets with optional fee collection.
   *
   * This creates a 2-entry atomic transaction within the ledger:
   *
   * **Entry 1** (Main transfer):
   * - Debit: Sender wallet (sender loses money)
   * - Credit: Receiver wallet (receiver gains money)
   *
   * **Entry 2** (Platform fee):
   * - Debit: Sender wallet (fee withdrawn)
   * - Credit: Platform revenue wallet (platform gains money)
   *
   * Both entries are created atomically; either both succeed or both fail.
   *
   * ## Fee Collection
   *
   * Default fee rate is 1% (configurable via `FEE_RATE` constant).
   * Fee is calculated as: `fee = transfer_amount * fee_rate`
   * Total debit: `transfer_amount + fee`
   *
   * Example: Transfer $100 with 1% fee
   * - Sender loses: $101
   * - Receiver gains: $100
   * - Platform gains: $1
   *
   * ## Validation
   *
   * 1. Both wallets must exist and be ACTIVE
   * 2. Both wallets must use the same currency
   * 3. Sender must have sufficient balance (transfer + fee)
   * 4. Daily transfer limit must not be exceeded (if configured)
   * 5. Sender and receiver must be different accounts
   *
   * ## Balance Validation Strategy
   *
   * Uses authoritative balance (ledger) to check combined transfer + fee amount.
   * The LedgerService will enforce this atomically; if balance changes between
   * check and write, only the atomic check at write time takes effect.
   *
   * ## Concurrency & Limits
   *
   * Daily limit is tracked and enforced atomically via upsert.
   * Safe for concurrent transfers; limit updates are serialized.
   *
   * ## Idempotency
   *
   * Replaying with the same idempotencyKey returns the prior transactionId (idempotent).
   *
   * @param {TransferDto} dto
   *   @param {string} fromWalletId - UUID of sender wallet
   *   @param {string} toWalletId - UUID of receiver wallet
   *   @param {Decimal} amount - Amount to transfer (before fee)
   *   @param {string} currencyCode - Currency code
   *   @param {string} idempotencyKey - Unique request identifier
   *   @param {string?} memo - Optional description/reference
   *
   * @returns {Promise<string>} The transaction ID of the created TRANSFER transaction
   *
   * @throws {BadRequestException}
   *   - If either wallet not found or inactive
   *   - If currencies don't match
   *   - If amount <= 0
   *   - If sender and receiver are the same
   *   - If insufficient balance (transfer + fee)
   * @throws {ForbiddenException}
   *   - If daily transfer limit exceeded
   * @throws {ConflictException}
   *   - If concurrent transfer with same idempotencyKey in progress
   *
   * @example
   * ```ts
   * const txnId = await walletService.transfer({
   *   fromWalletId: userA,
   *   toWalletId: userB,
   *   amount: new Decimal('100.00'),
   *   currencyCode: 'USD',
   *   idempotencyKey: 'transfer_2024_001',
   *   memo: 'Payment for invoice #123',
   * });
   *
   * // Result: userA balance -$101, userB balance +$100, platform revenue +$1
   * ```
   */
  async transfer(
    dto: TransferDto,
    opts: { feePayer?: TransferFeePayer } = {},
  ): Promise<string> {
    const feePayer = opts.feePayer ?? 'SENDER';

    if (!dto.amount || dto.amount.lessThanOrEqualTo(0)) {
      throw new BadRequestException(
        'Transfer amount must be greater than zero',
      );
    }

    if (dto.fromWalletId === dto.toWalletId) {
      throw new BadRequestException('Cannot transfer to the same wallet');
    }

    // 0. Idempotent replay: nothing below may run twice for the same key.
    const prior = await this.prisma.ledgerTransaction.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
      select: { id: true, status: true },
    });
    if (prior && prior?.status === TransactionStatus.COMPLETED) return prior.id;
    if (prior && prior?.status === TransactionStatus.PENDING) {
      throw new ConflictException(
        'A transfer with this idempotency key is already in progress',
      );
    }

    const senderWallet = await this.getWallet(dto.fromWalletId);
    const receiverWallet = await this.getWallet(dto.toWalletId);

    if (senderWallet.currencyCode !== receiverWallet.currencyCode) {
      throw new BadRequestException(
        `Currency mismatch: sender uses ${senderWallet.currencyCode}, ` +
          `receiver uses ${receiverWallet.currencyCode}`,
      );
    }
    if (senderWallet.currencyCode !== dto.currencyCode) {
      throw new BadRequestException(
        `Currency mismatch: wallets use ${senderWallet.currencyCode}, requested ${dto.currencyCode}`,
      );
    }

    // Fee maths. SENDER: pays amount + fee. RECEIVER: pays amount, receiver
    // gets amount - fee. NONE: no fee.
    const FEE_RATE = new Decimal('0.01');
    const fee =
      feePayer === 'NONE'
        ? new Decimal(0)
        : dto.amount.mul(FEE_RATE).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const receiverGets =
      feePayer === 'RECEIVER' ? dto.amount.sub(fee) : dto.amount;
    const senderPays = feePayer === 'SENDER' ? dto.amount.add(fee) : dto.amount;

    if (receiverGets.lessThanOrEqualTo(0)) {
      throw new BadRequestException(
        'Amount is too small to cover the transfer fee',
      );
    }

    const entries: CreateEntryDto[] = [
      {
        debitAccountId: senderWallet.accountId,
        creditAccountId: receiverWallet.accountId,
        amount: receiverGets,
        currencyCode: dto.currencyCode,
        description: dto.memo || 'Transfer',
        metadata: { type: 'transfer_main', memo: dto.memo },
      },
    ];

    if (fee.greaterThan(0)) {
      const feeWallet = await this.systemWallet.getWallet(
        SystemWalletType.PLATFORM_REVENUE,
        dto.currencyCode,
      );
      if (!feeWallet.accountId) {
        throw new BadRequestException(
          `System wallet not properly configured for ${dto.currencyCode}`,
        );
      }
      entries.push({
        debitAccountId: senderWallet.accountId,
        creditAccountId: feeWallet.accountId,
        amount: fee,
        currencyCode: dto.currencyCode,
        description: 'Transfer fee (1%)',
        metadata: { type: 'transfer_fee', rate: '1%', feePayer },
      });
    }

    try {
      // Limit reservation and ledger write commit or roll back together.
      const result = await this.prisma.$transaction(
        async (tx) => {
          await this.reserveDailyLimit(tx, senderWallet.id, senderPays);

          return this.ledgerService.createTransaction(
            entries,
            {
              transactionType: TransactionType.TRANSFER,
              idempotencyKey: dto.idempotencyKey,
              currencyCode: dto.currencyCode,
              metadata: {
                transferAmount: dto.amount.toString(),
                feeAmount: fee.toString(),
                feePayer,
                senderPays: senderPays.toString(),
                receiverGets: receiverGets.toString(),
                memo: dto.memo,
              },
            },
            tx,
          );
        },
        { timeout: 15000 },
      );

      this.logger.log(
        `Transfer completed: ${result.transactionId} from ${senderWallet.id} ` +
          `to ${receiverWallet.id}, receiver gets ${receiverGets.toFixed(2)}, ` +
          `fee ${fee.toFixed(2)} (${feePayer}) ${dto.currencyCode}`,
      );

      return result.transactionId;
    } catch (err: any) {
      // Two identical requests raced past the pre-check. The loser's whole
      // transaction (including its limit reservation) rolled back; return
      // the winner's result.
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        const settled = await this.prisma.ledgerTransaction.findUnique({
          where: { idempotencyKey: dto.idempotencyKey },
          select: { id: true, status: true },
        });
        if (settled && settled?.status === TransactionStatus.COMPLETED)
          return settled.id;
        throw new ConflictException(
          'Concurrent transfer with the same idempotency key. Retry shortly.',
        );
      }

      this.logger.error(
        `Transfer failed: from ${senderWallet.id} to ${receiverWallet.id}, ` +
          `amount ${dto.amount.toFixed(2)} ${dto.currencyCode}`,
        err,
      );
      throw err;
    }
  }

  /**
   * Freeze a wallet to prevent further transactions.
   *
   * Frozen wallets cannot be used for credits, debits, or transfers. Use this for:
   * - Suspicious activity detection
   * - User-initiated security freeze
   * - Compliance holds
   * - Account disputes
   *
   * ## Immutability
   *
   * Frozen wallets can only be unfrozen by administrative action (via direct DB update
   * or dedicated admin API endpoint, not implemented here).
   *
   * @param {string} walletId - UUID of wallet to freeze
   * @param {string} reason - Human-readable reason for freeze (logged for audit)
   *
   * @returns {Promise<UserWallet>} Updated wallet record with FROZEN status
   *
   * @throws {BadRequestException} If wallet not found
   *
   * @example
   * ```ts
   * const frozen = await walletService.freezeWallet(
   *   walletId,
   *   'Suspicious activity detected: 10 transfers in 1 minute'
   * );
   *
   * // Subsequent operations will fail:
   * // await walletService.credit(...) // throws ForbiddenException
   * ```
   */
  async freezeWallet(walletId: string, reason: string): Promise<void> {
    try {
      await this.prisma.userWallet.update({
        where: { id: walletId },
        data: {
          status: WalletStatus.FROZEN,
          frozenAt: new Date(),
          frozenReason: reason,
        },
      });

      this.logger.warn(`Wallet frozen: ${walletId}, reason: ${reason}`);
    } catch (err) {
      this.logger.error(`Failed to freeze wallet ${walletId}`, err);
      throw new BadRequestException('Wallet not found');
    }
  }

  /**
   * Unfreeze a previously frozen wallet (admin operation).
   *
   * Only administrative endpoints should call this. Restores wallet to ACTIVE status.
   *
   * @param {string} walletId - UUID of wallet to unfreeze
   *
   * @returns {Promise<UserWallet>} Unfrozen wallet updated record
   *
   * @throws {BadRequestException} If wallet not found
   *
   * @private
   */
  async unfreezeWallet(walletId: string): Promise<void> {
    try {
      await this.prisma.userWallet.update({
        where: { id: walletId },
        data: {
          status: WalletStatus.ACTIVE,
          frozenAt: null,
          frozenReason: null,
        },
      });

      this.logger.log(`Wallet unfrozen: ${walletId}`);
    } catch (err) {
      this.logger.error(`Failed to unfreeze wallet ${walletId}`, err);
      throw new BadRequestException('Wallet not found');
    }
  }

  /**
   * Get reconciliation status of a wallet (compares cached vs authoritative balance).
   *
   * Returns both the cached balance (in wallet record) and authoritative balance
   * (computed from ledger). If they differ, indicates a drift that should be repaired.
   *
   * Use this for:
   * - Health checks
   * - Detecting balance discrepancies
   * - Triggering reconciliation when drift is detected
   *
   * @param {string} walletId - UUID of wallet to check
   *
   * @returns {Promise<{ cachedBalance: Decimal; authoritativeBalance: Decimal; isDrifted: boolean }>}
   *
   * @throws {BadRequestException} If wallet not found
   */
  async getWalletReconciliationStatus(walletId: string) {
    const wallet = await this.getWallet(walletId);

    const cachedBalance = new Decimal(wallet.cachedBalance ?? 0);
    const authoritativeBalance = await this.ledgerService.getBalance(
      wallet.accountId,
    );
    const isDrifted = !cachedBalance.equals(authoritativeBalance);

    return {
      walletId,
      cachedBalance,
      authoritativeBalance,
      isDrifted,
      drift: authoritativeBalance.sub(cachedBalance),
    };
  }

  /**
   * Trigger full wallet reconciliation via the ledger service.
   *
   * Repairs any balance drift between cached and authoritative values.
   * Should only be called when drift is detected (e.g., via reconciliation status endpoint).
   *
   * @param {string[]} walletIds - Optional list of specific wallet IDs to reconcile.
   *   If omitted, reconciles up to 1000 wallets (call multiple times for complete sweep).
   *
   * @returns {Promise<{ reconciled: number; drifted: number; details: Array }>}
   *
   * @example
   * ```ts
   * const result = await walletService.reconcileWallets([walletId]);
   * if (result.drifted > 0) {
   *   logger.warn(`Fixed ${result.drifted} drifted wallets`);
   * }
   * ```
   */
  async reconcileWallets(walletIds?: string[]) {
    // Fetch wallets to reconcile
    const wallets = walletIds
      ? await this.prisma.userWallet.findMany({
          where: { id: { in: walletIds } },
          include: { account: true },
        })
      : await this.prisma.userWallet.findMany({
          take: 1000,
          include: { account: true },
        });

    if (wallets.length === 0) {
      return { reconciled: 0, drifted: 0, details: [] };
    }

    // Extract account IDs and reconcile via ledger service
    const accountIds = wallets.map((w) => w.accountId);
    const ledgerResult = await this.ledgerService.reconcileBalances(accountIds);

    this.logger.log(
      `Wallet reconciliation: ${ledgerResult.reconciled} reconciled, ` +
        `${ledgerResult.mismatches.length} drifted`,
    );

    return {
      reconciled: ledgerResult.reconciled,
      drifted: ledgerResult.mismatches.length,
      details: ledgerResult.mismatches,
    };
  }

  /**
   * Transforms a wallet object by omitting sensitive fields from the account.
   * @param wallet - The wallet object to transform
   * @returns The transformed wallet object with sanitized account information
   */
  private transformWallet(wallet: UserWallet): GetWalletResponseDto {
    const serializable = {
      ...wallet,
      cachedBalance: wallet.cachedBalance?.toString() ?? null,
      dailyDebitLimit: wallet.dailyDebitLimit?.toString() ?? null,
      dailyCreditLimit: wallet.dailyCreditLimit?.toString() ?? null,
    };
    return plainToInstance(GetWalletResponseDto, serializable, {
      excludeExtraneousValues: true,
    });
  }

  /**
   * Atomically add `amount` to today's debit total and enforce the wallet's
   * daily limit. MUST run inside the same transaction as the ledger write:
   * throwing rolls the increment back.
   */
  private async reserveDailyLimit(
    tx: Prisma.TransactionClient,
    walletId: string,
    amount: Decimal,
  ): Promise<void> {
    const wallet = await tx.userWallet.findUnique({
      where: { id: walletId },
      select: { dailyDebitLimit: true },
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const row = await tx.dailyLimit.upsert({
      where: {
        uniq_daily_limit_wallet_date: { userWalletId: walletId, date: today },
      },
      create: {
        userWallet: { connect: { id: walletId } },
        date: today,
        debitAmount: amount,
      },
      update: { debitAmount: { increment: amount } },
    });

    // Usage is always tracked; it is only enforced when a limit is set.
    if (
      wallet?.dailyDebitLimit &&
      row.debitAmount.greaterThan(wallet.dailyDebitLimit)
    ) {
      const usedBefore = row.debitAmount.sub(amount);
      throw new ForbiddenException(
        `Daily transfer limit exceeded. Limit: ${wallet.dailyDebitLimit.toFixed(2)}, ` +
          `Used today: ${usedBefore.toFixed(2)}, ` +
          `Remaining: ${wallet.dailyDebitLimit.sub(usedBefore).toFixed(2)}, ` +
          `Requested: ${amount.toFixed(2)}`,
      );
    }
  }
}
