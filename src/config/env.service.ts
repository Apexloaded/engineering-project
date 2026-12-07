import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ENV_KEYS, EnvKey } from './env.keys';
import { PrismaService } from '@/shared/database/prisma/prisma.service';
import { decrypt } from '@/shared/common/utils';
import ms from 'ms';
import { SafeHavenConfig } from '@/providers/safe-haven/safe-haven.provider';
import { BankApiProvider, Environment } from '@/generated/prisma/enums';

@Injectable()
export class EnvService {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * The ONLY low-level env accessor in the app
   */
  private getOrThrow<T = string>(key: EnvKey): T {
    return this.config.getOrThrow<T>(key);
  }

  // ---- Explicit getters (recommended usage) ----
  get nodeEnv(): 'production' | 'development' {
    return this.getOrThrow<'production' | 'development'>(ENV_KEYS.ENVIRONMENT);
  }

  get envMap(): Record<string, Environment> {
    return {
      production: 'PRODUCTION',
      development: 'SANDBOX',
    } as const;
  }

  get hostname(): string {
    return this.getOrThrow(ENV_KEYS.HOSTNAME);
  }

  get jwt() {
    return {
      access: {
        secret: this.getOrThrow<string>(ENV_KEYS.JWT_SECRET),
        expiry: this.getOrThrow<ms.StringValue>(ENV_KEYS.JWT_EXPIRE_AT),
      },
      refresh: {
        secret: this.getOrThrow<string>(ENV_KEYS.JWT_REFRESH_SECRET),
        expiry: this.getOrThrow<ms.StringValue>(ENV_KEYS.JWT_REFRESH_EXPIRE_AT),
      },
    };
  }

  get port(): number {
    return this.getOrThrow<number>(ENV_KEYS.PORT);
  }

  get redis(): string {
    return this.getOrThrow<string>(ENV_KEYS.REDIS_HOST);
  }

  get databaseUrl(): string {
    return this.getOrThrow<string>(ENV_KEYS.DATABASE_URL);
  }

  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  get isCrashSafeOn(): boolean {
    const simulateOn = this.getOrThrow<string>(
      ENV_KEYS.SIMULATE_PROVIDER_SUCCESS_CRASH,
    );
    return simulateOn === 'true' && !this.isProduction;
  }

  get encryptionKey() {
    return {
      key1: this.getOrThrow<string>(ENV_KEYS.ENCRYPTION_KEY1),
    };
  }

  async kuda() {
    const provider = await this.prisma.billPaymentProvider.findUnique({
      where: { slug: 'kuda-bank' },
      select: {
        configs: true,
      },
    });

    if (!provider?.configs?.length) {
      throw new NotFoundException(`Kuda config not found!`);
    }

    const envMap = this.envMap;
    const targetEnv = envMap[this.nodeEnv as keyof typeof envMap];
    const config = provider.configs.find((c) => c.environment === targetEnv);
    if (!config?.apiBaseUrl || !config.apiKey || !config.apiSecret) {
      throw new NotFoundException(`Kuda config not found for ${this.nodeEnv}`);
    }

    const key = this.encryptionKey.key1;
    const [apiUrl, authEmail, apiKey] = await Promise.all([
      decrypt(config.apiBaseUrl, key),
      decrypt(config.apiKey, key),
      decrypt(config.apiSecret, key),
    ]);

    return {
      id: config.id,
      apiUrl,
      authEmail,
      apiKey,
    };
  }

  async safeHaven(): Promise<SafeHavenConfig['config']> {
    const provider = await this.prisma.bankProvider.findFirst({
      where: { provider: BankApiProvider.SAFE_HAVEN, isActive: true },
      select: {
        configs: true,
      },
    });

    if (!provider?.configs?.length) {
      throw new NotFoundException(`Safe Haven config not found!`);
    }

    const envMap = this.envMap;
    const targetEnv = envMap[this.nodeEnv as keyof typeof envMap];
    const config = provider.configs.find((c) => c.environment === targetEnv);

    if (!config?.baseUrl || !config.secretKey || !config.merchantId) {
      throw new NotFoundException(
        `Safe Haven config not found for ${this.nodeEnv}`,
      );
    }

    const webhookUrlPath = '/safe-haven/webhook/listener';
    const key = this.encryptionKey.key1;
    const [apiUrl, privateKey, oauthId] = await Promise.all([
      decrypt(config.baseUrl, key),
      decrypt(config.secretKey, key),
      decrypt(config.merchantId, key),
    ]);

    const IdentityId = {
      [Environment.SANDBOX]: '6ad9f0c84e49079b9bc87524',
      [Environment.PRODUCTION]: '6ad9f0c84e49079b9bc87524',
    };

    return {
      id: config.id,
      apiUrl,
      privateKey,
      oauthId,
      environment: targetEnv,
      providerId: config.providerId,
      identityId: IdentityId[targetEnv],
      webhookUrl: config.webhookUrl ?? this.hostname + webhookUrlPath,
    };
  }

  get allowedOrigins(): string[] {
    const origins = this.getOrThrow<string>(ENV_KEYS.ALLOWED_ORIGINS);
    return origins.split(',');
  }
}
