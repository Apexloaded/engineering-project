import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AuthUser } from '@/shared/interfaces';
import { PrismaService } from '@/shared/database/prisma';
import {
  Bill,
  BillCategory,
  Biller,
  BillPaymentType,
  BillStatus,
  PaymentStatus,
  Prisma,
  Role,
  TransactionStatus,
} from '@/generated/prisma/client';
import { ListCategoryResponse } from './dto/list-category.dto';
import { plainToInstance } from 'class-transformer';
import { BillResponseDto, ListBillersDto } from './dto/list-bills.dto';
import { PurchaseBillDto } from './dto/purchase-bill.dto';
import Decimal from 'decimal.js';
import { WalletService } from '@/wallet/services/wallet.service';
import { isAxiosError } from 'axios';
import { BillPurchaseUncertainError } from './errors/bill-purchase-uncertain.error';
import { SafeHavenService } from '@/providers/safe-haven/services';
import { generateExternalRef } from '@/shared/common/utils';
import { EnvService } from '@/config/env.service';
import { ICheckBillStatusResponse } from '@/providers/common';

type BillerWithCategory = Biller & { category: BillCategory };
type PurchaseTarget = { biller: BillerWithCategory; bill: Bill | null };

interface PurchaseExecution {
  payerId: string;
  wallet: { id: string; currencyCode: string };
  target: PurchaseTarget;
  amount: Decimal;
  title: string;
  identifier?: string | null;
  identifierType?: PurchaseBillDto['identifierType'] | null;
  vendType?: PurchaseBillDto['vendType'];
  /**
   * Request fulfilment only: the requester's existing UserBill.
   * When set, NO UserBill is created and the existing one is only
   * moved to PAID on success.
   */
  existingUserBillId?: string;
  customerReference?: string;
}

export type ReconcileOutcome = "SUCCESS" | "FAILED" | "PENDING";

export interface ReconcilePaymentResult {
  outcome: ReconcileOutcome;
  paymentId: string;
  reference: string;
  providerReference: string | null;
  reason?: string | null
}

type PaymentRecordInput = Prisma.BillPaymentGetPayload<{
  include: {
    userBill: { select: { id: true, origin: true, status: true } },
    billPaymentProviderConfig: { select: { id: true, providerId: true } }
  }
}>

