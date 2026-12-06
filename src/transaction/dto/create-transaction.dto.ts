import {
  Channel,
  TransactionCategory,
  TransactionStatus,
  TransactionType,
} from '@/generated/prisma/enums';
import { Decimal } from '@prisma/client/runtime/client';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateTransactionDto {
  @IsNotEmpty()
  @IsString()
  userId: string;

  @IsNotEmpty()
  @IsEnum(TransactionType)
  type: TransactionType; // TransactionType enum value

  @IsNotEmpty()
  @IsEnum(TransactionCategory)
  category: TransactionCategory;

  @IsNotEmpty()
  @IsNumber()
  amount: Decimal;
    
  @IsOptional()
  @IsNumber()
  fee?: number;

  @IsNotEmpty()
  @IsString()
  currencyCode: string;

  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatus = TransactionStatus.PENDING;

  @IsNotEmpty()
  @IsEnum(Channel)
  channel: Channel;

  // Optional provider/payment config
  @IsOptional()
  @IsString()
  bankConfigId?: string;

  @IsOptional()
  @IsString()
  channelReference?: string;

  @IsOptional()
  @IsString()
  providerReference?: string;

  @IsOptional()
  @IsString()
  providerResponse?: Record<string, any>;

  @IsOptional()
  @IsString()
  providerStatus?: string;

  // Optional customer details
  @IsOptional()
  @IsString()
  customerEmail?: string;

  @IsOptional()
  @IsString()
  customerPhone?: string;

  @IsOptional()
  @IsString()
  customerName?: string;

  // Optional metadata
  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  metadata?: Record<string, any>;

  // Idempotency
  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}
