import { Injectable, Logger } from '@nestjs/common';
import {
  BillAdapter,
  BillPurchaseRequest,
  IBillPurchaseResponse,
  ICheckBillStatusResponse,
  PaginationOptions,
  ProviderBiller,
  ProviderBillerBills,
} from '../../common';
import { KudaClientService } from './kuda-client.service';
import {
  generateExternalRef,
  generateRandomId,
  toKobo,
  toNaira,
} from '@/shared/common/utils';
import {
  IGetKudaBillerResponse,
  IKudaBiller,
  KudaRequest,
  KUDA_SERVICE_TYPE,
  KUDA_BILL_TYPE,
  IKudaBillerItems,
  IGetKudaGiftCardResponse,
  IKudaBillPurchaseResponse,
  IKudaBillStatusResponse,
  IKudaBillValidationResponse,
} from '../common';
import {
  BillCategoryType,
  ExternalProvider,
  TransactionStatus,
} from '@/generated/prisma/enums';
import {
  extractDataPlanInfoFromName,
  generateBillCode,
  generateBillVariationCode,
  transformName,
  computeBillerSortOrder,
  extractVariantTag,
  resolveBillerAmountRange,
  extractCleanPlanInfo,
} from '../../common/utils';
import { PaginatedResult } from '@/shared/interfaces';

// Constants
interface CommissionConfig {
  rate: number;
  cap?: number;
}

/**
 * Per-biller commission rates for Kuda.
 * During sync, these rates are written to ProviderBiller.commission on create.
 * Admin can override per-biller via PATCH /admin/bills/provider-billers/:id/commission.
 */
const KUDA_BILLER_COMMISSIONS: Record<string, CommissionConfig> = {
  // Airtime & Data
  MTN: { rate: 2.8 },
  AIRTEL: { rate: 2.8 },
  GLO: { rate: 4.0 },
  T2MOBILE: { rate: 4.8 },
  SPECTRANET: { rate: 2.0 },
  SMILE: { rate: 2.0 },
  SWIFT: { rate: 0.64 },
  IPNX: { rate: 0.24 },
  // Cable TV
  DSTV: { rate: 1.6 },
  GOTV: { rate: 1.6 },
  STARTIMES: { rate: 1.2 },
  SHOWMAX: { rate: 1.2 },
  // Electricity
  AEDC: { rate: 1.2 },
  EEDC: { rate: 1.2, cap: 2500 },
  KAEDCO: { rate: 1.2 },
  PHEDC: { rate: 1.2 },
  JEDC: { rate: 1.12 },
  IBEDC: { rate: 0.96 },
  IKEDC: { rate: 0.8 },
  EKEDC: { rate: 1.12, cap: 4000 },
  BEDC: { rate: 1.2 },
  KEDCO: { rate: 1.12 },
  YEDC: { rate: 0.96 },
  APLE: { rate: 1.2, cap: 2500 },
  // Betting
  SPORTYBET: { rate: 0.48, cap: 800 },
  NAIRABET: { rate: 0.2 },
  BET9JA: { rate: 0.32 },
  MERRYBET: { rate: 0.16 },
  '1XBET': { rate: 0.24 },
  BETWAY: { rate: 0.24 },
  BETKING: { rate: 0.48, cap: 800 },
  HALLABET: { rate: 0.16 },
  FOOTBALL: { rate: 0.48, cap: 800 }, // Football.com
  SUREBET: { rate: 0.008 },
  BANGBET: { rate: 0.004 },
  MLOTTO: { rate: 0.24 },
  MSPORTS: { rate: 0.48, cap: 800 },
  BETGR8: { rate: 1.2, cap: 2000 },
  BETBABA: { rate: 0.0016 },
  ACCESSBET: { rate: 0.4, cap: 1000 },
  // Education
  JAMB: { rate: 0.24 },
  // Transport
  LASG: { rate: 0.008 },
  COWRY: { rate: 0.008 },
  // Solar
  LUMOS: { rate: 0.4, cap: 500 },
  PRIVIDA: { rate: 0.4, cap: 500 },
  SWITCH: { rate: 0.4, cap: 500 }, // Switch Solar
  GREENLIGHT: { rate: 0.4, cap: 500 },
};

