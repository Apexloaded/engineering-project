import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { Environment, ExternalProvider } from '@/generated/prisma/enums';
import { Prisma } from '@/generated/prisma/client';
import { PrismaService } from '@/shared/database/prisma';
import { EnvService } from '@/config/env.service';
import {
  ProviderBiller,
  ProviderBillerBills,
  SyncOptions,
  SyncStatistics,
} from './common/interfaces';
import { formatSequentialBillCode } from './common/utils';
// import { KudaService } from './kuda/services';
import { SafeHavenService } from './safe-haven/services';

interface BillSyncResult {
  created: boolean;
  updated: boolean;
}

interface BillerSyncResult {
  billerCreated: boolean;
  billerUpdated: boolean;
  billsScanned: number;
  billsCreated: number;
  billsUpdated: number;
}

@Injectable()
export class ProviderSyncService {
  private readonly logger = new Logger(ProviderSyncService.name);

  constructor(
    private readonly prisma: PrismaService,
    // private readonly kuda: KudaService,
    private readonly safeHaven: SafeHavenService,
    private readonly envService: EnvService,
  ) {}

  async syncProvider(options: SyncOptions): Promise<{
    success: true;
    providerId: string;
    statistics: SyncStatistics;
  }> {
    const startedAt = Date.now();
    const provider = await this.prisma.billPaymentProvider.findUnique({
      where: { id: options.providerId },
      select: { id: true, name: true, provider: true, isActive: true },
    });

    if (!provider) {
      throw new NotFoundException(`Provider ${options.providerId} not found`);
    }
    if (provider.provider !== ExternalProvider.SAFE_HAVEN) {
      throw new BadRequestException(
        `Provider ${provider.name} is not supported by the Safe Haven sync`,
      );
    }
    // if (provider.provider !== ExternalProvider.KUDA) {
    //   throw new BadRequestException(
    //     `Provider ${provider.name} is not supported by the Kuda sync`,
    //   );
    // }
    if (!provider.isActive) {
      throw new BadRequestException(`Provider ${provider.name} is inactive`);
    }

    const environment: Environment =
      this.envService.envMap[this.envService.nodeEnv];
    const config = await this.prisma.billPaymentProviderConfig.findFirst({
      where: {
        providerId: provider.id,
        environment,
        isActive: true,
      },
      select: { id: true },
    });

    if (!config) {
      throw new NotFoundException(
        `No active ${environment} config found for ${provider.name}`,
      );
    }

    const billers = await this.safeHaven.fetchAllAvailableBills();
    // const billers = await this.kuda.fetchAllAvailableBills();
    if (billers.length === 0) {
      throw new BadRequestException(
        'Kuda returned an empty catalogue; no records were changed',
      );
    }

    const categories = await this.prisma.billCategory.findMany({
      select: { id: true, type: true },
    });
    const categoryIds = new Map(
      categories.map((category) => [category.type, category.id]),
    );

    for (const biller of billers) {
      if (!categoryIds.has(biller.category)) {
        throw new NotFoundException(
          `Bill category ${biller.category} is not configured`,
        );
      }
    }

    const statistics: SyncStatistics = {
      billersScanned: billers.length,
      billersCreated: 0,
      billersUpdated: 0,
      billsScanned: 0,
      billsCreated: 0,
      billsUpdated: 0,
      duration: 0,
    };
    const seenProviderBillerIds = new Set<string>();

    // this.logger.log(`Starting Safe Haven bill catalogue sync for ${provider.name}`);
    this.logger.log(`Starting Kuda bill catalogue sync for ${provider.name}`);

    for (const biller of billers) {
      const categoryId = categoryIds.get(biller.category);
      if (!categoryId) {
        throw new NotFoundException(
          `Bill category ${biller.category} is not configured`,
        );
      }

      const result = await this.syncBiller(
        biller,
        categoryId,
        provider.id,
        config.id,
      );
      seenProviderBillerIds.add(biller.providerBillerId);
      statistics.billersCreated += result.billerCreated ? 1 : 0;
      statistics.billersUpdated += result.billerUpdated ? 1 : 0;
      statistics.billsScanned += result.billsScanned;
      statistics.billsCreated += result.billsCreated;
      statistics.billsUpdated += result.billsUpdated;
    }

    await this.deactivateStaleRecords(provider.id, [...seenProviderBillerIds]);

    statistics.duration = Date.now() - startedAt;
    this.logger.log(
      `Kuda sync completed: ${statistics.billersScanned} billers, ` +
        `${statistics.billsScanned} bills scanned in ${statistics.duration}ms`,
    );

    return { success: true, providerId: provider.id, statistics };
  }

