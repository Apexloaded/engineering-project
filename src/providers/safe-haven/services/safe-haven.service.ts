import { Injectable, Logger } from '@nestjs/common';
import {
  BillPurchaseRequest,
  IBillPurchaseResponse,
  ICheckBillStatusResponse,
  PaginationOptions,
  ProviderBiller,
  ProviderBillerBills,
} from '../../common';
import {
  transformName,
  extractDataPlanInfoFromName,
  generateBillCode,
  generateBillSyncHash,
  generateBillVariationCode,
  normalizePlanName,
  computeBillerSortOrder,
  extractVariantTag,
  resolveBillerAmountRange,
  extractCleanPlanInfo,
} from '../../common/utils';
import { hashValue, normalizeNaira } from '@/shared/common/utils';
import { PaginatedResult } from '@/shared/interfaces';
import { safeHavenRoute } from '../routes';
import { SafeHavenApiResponse } from '../interfaces';
import {
  ISafeHavenAccountBalanceResponse,
  ISafeHavenVASBillTransaction,
  ISafeHavenVASProduct,
  ISafeHavenVASPurchaseRequest,
  ISafeHavenVASService,
  ISafeHavenVASServiceCategory,
  ISafeHavenVASVerifyCustomerRequest,
  ISafeHavenVASVerifyCustomerResponse,
} from '../interfaces';
import {
  BankAccountPurpose,
  BillCategoryType,
  ExternalProvider,
  TransactionStatus,
} from '@/generated/prisma/enums';
import Decimal from 'decimal.js';
import { SafeHavenClientService } from './safe-have-client.service';

interface CommissionConfig {
  rate: number;
  cap?: number;
}
const LOOKUP_CATEGORIES = new Set<BillCategoryType>([
  BillCategoryType.CABLE_TV,
  BillCategoryType.ELECTRICITY,
]);

const VALIDATION_CATEGORIES = new Set<BillCategoryType>([
  BillCategoryType.CABLE_TV,
  BillCategoryType.ELECTRICITY,
]);

const SAFE_HAVEN_BILLER_COMMISSIONS: Record<string, CommissionConfig> = {
  // Airtime & Data
  MTN: { rate: 3.0 },
  AIRTEL: { rate: 3.0 },
  GLO: { rate: 3.0 },
  T2MOBILE: { rate: 3.0 },
  // Cable TV
  DSTV: { rate: 1.5 },
  GOTV: { rate: 1.5 },
  STARTIMES: { rate: 1.5 },
  // Electricity
  BEDC: { rate: 1.1 },
  EKEDC: { rate: 0.8 },
  AEDC: { rate: 1.0 },
  EEDC: { rate: 1.0 },
  IBEDC: { rate: 0.8 },
  IKEDC: { rate: 0.8 },
  JEDC: { rate: 1.1 },
  KAEDCO: { rate: 1.1 },
  KEDCO: { rate: 1.0 },
  PHEDC: { rate: 1.0 },
  YEDC: { rate: 1.0 },
};

/**
 * Category-level commission rates for SafeHaven.
 * During sync, these rates are written to ProviderBiller.commission on create.
 * Admin can override per-biller via PATCH /admin/bills/provider-billers/:id/commission.
 */
const DEFAULT_COMMISSIONS: Partial<Record<BillCategoryType, number>> = {
  [BillCategoryType.AIRTIME]: 0.5,
  [BillCategoryType.MOBILE_DATA]: 1.0,
  [BillCategoryType.CABLE_TV]: 50,
  [BillCategoryType.ELECTRICITY]: 1.5,
};

const SERVICE_CATEGORY_MAP: Record<string, BillCategoryType> = {
  AIRTIME: BillCategoryType.AIRTIME,
  DATA: BillCategoryType.MOBILE_DATA,
  CABLETV: BillCategoryType.CABLE_TV,
  UTILITY: BillCategoryType.ELECTRICITY,
};

interface SafeHavenCategoryWithProducts {
  serviceCategory: ISafeHavenVASServiceCategory;
  products: ISafeHavenVASProduct[];
  billCategory: BillCategoryType;
}

