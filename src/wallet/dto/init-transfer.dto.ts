import { Prisma } from '@/generated/prisma/client';

export class TransferDto {
  fromWalletId: string;
  toWalletId: string;
  amount: Prisma.Decimal;
  currencyCode: string;
  memo?: string;
  idempotencyKey: string;
}

export type TransferFeePayer = 'SENDER' | 'RECEIVER' | 'NONE';