/** Category-level fallback when no per-biller match is found */
const CATEGORY_COMMISSION_FALLBACK: Partial<
  Record<BillCategoryType, CommissionConfig>
> = {
  [BillCategoryType.AIRTIME]: { rate: 2.8 },
  [BillCategoryType.MOBILE_DATA]: { rate: 2.8 },
  [BillCategoryType.CABLE_TV]: { rate: 1.2 },
  [BillCategoryType.ELECTRICITY]: { rate: 1.2 },
  [BillCategoryType.BETTING]: { rate: 0.24 },
  [BillCategoryType.SOLAR]: { rate: 0.4, cap: 500 },
  [BillCategoryType.ESIM]: { rate: 1.5 },
  [BillCategoryType.GIFT_CARD]: { rate: 1.0 },
};

const LOOKUP_CATEGORIES = new Set<BillCategoryType>([
  BillCategoryType.CABLE_TV,
  BillCategoryType.ELECTRICITY,
]);

const VALIDATION_CATEGORIES = new Set<BillCategoryType>([
  BillCategoryType.CABLE_TV,
  BillCategoryType.ELECTRICITY,
]);

interface CategoryConfig {
  response: IGetKudaBillerResponse | IGetKudaGiftCardResponse;
  category: BillCategoryType;
}

@Injectable()
export class KudaService extends BillAdapter {
  private readonly logger = new Logger(KudaService.name);
  private readonly requests: Record<BillCategoryType, KudaRequest>;

  constructor(private readonly kudaService: KudaClientService) {
    super();
    this.requests = this.initializeRequests();
    this.provider = ExternalProvider.KUDA;
  }

  async fetchAvailableBills(
    options: PaginationOptions,
  ): Promise<PaginatedResult<ProviderBiller>> {
    try {
      const { page, size } = options;

      const responses = await this.fetchAllBillData();

      const categoryConfigs = this.createCategoryConfigs(responses);
      const allBillers = this.processCategoryConfigs(categoryConfigs);

      // Get only data and airtime providers
      // const filteredBillers = allBillers.filter((biller) =>
      //   [BillCategoryType.CABLE_TV].includes(biller.category as any),
      // );

      // return filteredBillers as any;

      this.logger.log(`Total billers fetched from Kuda: ${allBillers.length}`);
      // Paginate the results
      const start = (page - 1) * size;
      const end = start + size;
      const paginatedData = allBillers.slice(start, end);

      return {
        data: paginatedData,
        total: allBillers.length,
        page,
        size,
        hasMore: end < allBillers.length,
      };
    } catch (error) {
      this.logger.error('Failed to fetch available bills from Kuda', error);
      throw error;
    }
  }

  async fetchBillDetails(billCode: string): Promise<ProviderBiller | null> {
    // TODO: Implement bill details fetching
    return null;
  }

  async purchaseBill(
    data: BillPurchaseRequest,
  ): Promise<IBillPurchaseResponse> {
    this.validateBillPurchaseRequest(data);

    if (!data.phoneNumber) {
      throw new Error('Phone number is required');
    }

    const identifier: Partial<Record<BillCategoryType, string>> = {
      [BillCategoryType.AIRTIME]: data.phoneNumber,
      [BillCategoryType.MOBILE_DATA]: data.phoneNumber,
      [BillCategoryType.CABLE_TV]: data.smartCardNumber!,
      [BillCategoryType.ELECTRICITY]: data.meterNumber!,
    };

    const reference = data.reference || generateExternalRef('BC', '');
    const purchaseBillRequest: KudaRequest = {
      serviceType: KUDA_SERVICE_TYPE.ADMIN_PURCHASE_BILL,
      requestRef: reference,
      data: {
        CustomerFirstName: data.customerName,
        CustomerIdentifier: identifier[data.category],
        PhoneNumber: data.phoneNumber,
        BillItemIdentifier: data.providerBillCode,
        Amount: toKobo(data.amount).toString(),
      },
    };

    const response =
      await this.kudaService.postApi<IKudaBillPurchaseResponse>(
        purchaseBillRequest,
      );

    return {
      reference,
      success: response.status,
      rawResponse: response,
      providerStatus: response.statusCode,
    };
  }