@Injectable()
export class SafeHavenService {
  private readonly logger = new Logger(SafeHavenService.name);
  private provider: string | null = null;

  constructor(private readonly safeHavenClient: SafeHavenClientService) {
    this.provider = ExternalProvider.SAFE_HAVEN;
  }

  async fetchAvailableBills(
    options: PaginationOptions,
  ): Promise<PaginatedResult<ProviderBiller>> {
    try {
      const { page, size } = options;

      const categoriesWithProducts = await this.fetchAllBillData();

      // return categoriesWithProducts as any;

      const allBillers = categoriesWithProducts.map((entry) =>
        this.transformCategoryToBiller(entry),
      );

      this.logger.log(
        `Total billers fetched from Safe Haven: ${allBillers.length}`,
      );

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
      this.logger.error(
        'Failed to fetch available bills from Safe Haven',
        error,
      );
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

    const endpointMap: Partial<Record<BillCategoryType, string>> = {
      [BillCategoryType.AIRTIME]: safeHavenRoute.vas.purchaseAirtime,
      [BillCategoryType.MOBILE_DATA]: safeHavenRoute.vas.purchaseData,
      [BillCategoryType.CABLE_TV]: safeHavenRoute.vas.purchaseCableTv,
      [BillCategoryType.ELECTRICITY]: safeHavenRoute.vas.purchaseElectricity,
    };

    const endpointUrl = endpointMap[data.category];
    if (!endpointUrl) {
      throw new Error(`Unsupported bill category: ${data.category}`);
    }

    const account = await this.safeHavenClient.getDebitBankAccount(
      BankAccountPurpose.SETTLEMENT,
    );

    if (!account) {
      throw new Error('No settlement account configured for Safe Haven');
    }

    const payload = this.buildPurchasePayload(data, account.accountNumber);

    const response = await this.safeHavenClient.postApi<
      ISafeHavenVASPurchaseRequest,
      SafeHavenApiResponse<ISafeHavenVASBillTransaction>
    >(endpointUrl, payload);

    if (response.statusCode !== 200 || !response.data) {
      this.logger.error(
        `Bill purchase failed [ref=${data.reference}]: ${response.message}`,
      );
      throw new Error(response.message ?? 'Bill purchase failed');
    }

    return {
      reference: response.data.reference ?? data.reference,
      success: true,
      providerStatus: response.data.status,
      rawResponse: response,
    };
  }

  async checkBillStatus(reference: string): Promise<ICheckBillStatusResponse> {
    const getStatus: Record<string, TransactionStatus> = {
      successful: TransactionStatus.COMPLETED,
      failed: TransactionStatus.FAILED,
      pending: TransactionStatus.PENDING,
    };
    const response = await this.safeHavenClient.getApi<
      SafeHavenApiResponse<ISafeHavenVASBillTransaction>
    >(safeHavenRoute.vas.billTransaction(reference));

    let status: TransactionStatus = TransactionStatus.PENDING;
    if (response?.data) {
      status = getStatus[response.data.status] ?? TransactionStatus.PENDING;
    }

    return {
      success: status === TransactionStatus.COMPLETED,
      reference,
      status,
      message: response.message,
      rawResponse: response,
      ...(response.data?.utilityToken && {
        data: {
          pin: {
            number: response.data.utilityToken,
            serial: null,
            instructions: null,
          },
        },
      }),
    };
  }

  async validateCustomer(data: {
    customerId: string;
    billCode: string;
  }): Promise<{ valid: boolean; customerName?: string; customerInfo?: any }> {
    const payload: ISafeHavenVASVerifyCustomerRequest = {
      serviceCategoryId: data.billCode,
      entityNumber: data.customerId,
    };

    const response = await this.safeHavenClient.postApi<
      ISafeHavenVASVerifyCustomerRequest,
      SafeHavenApiResponse<ISafeHavenVASVerifyCustomerResponse>
    >(safeHavenRoute.vas.verifyCustomer, payload);

    const valid = response.statusCode === 200 && !!response.data;
    return {
      valid,
      customerName: response.data?.name,
      customerInfo: response.data ?? null,
    };
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.safeHavenClient.getApi<
        SafeHavenApiResponse<ISafeHavenVASService[]>
      >(safeHavenRoute.vas.services);
      return response.statusCode === 200;
    } catch {
      return false;
    }
  }

