import { PaginatedResult } from '@/shared/interfaces';
import { PaginationOptions, ProviderBiller } from './provider-biller.interface';
import { BillPurchaseRequest } from './request.interface';
import {
  IBillPurchaseResponse,
  ICheckBillStatusResponse,
} from './response.interface';
import { BillCategoryType, TransactionStatus } from '@/generated/prisma/enums';

export abstract class BillAdapter {
  public provider: string | null = null;

  /**
   * Fetch all available bills from provider
   * Used for browsing what the provider offers
   */
  abstract fetchAvailableBills(
    options?: PaginationOptions,
  ): Promise<PaginatedResult<ProviderBiller>>;

  /**
   * Fetch details of a specific bill by code
   * Used when creating/syncing a specific bill type
   */
  abstract fetchBillDetails(billCode: string): Promise<ProviderBiller | null>;

  /**
   * Purchase a bill
   * @param data
   */
  abstract purchaseBill(
    data: BillPurchaseRequest,
  ): Promise<IBillPurchaseResponse>;

  /**
   * Check the status of a bill purchase
   * @param reference
   */
  abstract checkBillStatus(
    reference: string,
  ): Promise<ICheckBillStatusResponse>;

  /**
   * Validate customer (for bills that require it)
   */
  abstract validateCustomer(data: {
    customerId: string;
    billCode: string;
  }): Promise<{
    valid: boolean;
    customerName?: string;
    customerInfo?: any;
  }>;

  /**
   * Health check
   */
  abstract healthCheck(): Promise<boolean>;

  /**
   * Health check
   */
  abstract accountBalance(): Promise<{
    balance: number;
    currency: string;
  }>;

  validateBillPurchaseRequest(data: BillPurchaseRequest) {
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
}
