import { Expose } from 'class-transformer';

export class UserProfileDto {
  @Expose()
  id: string;

  @Expose()
  email: string;

  @Expose()
  phoneNumber: string;

  @Expose()
  firstName: string;

  @Expose()
  lastName?: string;

  @Expose()
  profileImage?: string;

  @Expose()
  role: string;

  @Expose()
  isEmailVerified: boolean;

  @Expose()
  isPhoneVerified: boolean;

  @Expose()
  status: string;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;

  @Expose()
  countryCode?: string;
}

export class AuthResponseDto {
  message: string;
  accessToken?: string;
  refreshToken?: string;
  user?: UserProfileDto;
  tokenType?: string; // 'Bearer'
  expiresIn?: number; // seconds
  // step?: STEP;
}

export class TokenResponseDto {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  expiresIn: number;
}