  async checkBillStatus(reference: string): Promise<ICheckBillStatusResponse> {
    const request: KudaRequest = {
      serviceType: KUDA_SERVICE_TYPE.BILL_TSQ,
      requestRef: generateExternalRef('BC', ''),
      data: {
        BillRequestRef: reference,
      },
    };

    const getStatus: Record<string, TransactionStatus> = {
      Successful: TransactionStatus.COMPLETED,
      Failed: TransactionStatus.FAILED,
      Pending: TransactionStatus.PENDING,
    };
    const response =
      await this.kudaService.postApi<IKudaBillStatusResponse>(request);

    let status: TransactionStatus = TransactionStatus.PENDING;
    if (response.data) {
      status =
        getStatus[response.data.finalStatus] ?? TransactionStatus.PENDING;
    }
    if (response.data?.hasBeenReversed) {
      status = TransactionStatus.REVERSED;
    }

    return {
      success: status === TransactionStatus.COMPLETED,
      reference,
      status,
      message: response.message,
      rawResponse: response,
      ...(response.data?.pin && {
        data: {
          pin: {
            number: response.data.pin.number,
            serial: response.data.pin.serial,
            instructions: response.data.pin.instructions,
          },
        },
      }),
    };
  }

  async validateCustomer(data: {
    customerId: string;
    billCode: string;
  }): Promise<{ valid: boolean; customerName?: string; customerInfo?: any }> {
    const request: KudaRequest = {
      serviceType: KUDA_SERVICE_TYPE.VERIFY_BILL_CUSTOMER,
      requestRef: generateExternalRef('BC', ''),
      data: {
        KudaBillItemIdentifier: data.billCode,
        CustomerIdentification: data.customerId,
      },
    };

    const response =
      await this.kudaService.postApi<IKudaBillValidationResponse>(request);

    // TODO: Implement customer validation
    return {
      valid: true,
      customerName: response.data.customerName,
      customerInfo: response,
    };
  }

  async healthCheck(): Promise<boolean> {
    // TODO: Implement actual health check
    return true;
  }

  async accountBalance(): Promise<{ balance: number; currency: string }> {
    // TODO: Implement actual balance check
    return {
      balance: 2000,
      currency: 'NGN',
    };
  }

  // Private helper methods

  private initializeRequests(): Record<BillCategoryType, KudaRequest> {
    const createBillerRequest = (billTypeName: string): KudaRequest => ({
      serviceType: KUDA_SERVICE_TYPE.GET_BILLERS_BY_TYPE,
      requestRef: generateRandomId(),
      data: { BillTypeName: billTypeName },
    });

    return {
      [BillCategoryType.AIRTIME]: createBillerRequest(KUDA_BILL_TYPE.AIRTIME),
      [BillCategoryType.MOBILE_DATA]: createBillerRequest(
        KUDA_BILL_TYPE.MODILE_DATA,
      ),
      [BillCategoryType.CABLE_TV]: createBillerRequest(KUDA_BILL_TYPE.CABLE_TV),
      [BillCategoryType.ELECTRICITY]: createBillerRequest(
        KUDA_BILL_TYPE.ELECTRICITY,
      ),
      [BillCategoryType.BETTING]: createBillerRequest(KUDA_BILL_TYPE.BETTING),
      [BillCategoryType.ESIM]: createBillerRequest(KUDA_BILL_TYPE.ESIM),
      [BillCategoryType.SOLAR]: createBillerRequest(KUDA_BILL_TYPE.SOLAR),
      [BillCategoryType.GIFT_CARD]: {
        serviceType: KUDA_SERVICE_TYPE.GET_GIFT_CARD,
        requestRef: generateRandomId(),
      },
    };
  }

