import { Prisma, TransactionType } from '@/generated/prisma/client';

export class CreateEntryDto {
  creditAccountId: string;
  debitAccountId: string;
  amount: Prisma.Decimal;
  currencyCode: string;
  description?: string;
  metadata?: Record<string, any>;
}

export interface TransactionContext {
  transactionType: TransactionType;
  idempotencyKey: string;
  currencyCode: string;
  metadata?: Record<string, any>;
  walletCommandId?: string;
}