  async accountBalance(): Promise<{ balance: number; currency: string }> {
    const account = await this.safeHavenClient.getDebitBankAccount(
      BankAccountPurpose.SETTLEMENT,
    );

    if (!account) {
      throw new Error('No settlement account configured for Safe Haven');
    }

    const response = await this.safeHavenClient.getApi<
      SafeHavenApiResponse<ISafeHavenAccountBalanceResponse>
    >(safeHavenRoute.accounts.single(account.accountNumber));

    return {
      balance: response.data?.availableBalance ?? 0,
      currency: response.data?.currency ?? 'NGN',
    };
  }

  private buildPurchasePayload(
    data: BillPurchaseRequest,
    debitAccountNumber: string,
  ): ISafeHavenVASPurchaseRequest {
    const base = {
      serviceCategoryId: data.providerBillerId,
      amount: parseFloat(data.amount.toString()),
      channel: 'WEB' as const,
      debitAccountNumber,
      externalReference: data.reference,
    };

    switch (data.category) {
      case BillCategoryType.AIRTIME:
        if (!data.phoneNumber) {
          throw new Error('Phone number is required for airtime purchase');
        }
        return {
          ...base,
          phoneNumber: data.phoneNumber,
        };
      case BillCategoryType.MOBILE_DATA:
        if (!data.phoneNumber) {
          throw new Error('Phone number is required for mobile data purchase');
        }
        if (!data.providerBillCode) {
          throw new Error('Bundle code is required for mobile data purchase');
        }
        return {
          ...base,
          phoneNumber: data.phoneNumber,
          bundleCode: data.providerBillCode,
        };
      case BillCategoryType.CABLE_TV:
        if (!data.smartCardNumber) {
          throw new Error(
            'Smart card number is required for cable TV purchase',
          );
        }
        if (!data.providerBillCode) {
          throw new Error('Bundle code is required for cable TV purchase');
        }
        return {
          ...base,
          cardNumber: data.smartCardNumber,
          bundleCode: data.providerBillCode,
        };
      case BillCategoryType.ELECTRICITY:
        if (!data.meterNumber) {
          throw new Error('Meter number is required for electricity purchase');
        }
        return {
          ...base,
          meterNumber: data.meterNumber,
          vendType: data.vendType ?? 'PREPAID',
        };
      default:
        return base;
    }
  }

  private async fetchAllBillData(): Promise<SafeHavenCategoryWithProducts[]> {
    const servicesResponse = await this.fetchAllActiveServices();
    if (!servicesResponse.data || servicesResponse.data.length === 0) {
      this.logger.warn('No active services found in Safe Haven');
      return [];
    }

    // Filter to known service types and fetch their categories in parallel
    const relevantServices = servicesResponse.data.filter(
      (s) => SERVICE_CATEGORY_MAP[s.identifier] !== undefined,
    );

    const categoryResults = await Promise.all(
      relevantServices.map(async (service) => ({
        billCategory: SERVICE_CATEGORY_MAP[service.identifier],
        response: await this.fetchServiceProviders(service._id),
      })),
    );

    // Flatten categories from all services into a single list
    const allCategories: {
      serviceCategory: ISafeHavenVASServiceCategory;
      billCategory: BillCategoryType;
    }[] = [];

    for (const { billCategory, response } of categoryResults) {
      if (response.data && response.data.length > 0) {
        for (const cat of response.data) {
          allCategories.push({ serviceCategory: cat, billCategory });
        }
      }
    }

    if (allCategories.length === 0) {
      return [];
    }

    // Fetch products for every category in parallel
    const withProducts = await Promise.all(
      allCategories.map(async ({ serviceCategory, billCategory }) => ({
        serviceCategory,
        billCategory,
        productsResponse: await this.fetchProviderProducts(serviceCategory._id),
      })),
    );

    return withProducts.map(
      ({ serviceCategory, billCategory, productsResponse }) => {
        const products = productsResponse.data ?? [];
        if (billCategory === BillCategoryType.ELECTRICITY) {
          const newProducts = this.generateElectricityProducts(serviceCategory);
          products.push(...newProducts);
        }
        return {
          serviceCategory,
          billCategory,
          products,
        };
      },
    );
  }