@Injectable()
export class BillService {
  private readonly logger = new Logger(BillService.name);

  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
    private readonly safeHavenService: SafeHavenService,
  ) { }

  async listBillers(dto: ListBillersDto) {
    const where: Prisma.BillerWhereInput = { isActive: true };

    if (dto.category) where.category = { slug: { in: dto.category } };
    if (dto.countryCode) where.countryCode = dto.countryCode;
    if (dto.search) {
      where.name = { contains: dto.search, mode: 'insensitive' };
    }

    const page = dto?.page || 1;
    const limit = dto?.pageSize || 10;
    const skip = (page - 1) * limit;

    const sortByField = (dto?.sortBy || 'name') as keyof Biller;
    const sortOrder = (dto?.sortOrder || 'asc') as Prisma.SortOrder;

    const [data, total] = await Promise.all([
      this.prisma.biller.findMany({
        where,
        include: { bills: true, category: { select: { slug: true } } },
        orderBy: { [sortByField]: sortOrder },
        take: limit,
        skip,
      }),
      this.prisma.biller.count({ where }),
    ]);

    const billers = data.map((biller) =>
      this.transformBiller(biller, dto.includeBill),
    );
    return {
      billers,
      pagination: {
        total,
        pageSize: limit,
        currentPage: page,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * List all active bill categories
   * @returns List of bill categories
   */
  async getCategories(
    authUser?: AuthUser,
  ): Promise<BillCategory[] | ListCategoryResponse[]> {
    const isUser = authUser?.role === Role.USER;
    const where: Prisma.BillCategoryWhereInput = {};

    if (isUser) {
      where.isActive = true;
    }

    const categories = await this.prisma.billCategory.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    if (isUser) {
      return categories.map(({ slug, ...rest }) => {
        const payload = {
          category: slug,
          slug,
          ...rest,
        };

        return plainToInstance(ListCategoryResponse, payload, {
          excludeExtraneousValues: true,
        });
      });
    }

    return categories;
  }

  async getCategory(filter: Prisma.BillCategoryWhereInput) {
    return await this.prisma.billCategory.findFirst({ where: filter });
  }

  /** In-person purchase: creates the UserBill + BillPayment. */
  async purchaseBill(userId: string, dto: PurchaseBillDto) {
    const target = await this.findTargetByCode(dto.code);
    const { biller, bill } = target;

    const amount = new Decimal(
      biller.hasBills && bill && bill.isFixedAmount
        ? bill.amount.toString()
        : dto.amount,
    );
    this.assertAmountWithinLimits(biller, amount);

    const wallet = await this.getPayerWallet(userId);

    return this.executePurchase({
      payerId: userId,
      wallet,
      target,
      amount,
      title: bill ? `${biller.name} - ${bill.name}` : biller.name,
      identifier: dto.identifier,
      identifierType: dto.identifierType,
      vendType: dto.vendType,
      customerReference: dto.reference
    });
  }

  private async executePurchase(p: PurchaseExecution) {
    const { biller, bill } = p.target;
    const ownsUserBill = !p.existingUserBillId;

    // 1. Load the active provider and matching bill variation.
    const { providerBiller, providerBill } = await this.getProviderBiller(
      biller.code,
      bill?.id,
    );
    const commissionAmount = this.computeCommission(providerBiller, p.amount);
    const reference = p.customerReference ?? generateExternalRef('BC', '', 16);

    // 2. Persist BEFORE moving money, so a crash leaves a PROCESSING row
    //    that reconciliation can find (instead of a debit with no record).
    const { userBillId, payment } = await this.prisma.$transaction(
      async (tx) => {
        const userBillId =
          p.existingUserBillId ??
          (
            await tx.userBill.create({
              data: {
                creatorId: p.payerId,
                billerId: biller.id,
                billReference: reference,
                title: p.title,
                amount: p.amount,
                currencyCode: p.wallet.currencyCode,
                identifier: p.identifier,
                identifierType: p.identifierType,
                isCustomBill: false,
                status: BillStatus.PROCESSING,
              },
              select: { id: true },
            })
          ).id;

        const payment = await tx.billPayment.create({
          data: {
            userBillId,
            userId: p.payerId, // the payer, not the requester
            billType: BillPaymentType.APP_BILL,
            billerId: biller.id,
            billId: bill?.id ?? null,
            billReference: reference,
            amount: p.amount,
            currencyCode: p.wallet.currencyCode,
            walletId: p.wallet.id,
            billPaymentConfigId: providerBiller.configId,
            commissionAmount,
            status: PaymentStatus.PROCESSING,
            identifier: p.identifier,
            identifierType: p.identifierType,
          },
        });

        return { userBillId, payment };
      },
    );

    // 3. Debit payer wallet (reference doubles as ledger idempotency key)
    let debitTxnId: string;
    try {
      debitTxnId = await this.walletService.debit(
        p.wallet.id,
        p.amount,
        p.wallet.currencyCode,
        `bill_payment:${biller.name}`,
        reference,
      );
    } catch (err: any) {
      await this.markFailed(payment.id, userBillId, ownsUserBill, err.message);
      throw new BadRequestException(err.message);
    }

    // 4. Call the provider
    let providerResult: Awaited<
      ReturnType<SafeHavenService['purchaseBill']>
    >;
    try {
      const payload = {
        phoneNumber: p.identifier,
        amount: new Decimal(p.amount.toString()),
        providerBillerId: providerBiller.providerBillerId,
        category: biller.category.type,
        providerBillCode: providerBill?.providerBillCode,
        meterNumber: p.identifier,
        smartCardNumber: p.identifier,
        vendType: p.vendType,
        reference,
      };

      providerResult = await this.safeHavenService.purchaseBill(payload);
    } catch (err: any) {
      // Outcome unknown (timeout, network drop, 5xx, etc.): do NOT refund,
      // do NOT mark failed — leave PROCESSING so reconciliation resolves it.
      if (this.isUncertainProviderError(err)) {
        this.logger.error(`Uncertain provider outcome for ${reference}`, err);
        if (err instanceof BillPurchaseUncertainError) {
          throw err;
        }
        throw new BillPurchaseUncertainError(
          `Provider outcome uncertain for ${reference}: ${err?.message ?? String(err)}`,
        );
      }

      this.logger.error('Provider payment failed', err);

      // Confirmed failure: refund first, then mark FAILED. If the refund
      // itself fails, leave PROCESSING so reconciliation picks it up.
      try {
        await this.walletService.reverseDebit(
          debitTxnId,
          `Bill purchase failed: ${err.message}`,
        );
      } catch (reverseErr: any) {
        this.logger.error(
          `REFUND FAILED for ${reference} (debit txn ${debitTxnId})`,
          reverseErr instanceof Error ? reverseErr.stack : String(reverseErr),
        );
        throw new BillPurchaseUncertainError(
          `Payment failed and refund is pending for ${reference}`,
        );
      }

      await this.markFailed(payment.id, userBillId, ownsUserBill, err.message);
      throw new BadRequestException(`Payment failed: ${err.message}`);
    }
    process.exit(1); 
    // 5. Finalize. Kept OUTSIDE the provider try/catch: a DB error here must
    //    never trigger a refund for a purchase the provider completed.
    try {
      await this.prisma.$transaction([
        this.prisma.billPayment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.SUCCESS,
            providerStatus: providerResult.providerStatus,
            providerReference: providerResult.reference,
            providerResponse: providerResult.rawResponse,
            paidAt: new Date(),
          },
        }),
        this.prisma.userBill.update({
          where: { id: userBillId },
          data: { status: BillStatus.PAID },
        }),
      ]);
    } catch (err: any) {
      this.logger.error(
        `Provider succeeded but finalization failed for ${reference}`,
        err instanceof Error ? err.stack : String(err),
      );
      throw new BillPurchaseUncertainError(
        `Purchase succeeded but needs reconciliation: ${reference}`,
      );
    }

    return this.prisma.billPayment.findUnique({
      where: { id: payment.id },
      include: { userBill: true, biller: true, bill: true },
    });
  }

  async initReconciliation(options?: {
    batchSize?: number;
    minAgeMs?: number;
  }): Promise<{
    checked: number,
    finalized: number,
    failed: number,
    stillPending: number
  }> {
    const batchSize = options?.batchSize ?? 50;
    const minAgeMs = options?.minAgeMs ?? 45000;
    const cutoff = new Date(Date.now()- minAgeMs);

    const stalePayments = await this.prisma.billPayment.findMany({
      where: {
        status: PaymentStatus.PROCESSING,
        updatedAt: {lt: cutoff}
      },
      orderBy: {updatedAt: 'asc'},
      take: batchSize,
      include: {
        userBill: {select: {id: true, origin: true, status: true}},
        billPaymentProviderConfig: {select: {id: true, providerId: true}}
      }
    })

    let finalized = 0;
    let failed = 0;
    let stillPending = 0;

    for (const payment of stalePayments) {
      try {
        const result = await this.reconcilePaymentRecord(payment, {minAgeMs});
        if(result.outcome === "SUCCESS")finalized++;
        else if(result.outcome === "FAILED")failed++;
        else stillPending++
      } catch(error) {
        stillPending++;
        this.logger.error(`Unexpected error occured while reconciling payment ${payment.id}`)
      }
    }
    return {
      checked: stalePayments.length,
      finalized,
      failed,
      stillPending,
    }
  }

  private async reconcilePaymentRecord(
    input: PaymentRecordInput,
    option: { minAgeMs: number }
  ): Promise<ReconcilePaymentResult> {
    if(input.status === PaymentStatus.SUCCESS) {
      return {
        outcome: "SUCCESS",
        paymentId: input.id,
        reference: input.billReference,
        providerReference: input.providerReference
      }
    }

    if(input.status !== PaymentStatus.PROCESSING) {
      return {
        outcome: "FAILED",
        paymentId: input.id,
        reference: input.billReference,
        providerReference: input.providerReference,
        reason: input.failureReason
      }
    }

    const minAgeMs = option.minAgeMs ?? 45000;
    const ageMs = Date.now() - input.updatedAt.getTime();

    if(ageMs < minAgeMs) {
      return {
        outcome: "PENDING",
        paymentId: input.id,
        reference: input.billReference,
        providerReference: input.providerReference
      }
    }

    const lookupRef = input.providerReference ?? input.billReference;
    let statusRef: ICheckBillStatusResponse | null = null;

    try {
     statusRef = await this.safeHavenService.checkBillStatus(lookupRef);
    } catch(errro) {
      this.logger.warn("Provider failed to process request");
      return {
        outcome: "PENDING",
        paymentId: input.id,
        reference: input.billReference,
        providerReference: input.providerReference
      }
    }

    if(statusRef && statusRef.status === TransactionStatus.COMPLETED) {
      const resolvedProviderRef = statusRef.reference || input.providerReference || input.billReference;
      const paidAt = new Date();

      await this.prisma.$transaction(async (tx) => {
        await tx.billPayment.updateMany({
          where: {id: input.id, status: PaymentStatus.PROCESSING},
          data: {
            status: PaymentStatus.SUCCESS,
            providerReference: resolvedProviderRef,
            providerStatus: statusRef.status,
            providerResponse: statusRef.rawResponse,
            paidAt
          }
        })

        await tx.userBill.updateMany({
          where: {id: input.userBillId, status: {not: BillStatus.PAID}},
          data: {status: BillStatus.PAID}
        })
      })
    }
    
    return {
      outcome: "PENDING",
      paymentId: input.id,
      reference: input.billReference,
      providerReference: input.providerReference,
    }
  }

  private async getProviderBiller(billerCode: string, billId?: string) {
    const providerBiller = await this.prisma.providerBiller.findFirst({
      where: {
        biller: { code: billerCode },
        isActive: true,
        billPaymentProviderConfig: { isActive: true },
        ...(billId && {
          providerBills: {
            some: { isActive: true, billId },
          },
        }),
      },
      include: {
        providerBills: {
          where: { isActive: true, ...(billId && { billId }) },
          take: 1,
        },
      },
    });

    if (!providerBiller) {
      throw new NotFoundException(
        `No active provider found for biller ${billerCode}`,
      );
    }

    return {
      providerBiller,
      providerBill: providerBiller.providerBills[0] ?? null,
    };
  }

  private computeCommission(
    providerBiller: {
      commission: Prisma.Decimal;
      commissionType: string;
      commissionCap: Prisma.Decimal | null;
    },
    amount: Decimal,
  ): Decimal {
    let commission =
      providerBiller.commissionType === 'FIXED'
        ? new Decimal(providerBiller.commission.toString())
        : amount.mul(providerBiller.commission.toString()).div(100);

    if (providerBiller.commissionCap) {
      commission = Decimal.min(
        commission,
        providerBiller.commissionCap.toString(),
      );
    }

    return commission;
  }

  private isUncertainProviderError(err: unknown): boolean {
    if (err instanceof BillPurchaseUncertainError) {
      return true;
    }

    if (isAxiosError(err)) {
      const status = err.response?.status;
      // No HTTP response (network drop / socket reset / ETIMEDOUT) or 408 / 5xx
      // means the provider may still have executed the request.
      return (
        !err.response ||
        status === 408 ||
        (status !== undefined && status >= 500)
      );
    }

    return false;
  }

  private async markFailed(
    paymentId: string,
    userBillId: string,
    ownsUserBill: boolean,
    reason: string,
  ) {
    await this.prisma.billPayment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.FAILED, failureReason: reason },
    });
    // A requester's UserBill stays PENDING so the request can be retried.
    if (ownsUserBill) {
      await this.prisma.userBill.update({
        where: { id: userBillId },
        data: { status: BillStatus.FAILED },
      });
    }
  }

  private async getPayerWallet(userId: string) {
    const wallet = await this.walletService.getMainWallet(userId, 'NGN');
    if (!wallet) {
      throw new NotFoundException('No Payment NGN wallet found for user');
    }
    return wallet;
  }

  private assertAmountWithinLimits(biller: Biller, amount: Decimal) {
    if (biller.minAmount && amount.lt(biller.minAmount.toString())) {
      throw new BadRequestException(`Minimum amount is ${biller.minAmount}`);
    }
    if (biller.maxAmount && amount.gt(biller.maxAmount.toString())) {
      throw new BadRequestException(`Maximum amount is ${biller.maxAmount}`);
    }
  }

  /** In-person: the client sends a bill code (variation) or biller code. */
  private async findTargetByCode(code?: string): Promise<PurchaseTarget> {
    const bill = await this.prisma.bill.findFirst({
      where: { code, isActive: true },
      include: { biller: { include: { category: true } } },
    });
    if (bill) return { biller: bill.biller, bill };

    const biller = await this.prisma.biller.findFirst({
      where: { code, isActive: true },
      include: { category: true },
    });
    if (!biller) {
      throw new NotFoundException('No bill with the provided code found');
    }
    return { biller, bill: null };
  }

  private transformBiller(
    biller: Biller & { category: { slug: string }; bills: Bill[] },
    includeBill?: boolean,
  ) {
    return {
      name: biller.name,
      category: biller.category.slug,
      code: biller.code,
      sortOrder: biller.sortOrder,
      ...(biller.logo && { logo: biller.logo }),
      commission: parseFloat(biller.commissionRate.toString()),
      ...(biller.minAmount && { minAmount: biller.minAmount }),
      ...(biller.maxAmount && { maxAmount: biller.maxAmount }),
      ...(biller.hasBills &&
        includeBill && {
        bills: biller.bills
          .sort(
            (a, b) =>
              parseFloat(a.amount.toString()) -
              parseFloat(b.amount.toString()),
          )
          .map((bill) => this.tranformBill(bill)),
      }),
    };
  }

  private tranformBill(bill: Bill): BillResponseDto {
    return {
      name: bill.name,
      code: bill.code,
      amount: bill.amount,
      currencyCode: bill.currencyCode,
      ...(bill.dataAllowanceValue &&
        bill.dataAllowanceUnit && {
        dataAllowance: `${bill.dataAllowanceValue}${bill.dataAllowanceUnit}`,
      }),
      ...(bill.validityValue &&
        bill.validityUnit && {
        validity: bill.validityValue,
        validityUnit: bill.validityUnit,
      }),
    };
  }
}
