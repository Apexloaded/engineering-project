import {
  IsEnum,
  IsISO4217CurrencyCode,
  IsOptional,
  IsString,
} from 'class-validator';
import { UserWalletType } from '@/generated/prisma/client';

export class CreateWalletDto {
  @IsString()
  userId: string;

  @IsString()
  @IsISO4217CurrencyCode()
  currencyCode: string;

  @IsOptional()
  @IsEnum(UserWalletType)
  type: UserWalletType;
}