  private async fetchAllBillData() {
    return Promise.all([
      this.kudaService.postApi<IGetKudaBillerResponse>(this.requests.AIRTIME),
      this.kudaService.postApi<IGetKudaBillerResponse>(
        this.requests.MOBILE_DATA,
      ),
      this.kudaService.postApi<IGetKudaBillerResponse>(this.requests.CABLE_TV),
      this.kudaService.postApi<IGetKudaBillerResponse>(
        this.requests.ELECTRICITY,
      ),
      this.kudaService.postApi<IGetKudaBillerResponse>(this.requests.BETTING),
      this.kudaService.postApi<IGetKudaBillerResponse>(this.requests.SOLAR),
      this.kudaService.postApi<IGetKudaBillerResponse>(this.requests.ESIM),
      this.kudaService.postApi<IGetKudaGiftCardResponse>(
        this.requests.GIFT_CARD,
      ),
    ]);
  }

  private createCategoryConfigs([
    airtime,
    mobileData,
    cableTv,
    electricity,
    betting,
    solar,
    esim,
    giftcards,
  ]: [
    IGetKudaBillerResponse,
    IGetKudaBillerResponse,
    IGetKudaBillerResponse,
    IGetKudaBillerResponse,
    IGetKudaBillerResponse,
    IGetKudaBillerResponse,
    IGetKudaBillerResponse,
    IGetKudaGiftCardResponse,
  ]): CategoryConfig[] {
    return [
      { response: airtime, category: BillCategoryType.AIRTIME },
      { response: mobileData, category: BillCategoryType.MOBILE_DATA },
      { response: cableTv, category: BillCategoryType.CABLE_TV },
      { response: electricity, category: BillCategoryType.ELECTRICITY },
      { response: betting, category: BillCategoryType.BETTING },
      { response: solar, category: BillCategoryType.SOLAR },
      { response: esim, category: BillCategoryType.ESIM },
      { response: giftcards, category: BillCategoryType.GIFT_CARD },
    ];
  }

  private processCategoryConfigs(configs: CategoryConfig[]): ProviderBiller[] {
    return configs.flatMap(({ response, category }) =>
      this.processCategoryBillers(response, category),
    );
  }

  private processCategoryBillers(
    response: IGetKudaBillerResponse | IGetKudaGiftCardResponse,
    category: BillCategoryType,
  ): ProviderBiller[] {
    if (!response?.status) {
      return [];
    }

    if ('billers' in response.data) {
      return this.processBillerResponse(
        response.data.billers,
        category,
        response.configId,
      );
    }

    if ('giftCardData' in response.data) {
      return this.processGiftCardResponse(response.data.giftCardData, category);
    }

    return [];
  }

  private processBillerResponse(
    billers: IKudaBiller[],
    category: BillCategoryType,
    providerConfigId: string,
  ): ProviderBiller[] {
    const validBillers = billers
      .filter(
        (b) => b.billItems.length > 0 && b.billItems.some((bi) => bi.isActive),
      )
      .map((biller) => {
        // For airtime, filter out items that look like data plans (have data allowance info)
        if (category === BillCategoryType.AIRTIME) {
          biller = {
            ...biller,
            billItems: biller.billItems.filter(
              (item) => !extractDataPlanInfoFromName(item.name).data,
            ),
          };
          if (biller.billItems.length === 0) return null;
        }

        const sortOrder = this.calculateSortOrder(category, biller.name);
        return this.transformBiller(
          biller,
          category,
          sortOrder,
          providerConfigId,
        );
      })
      .filter((b): b is ProviderBiller => b !== null);

    this.logger.log(`Fetched ${validBillers.length} ${category} billers`);
    return validBillers;
  }

  private processGiftCardResponse(
    giftCardData: any,
    category: BillCategoryType,
  ): ProviderBiller[] {
    // TODO: Implement gift card processing
    return [];
  }

  private calculateSortOrder(category: BillCategoryType, name: string): number {
    return computeBillerSortOrder(category, name);
  }

  private resolveCommission(
    name: string,
    category: BillCategoryType,
  ): CommissionConfig {
    const key = name.toUpperCase().split(' ')[0];
    return (
      KUDA_BILLER_COMMISSIONS[key] ??
      CATEGORY_COMMISSION_FALLBACK[category] ?? { rate: 1.0 }
    );
  }

