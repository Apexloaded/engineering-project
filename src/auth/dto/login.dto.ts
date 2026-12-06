import { IsEmailOrPhone } from '@/shared/common/decorators';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';

export class LoginDto {
  @IsNotEmpty({ message: 'Email is required' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.includes('@') ? value.toLowerCase() : value.trim();
    }
    return value;
  })
  @IsEmailOrPhone({ message: 'Please provide a valid email address or phone number' })
  emailOrPhone: string;

  @IsNotEmpty({ message: 'Password is required' })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(128, { message: 'Password must not exceed 128 characters' })
  password: string;
}