  private async syncBiller(
    source: ProviderBiller,
    categoryId: string,
    providerId: string,
    configId: string,
  ): Promise<BillerSyncResult> {
    const billerFields = {
      name: source.name,
      code: source.code,
      description: source.description ?? null,
      logo: source.logo || null,
      categoryId,
      currencyCode: source.currency ?? null,
      countryCode: source.country.isoName,
      hasBills: source.supportsBills,
      minAmount: source.minSourceAmount ?? null,
      maxAmount: source.maxSourceAmount ?? null,
      sortOrder: source.sortOrder ?? 0,
      isActive: source.isActive,
      isB2BEnabled: true,
    };
    const syncHash = this.generateSyncHash(billerFields);

    return this.prisma.$transaction(async (tx) => {
      const existingBiller = await tx.biller.findUnique({
        where: { code: source.code },
        select: { id: true, syncHash: true, isActive: true },
      });

      let biller: { id: string };
      let billerCreated = false;
      let billerUpdated = false;

      if (!existingBiller) {
        biller = await tx.biller.create({
          data: { ...billerFields, syncHash },
          select: { id: true },
        });
        billerCreated = true;
      } else if (
        existingBiller.syncHash !== syncHash ||
        existingBiller.isActive !== source.isActive
      ) {
        biller = await tx.biller.update({
          where: { id: existingBiller.id },
          data: { ...billerFields, syncHash },
          select: { id: true },
        });
        billerUpdated = true;
      } else {
        biller = existingBiller;
      }

      const existingProviderBiller = await tx.providerBiller.findUnique({
        where: { providerBillerId: source.providerBillerId },
        select: {
          id: true,
          billerId: true,
          configId: true,
          isActive: true,
        },
      });
      const providerBillerFields = {
        billerId: biller.id,
        providerId,
        configId,
        isActive: source.isActive,
      };

      let providerBiller: { id: string };
      if (!existingProviderBiller) {
        providerBiller = await tx.providerBiller.create({
          data: {
            ...providerBillerFields,
            providerBillerId: source.providerBillerId,
            commission: source.providerCommission,
            commissionType: source.providerCommissionType,
            commissionCap: source.providerCommissionCap ?? null,
          },
          select: { id: true },
        });
      } else {
        const mappingChanged =
          existingProviderBiller.billerId !== biller.id ||
          existingProviderBiller.configId !== configId ||
          existingProviderBiller.isActive !== source.isActive;
        providerBiller = mappingChanged
          ? await tx.providerBiller.update({
              where: { id: existingProviderBiller.id },
              data: providerBillerFields,
              select: { id: true },
            })
          : existingProviderBiller;
      }

      const billsResult = await this.syncBills(
        tx,
        source,
        biller.id,
        providerBiller.id,
      );

      return {
        billerCreated,
        billerUpdated,
        billsScanned: source.supportsBills ? (source.bills?.length ?? 0) : 0,
        billsCreated: billsResult.created,
        billsUpdated: billsResult.updated,
      };
    });
  }

  private async syncBills(
    tx: Prisma.TransactionClient,
    source: ProviderBiller,
    billerId: string,
    providerBillerId: string,
  ): Promise<{ created: number; updated: number }> {
    let created = 0;
    let updated = 0;
    const seenBillIds = new Set<string>();
    const seenVariationCodes = new Set<string>();

    if (source.isActive && source.supportsBills) {
      for (const sourceBill of source.bills ?? []) {
        if (seenVariationCodes.has(sourceBill.variationCode)) {
          this.logger.warn(
            `Skipping duplicate variation ${sourceBill.variationCode} for ${source.code}`,
          );
          continue;
        }
        seenVariationCodes.add(sourceBill.variationCode);

        const billResult = await this.syncBill(
          tx,
          sourceBill,
          billerId,
          providerBillerId,
          source.shortCode ?? source.code,
        );
        seenBillIds.add(billResult.id);
        created += billResult.created ? 1 : 0;
        updated += billResult.updated ? 1 : 0;
      }
    }

    await tx.providerBill.updateMany({
      where: {
        providerBillerId,
        isActive: true,
        ...(seenBillIds.size > 0 && {
          billId: { notIn: [...seenBillIds] },
        }),
      },
      data: { isActive: false },
    });

    return { created, updated };
  }

