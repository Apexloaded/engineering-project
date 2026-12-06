import { UserWalletType, WalletCategory, WalletStatus } from '@/generated/prisma/enums';
import { Expose } from 'class-transformer';

export class GetWalletResponseDto {
  @Expose()
  id: string;

  @Expose()
  userId: string;

  @Expose()
  accountId: string;

  @Expose()
  currencyCode: string;

  @Expose()
  type: UserWalletType;

  @Expose()
  category: WalletCategory;

  @Expose()
  status: WalletStatus;

  @Expose()
  cachedBalance: string;

  @Expose()
  lastSyncedAt: string;

  @Expose()
  frozenAt: string | null;

  @Expose()
  frozenReason: string | null;

  @Expose()
  dailyDebitLimit: string;

  @Expose()
  dailyCreditLimit: string;

  @Expose()
  createdAt: string;

  @Expose()
  updatedAt: string;
}
