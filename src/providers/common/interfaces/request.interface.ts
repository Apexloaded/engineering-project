import { BillCategoryType } from '@/generated/prisma/client';
import Decimal from 'decimal.js';

export enum VendType {
  PREPAID = 'PREPAID',
  POSTPAID = 'POSTPAID',
}

export interface BillPurchaseRequest {
  category: BillCategoryType;
  providerBillerId: string;
  amount: Decimal;
  phoneNumber?: string | null;
  providerBillCode?: string | null;
  customerName?: string;
  meterNumber?: string | null;
  smartCardNumber?: string | null;
  vendType?: VendType;
  reference: string;
}
