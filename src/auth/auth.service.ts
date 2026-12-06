import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '@/shared/database/prisma';
import { SignUpDto } from './dto/signup.dto';
import { AuthResponseDto, UserProfileDto } from './dto/auth-response.dto';
import {
  msToSeconds,
  normalizePhoneNumber,
  resolvePhoneCandidates,
} from '@/shared/common/utils';
import { Role } from '@/generated/prisma/enums';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { LoginDto } from './dto/login.dto';
import { User } from '@/generated/prisma/browser';
import { JwtService } from '@nestjs/jwt';
import { EnvService } from '@/config/env.service';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private envService: EnvService,
  ) {}

  /**
   * SIGNUP - Register new user with comprehensive validation
   */
  async signup(signupDto: SignUpDto): Promise<AuthResponseDto> {
    const { email, phone, password, firstName, lastName, countryCode } =
      signupDto;

    // Validate email uniqueness
    const normalizedEmail = email.toLowerCase();
    const existingEmail = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingEmail) {
      throw new ConflictException('Email already registered');
    }

    // Validate phone uniqueness with E.164 format
    const normalizedPhone = normalizePhoneNumber(phone, countryCode);
    const existingPhone = await this.prisma.user.findUnique({
      where: { phoneNumber: normalizedPhone },
    });

    if (existingPhone) {
      throw new ConflictException('Phone number already registered');
    }

    // Hash password
    const hashedPassword = await this.hashPassword(password);

    try {
      // Create new user with device info
      await this.prisma.user.create({
        data: {
          email: normalizedEmail,
          phoneNumber: normalizedPhone,
          password: hashedPassword,
          firstName,
          lastName: lastName || null,
          countryCode: countryCode,
          role: Role.USER,
          status: 'ACTIVE',
          isEmailVerified: false,
          isPhoneVerified: false,
        },
      });

      return {
        message: 'Signup successful, please login to continue',
      };
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new ConflictException('User already exists');
      }
      throw error;
    }
  }

  /**
   * LOGIN - Authenticate user with security checks
   */
  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const { emailOrPhone, password } = loginDto;

    // Find user by email
    const phoneCandidates = resolvePhoneCandidates(emailOrPhone);
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: emailOrPhone.toLowerCase() },
          { phoneNumber: { in: phoneCandidates } },
        ],
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    // Check account status
    if (user.status === 'SUSPENDED') {
      throw new ForbiddenException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account has been suspended',
      });
    }

    if (user.status === 'CLOSED') {
      throw new ForbiddenException('Your account has been closed');
    }

    // Verify password
    const isPasswordValid = await this.comparePassword(
      password,
      user.password!,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    // Generate tokens with device info
    const { accessToken, refreshToken } =
      await this.generateTokens(user);

    const userProfile = this.formatUserResponse(user);
    return {
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: userProfile,
      tokenType: 'Bearer',
      expiresIn: msToSeconds(this.envService.jwt.access.expiry),
    };
  }

  async validateToken(token: string) {
    return this.jwtService.verifyAsync(token, {secret: this.envService.jwt.access.secret})
  }

  /**
   * VALIDATE USER - Internal method to validate user exists and is active
   */
  async validateUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('User not found or inactive');
    }

    return user;
  }

  /**
   * Hash password using bcrypt
   */
  private async hashPassword(password: string): Promise<string> {
    const digest = this.hashTokenInput(password);
    return bcrypt.hash(digest, 12);
  }

  /**
   * SHA-256 hash for jwt token
   */
  private hashTokenInput(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  /**
   * Compare password with hash
   */
  private async comparePassword(
    password: string,
    hash: string,
  ): Promise<boolean> {
    if (!hash) return false;
    const digest = this.hashTokenInput(password);
    return bcrypt.compare(digest, hash);
  }

  /**
   * Format user response with excluded fields
   */
  private formatUserResponse(user: User): UserProfileDto {
    return plainToInstance(UserProfileDto, user, {
      excludeExtraneousValues: true,
    });
  }

  /**
   * Generate JWT tokens (access + refresh) with device info in payload
   */
  private async generateTokens(
    data: Pick<
      User,
      | 'id'
      | 'email'
      | 'role'
      | 'phoneNumber'
      | 'status'
      | 'isEmailVerified'
      | 'isPhoneVerified'
    >,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const {
      id: userId,
      email,
      role,
      phoneNumber,
      status,
      isEmailVerified,
      isPhoneVerified,
    } = data;
    const payload = {
      sub: userId,
      email,
      phone: phoneNumber,
      role,
      status,
      emailVerified: isEmailVerified,
      phoneVerified: isPhoneVerified,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.envService.jwt.access.secret,
      expiresIn: this.envService.jwt.access.expiry,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.envService.jwt.refresh.secret,
      expiresIn: this.envService.jwt.refresh.expiry,
    });

    return { accessToken, refreshToken };
  }
}
