import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  MaxLength,
  Matches,
  IsOptional,
} from 'class-validator';
import { IsPhoneNumber } from '@/shared/common/decorators';
import { type CountryCode } from 'libphonenumber-js';

export class SignUpDto {
  @IsNotEmpty({ message: 'Phone number is required' })
  @IsPhoneNumber('countryCode', {
    message: 'Please provide a valid phone number for the selected country',
  })
  phone: string;

  @IsNotEmpty({ message: 'Email is required' })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @Transform(({ value }) => value.toLowerCase())
  email: string;

  @IsNotEmpty({ message: 'First name is required' })
  @IsString()
  @MinLength(2, { message: 'First name must be at least 2 characters' })
  @MaxLength(50, { message: 'First name must not exceed 50 characters' })
  firstName: string;

  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Last name must not exceed 50 characters' })
  lastName?: string;

  @IsNotEmpty({ message: 'Password is required' })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(128, { message: 'Password must not exceed 128 characters' })
  @Matches(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/, {
    message:
      'Password must contain uppercase, lowercase, number and special character',
  })
  password: string;

  // Country code should be in ISO 3166-1 alpha-2 format (e.g., 'US', 'GB', 'IN')
  @IsNotEmpty({ message: 'Country code is required' })
  @IsString()
  @MinLength(2, { message: 'Country code must be 2 characters' })
  @MaxLength(2, { message: 'Country code must be 2 characters' })
  countryCode: CountryCode;

  // Add these optional fields so ValidationPipe accepts them
  @IsOptional()
  agreement?: boolean;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  defaultCurrency?: string;

  @IsOptional()
  @IsString()
  isoCode?: string;
}
