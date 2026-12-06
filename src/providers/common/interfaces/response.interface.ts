import { TransactionStatus } from '@/generated/prisma/enums';

export interface IBillPurchaseResponse {
  providerStatus: string;
  success: boolean;
  reference: string;
  rawResponse: Record<string, any>;
}

export interface ICheckBillStatusResponse {
  success: boolean;
  reference: string;
  status: TransactionStatus;
  message?: string;
  data?: {
    pin?: {
      number: string;
      serial: string | null;
      instructions: string | null;
    };
  };
  rawResponse: Record<string, any>;
}
