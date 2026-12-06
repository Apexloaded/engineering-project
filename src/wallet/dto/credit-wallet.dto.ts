import { IsNotEmpty, IsNumber, IsString, IsUUID } from 'class-validator';

export class CreditWalletDto {
  @IsUUID()
  @IsNotEmpty()
  walletId: string;

  @IsNumber()
  @IsNotEmpty()
  amount: number;

  @IsString()
  @IsNotEmpty()
  currencyCode: string;

  @IsString()
  @IsNotEmpty()
  source: string;

  @IsString()
  @IsNotEmpty()
  idempotencyKey: string;
}