  private transformCategoryToBiller(
    entry: SafeHavenCategoryWithProducts,
  ): ProviderBiller {
    const { serviceCategory, billCategory, products } = entry;
    const name = transformName(serviceCategory.name);
    const hasBills =
      products.length > 0 && billCategory !== BillCategoryType.AIRTIME;
    const variantTag = extractVariantTag(name);
    const billerCode = generateBillCode(name, billCategory, 'NG', variantTag);
    const shortCode = generateBillCode(name, billCategory, 'NG');
    const bills = hasBills
      ? this.transformProducts(products, billCategory, billerCode)
      : [];

    const commission = this.resolveCommission(name, billCategory);
    const amountRange = resolveBillerAmountRange(billCategory);
    const sortOrder = computeBillerSortOrder(billCategory, name);

    return {
      name,
      code: billerCode,
      shortCode,
      logo: serviceCategory.logoUrl,
      syncHash: hashValue(billerCode),
      description: serviceCategory.description,
      category: billCategory,
      isActive: true,
      supportsLookup: LOOKUP_CATEGORIES.has(billCategory),
      supportsBills: hasBills,
      requiresValidation: VALIDATION_CATEGORIES.has(billCategory),
      provider: {
        name: ExternalProvider.SAFE_HAVEN,
        id: serviceCategory._id,
      },
      providerBillerId: serviceCategory._id,
      providerBillerCode: serviceCategory.identifier,
      providerCommission: commission.rate,
      providerCommissionType: 'PERCENTAGE',
      providerCommissionCap: commission.cap,
      currency: 'NGN',
      country: { isoName: 'NG', name: 'Nigeria' },
      ...amountRange,
      sortOrder,
      ...(bills.length > 0 && { bills }),
      metadata: {
        safeHavenCategoryId: serviceCategory._id,
        identifier: serviceCategory.identifier,
        vendor: serviceCategory.vendor,
        service: serviceCategory.service,
        isFixedAmount: serviceCategory.isFixedAmount,
        totalProducts: products.length,
      },
    };
  }

  private validateBillPurchaseRequest(data: BillPurchaseRequest) {
    if (data.amount.lte(0)) {
      throw new Error('Amount must be greater than zero');
    }
    if (!data.phoneNumber) {
      throw new Error('Phone number is required');
    }

    switch (data.category) {
      case BillCategoryType.AIRTIME:
        if (!data.phoneNumber) {
          throw new Error('Phone number is required for airtime purchase');
        }
        break;
      case BillCategoryType.MOBILE_DATA:
        if (!data.phoneNumber) {
          throw new Error('Phone number is required for mobile data purchase');
        }
        if (!data.providerBillCode) {
          throw new Error('Bundle code is required for mobile data purchase');
        }
        break;
      case BillCategoryType.CABLE_TV:
        if (!data.smartCardNumber) {
          throw new Error(
            'Smart card number is required for cable TV purchase',
          );
        }
        if (!data.providerBillCode) {
          throw new Error('Bundle code is required for cable TV purchase');
        }
        break;
      case BillCategoryType.ELECTRICITY:
        if (!data.meterNumber) {
          throw new Error('Meter number is required for electricity purchase');
        }
        break;
      default:
        throw new Error(`Unsupported bill category: ${data.category}`);
    }
  }

