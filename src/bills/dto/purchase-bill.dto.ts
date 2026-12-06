import { BillIdentifierType, Channel } from '@/generated/prisma/enums';
import { VendType } from '@/providers/common';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class PurchaseBillDto {
  @IsOptional()
  @IsString()
  code?: string;

  @IsNotEmpty()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  amount!: number;

  @IsOptional()
  @IsString()
  identifier?: string;

  @IsOptional()
  @IsString()
  @IsEnum(BillIdentifierType)
  identifierType?: BillIdentifierType;

  @IsOptional()
  @IsEnum(Channel)
  channel?: Channel = Channel.API;

  @IsOptional()
  @IsEnum(VendType)
  vendType?: VendType = VendType.PREPAID;

  @IsOptional()
  @IsString()
  reference?: string;
}