  private async syncBill(
    tx: Prisma.TransactionClient,
    source: ProviderBillerBills,
    billerId: string,
    providerBillerId: string,
    billerCode: string,
  ): Promise<BillSyncResult & { id: string }> {
    const billFields = {
      name: source.name,
      description: source.description ?? null,
      type: source.type ?? null,
      identityCode: source.variationCode,
      isFixedAmount: source.isAmountFixed,
      amount: source.amount,
      currencyCode: source.currency,
      dataAllowanceUnit: source.dataAllowanceUnit ?? null,
      dataAllowanceValue: source.dataAllowanceValue ?? null,
      voiceMinutes: source.voiceMinutes ?? null,
      smsAllowance: source.smsAllowance ?? null,
      validityValue: source.validityValue ?? null,
      validityUnit: source.validityUnit ?? null,
      isActive: true,
    };
    const hashFields = {
      ...billFields,
      metadata: source.metadata ?? null,
    };
    const billData = {
      ...billFields,
      syncHash: this.generateSyncHash(hashFields),
      metadata: source.metadata ?? Prisma.DbNull,
    };

    const existingBill = await tx.bill.findUnique({
      where: {
        billerId_identityCode: {
          billerId,
          identityCode: source.variationCode,
        },
      },
      select: { id: true, syncHash: true, isActive: true },
    });

    let bill: { id: string };
    let billCreated = false;
    let billUpdated = false;

    if (!existingBill) {
      const billCount = await tx.bill.count({
        where: { billerId, code: { startsWith: `${billerCode}-` } },
      });
      bill = await tx.bill.create({
        data: {
          ...billData,
          billerId,
          code: formatSequentialBillCode(billerCode, billCount + 1),
        },
        select: { id: true },
      });
      billCreated = true;
    } else if (
      existingBill.syncHash !== billData.syncHash ||
      !existingBill.isActive
    ) {
      bill = await tx.bill.update({
        where: { id: existingBill.id },
        data: billData,
        select: { id: true },
      });
      billUpdated = true;
    } else {
      bill = existingBill;
    }

    const existingProviderBill = await tx.providerBill.findFirst({
      where: { billId: bill.id, providerBillerId },
      select: { id: true, providerBillCode: true, isActive: true },
    });
    const providerBillCode = source.providerVariationCode || null;

    if (!existingProviderBill) {
      await tx.providerBill.create({
        data: { billId: bill.id, providerBillerId, providerBillCode },
      });
    } else if (
      existingProviderBill.providerBillCode !== providerBillCode ||
      !existingProviderBill.isActive
    ) {
      await tx.providerBill.update({
        where: { id: existingProviderBill.id },
        data: { providerBillCode, isActive: true },
      });
    }

    return { id: bill.id, created: billCreated, updated: billUpdated };
  }

  private async deactivateStaleRecords(
    providerId: string,
    seenProviderBillerIds: string[],
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.providerBiller.updateMany({
        where: {
          providerId,
          isActive: true,
          providerBillerId: { notIn: seenProviderBillerIds },
        },
        data: { isActive: false },
      });

      await tx.providerBill.updateMany({
        where: {
          isActive: true,
          providerBiller: {
            is: { providerId, isActive: false },
          },
        },
        data: { isActive: false },
      });

      await tx.bill.updateMany({
        where: {
          isActive: true,
          providerBills: { none: { isActive: true } },
          biller: {
            is: { providerBillers: { some: { providerId } } },
          },
        },
        data: { isActive: false },
      });

      await tx.biller.updateMany({
        where: {
          isActive: true,
          AND: [
            { providerBillers: { some: { providerId } } },
            { providerBillers: { none: { isActive: true } } },
          ],
        },
        data: { isActive: false },
      });
    });
  }

  private generateSyncHash(data: Record<string, unknown>): string {
    const normalized = Object.fromEntries(
      Object.entries(data).sort(([left], [right]) => left.localeCompare(right)),
    );
    return createHash('sha256')
      .update(JSON.stringify(normalized))
      .digest('hex');
  }
}