  private transformProducts(
    products: ISafeHavenVASProduct[],
    billCategory: BillCategoryType,
    billerCode: string,
  ): ProviderBillerBills[] {
    return products
      .filter((product) => product.amount !== null)
      .map((product) => {
        const name =
          billCategory === BillCategoryType.MOBILE_DATA
            ? `${product.validity}`
            : product.name;
        const planInfo = extractDataPlanInfoFromName(name);
        const extractedInfo = extractCleanPlanInfo(planInfo);
        const amount = product.isAmountFixed
          ? normalizeNaira(product.amount)
          : new Decimal(0);

        const vendType =
          billCategory === BillCategoryType.ELECTRICITY
            ? (product.name.split(' ')[1] as ProviderBillerBills['type'])
            : extractedInfo.dataAllowanceValue
              ? 'DATA'
              : 'BUNDLE';

        const variantTag = extractVariantTag(product.name);
        const variationCode = generateBillVariationCode({
          billerCode,
          amount,
          ...extractedInfo,
          variantTag,
        });
        const syncHash = generateBillSyncHash({
          ...extractedInfo,
          amount,
          variationCode,
        });

        return {
          providerVariationId: hashValue(
            `${variationCode}-${product.bundleCode}-${amount}`,
          ),
          providerVariationCode: product.bundleCode,
          variationCode,
          name: normalizePlanName(name),
          amount,
          isAmountFixed: product.isAmountFixed,
          syncHash,
          currency: 'NGN',
          type: vendType,
          ...extractedInfo,
          metadata: {
            duration: product.duration,
            isAmountFixed: product.isAmountFixed,
          },
        };
      });
  }

  private resolveCommission(
    name: string,
    category: BillCategoryType,
  ): CommissionConfig {
    const key = name.toUpperCase().split(' ')[0];
    return (
      SAFE_HAVEN_BILLER_COMMISSIONS[key] ??
      DEFAULT_COMMISSIONS[category] ?? { rate: 1.0 }
    );
  }

  /**
   * Generate electricity products to have a unified data
   * in the database for provider bills.
   * @param entry
   * @returns
   */
  private generateElectricityProducts(
    serviceCategory: ISafeHavenVASServiceCategory,
  ): ISafeHavenVASProduct[] {
    return Array.from(['PREPAID', 'POSTPAID']).map(
      (p) =>
        ({
          name: serviceCategory.name + ' ' + p,
          amount: 0,
          bundleCode: serviceCategory._id,
          isAmountFixed: false,
        }) as ISafeHavenVASProduct,
    );
  }

  /**
   * Fetches all active services from Safe Haven.
   * e.g., AIRTIME, DATA, CABLETV, UTILITY, etc.
   * @returns A promise that resolves to the API response containing the active services.
   */
  private async fetchAllActiveServices(): Promise<
    SafeHavenApiResponse<ISafeHavenVASService[]>
  > {
    return await this.safeHavenClient.getApi<
      SafeHavenApiResponse<ISafeHavenVASService[]>
    >(safeHavenRoute.vas.services);
  }

  /**
   * Fetches the service providers for a given service ID.
   * e.g., for AIRTIME, DATA, CABLETV, or UTILITY services.
   * @param serviceId The ID of the service.
   * @returns A promise that resolves to the API response containing the service categories.
   */
  private async fetchServiceProviders(
    serviceId: string,
  ): Promise<SafeHavenApiResponse<ISafeHavenVASServiceCategory[]>> {
    return await this.safeHavenClient.getApi<
      SafeHavenApiResponse<ISafeHavenVASServiceCategory[]>
    >(safeHavenRoute.vas.serviceCategories(serviceId));
  }

  /**
   * Fetches the products for a given service category ID.
   * e.g., for MTN AIRTIME, GLO DATA, DSTV CABLETV, etc.
   * @param categoryId The ID of the service category.
   * @returns A promise that resolves to the API response containing the products.
   */
  private async fetchProviderProducts(
    categoryId: string,
  ): Promise<SafeHavenApiResponse<ISafeHavenVASProduct[]>> {
    return await this.safeHavenClient.getApi<
      SafeHavenApiResponse<ISafeHavenVASProduct[]>
    >(safeHavenRoute.vas.categoryProducts(categoryId));
  }
}