  private transformBiller(
    kudaBiller: IKudaBiller,
    category: BillCategoryType,
    sortOrder: number,
    providerConfigId: string,
  ): ProviderBiller {
    if (category === 'CABLE_TV') {
      console.log(kudaBiller);
    }
    const hasVariations = this.determineHasVariations(kudaBiller, category);
    const { minSourceAmount: minAmount, maxSourceAmount: maxAmount } =
      resolveBillerAmountRange(category);
    const name = transformName(kudaBiller.name);
    const variantTag = extractVariantTag(kudaBiller.name);
    const billerCode = generateBillCode(name, category, 'NG', variantTag);
    const shortCode = generateBillCode(name, category, 'NG');
    const variations = this.createVariations(
      kudaBiller,
      hasVariations,
      billerCode,
      category,
    );

    const commission = this.resolveCommission(name, category);

    return {
      name,
      code: billerCode,
      shortCode,
      logo: kudaBiller.billerIconUrl,
      description: kudaBiller.description,
      category,
      supportsLookup: LOOKUP_CATEGORIES.has(category),
      supportsBills: hasVariations,
      requiresValidation: VALIDATION_CATEGORIES.has(category),
      isActive: true,
      provider: { name: ExternalProvider.KUDA, id: providerConfigId },
      providerBillerId: kudaBiller.id,
      ...(hasVariations && {
        providerBillerCode: kudaBiller.billItems[0].kudaIdentifier,
      }),
      providerCommission: commission.rate,
      providerCommissionType: 'PERCENTAGE',
      providerCommissionCap: commission.cap,
      currency: 'NGN',
      country: { isoName: 'NG', name: 'Nigeria' },
      minSourceAmount: minAmount,
      maxSourceAmount: maxAmount,
      sortOrder,
      ...(variations.length && { bills: variations }),
      metadata: {
        kudaBillerId: kudaBiller.id,
        kudaBillTypeId: kudaBiller.billTypeId,
        billerIconUrl: kudaBiller.billerIconUrl,
        totalVariations: variations.length,
      },
    };
  }

  private determineHasVariations(
    kudaBiller: IKudaBiller,
    category: BillCategoryType,
  ): boolean {
    return (
      kudaBiller.billItems &&
      kudaBiller.billItems.length > 0 &&
      category !== BillCategoryType.AIRTIME
    );
  }

  private createVariations(
    kudaBiller: IKudaBiller,
    hasVariations: boolean,
    billerCode: string,
    category: BillCategoryType,
  ): ProviderBillerBills[] {
    if (!hasVariations) {
      return [];
    }

    return kudaBiller.billItems
      .filter((item) => item.isActive)
      .map((item) => this.transformBillItem(item, billerCode, category));
  }

  private transformBillItem(
    item: IKudaBillerItems,
    billerCode: string,
    category: BillCategoryType,
  ): ProviderBillerBills {
    const planInfo = extractDataPlanInfoFromName(item.name);
    const extractedInfo = extractCleanPlanInfo(planInfo);
    const amount = toNaira(item.amount);
    const variantTag = extractVariantTag(item.name);
    const variationCode = generateBillVariationCode({
      billerCode,
      amount,
      ...extractedInfo,
      variantTag,
    });

    const vendType =
      category === BillCategoryType.ELECTRICITY
        ? (item.name.split(' ')[1] as ProviderBillerBills['type'])
        : extractedInfo.dataAllowanceValue
          ? 'DATA'
          : 'BUNDLE';

    return {
      providerVariationCode: item.kudaIdentifier || item.id,
      variationCode,
      name: item.name,
      description: item.description,
      amount,
      isAmountFixed: item.isFixedPrice,
      ...extractedInfo,
      type: vendType,
      currency: 'NGN',
      metadata: {
        kudaItemId: item.id,
        kudaBillerId: item.billerId,
        isFixedPrice: item.isFixedPrice,
        vendingAggregator: item.vendingAggregator,
      },
    };
  }
}
