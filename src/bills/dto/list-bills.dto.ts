import { BillCategoryType, BillStatus } from '@/generated/prisma/enums';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import Decimal from 'decimal.js';

export class ListBillersDto {
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  category?: string[];

  @IsOptional()
  @IsBoolean()
  includeBill?: boolean = true;

  @IsOptional()
  @IsString()
  countryCode?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsNumber({}, { message: 'Page must be a number' })
  @Min(1, { message: 'Page must be at least 1' })
  @IsOptional()
  page?: number = 1;

  @IsNumber({}, { message: 'Page size must be a number' })
  @Min(1, { message: 'Page size must be at least 1' })
  @Max(100, { message: 'Page size cannot exceed 100' })
  @IsOptional()
  pageSize?: number = 10;

  @IsString()
  @IsIn(['createdAt', 'updatedAt', 'name', 'sortOrder'], {
    message: 'Invalid sortBy value. Must be one of: createdAt, updatedAt, name',
  })
  @IsOptional()
  sortBy?: string = 'name';

  @IsString()
  @IsIn(['asc', 'desc'], {
    message: 'Invalid sortOrder value. Must be one of: asc, desc',
  })
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'asc';
}

export class ListBillsDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 50;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0;
}

export class BillResponseDto {
  name: string;
  code: string;
  amount: Decimal;
  dataAllowance?: string;
  validity?: number;
  validityUnit?: string;
  currencyCode: string;
}

export class ListUserBillsDto {
  @IsOptional()
  @IsEnum(BillStatus)
  status?: BillStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0;
}

export class ListPaymentHistoryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0;
}
