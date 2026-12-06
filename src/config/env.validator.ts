import { plainToInstance } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
  validateSync,
} from 'class-validator';
import { ENV_KEYS } from './env.keys';

enum NodeEnv {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

class EnvironmentVariables {
  @IsString()
  @IsNotEmpty()
  [ENV_KEYS.HOSTNAME]: string;

  @IsEnum(NodeEnv)
  [ENV_KEYS.NODE_ENV]: NodeEnv;

  @IsInt()
  @Min(1)
  [ENV_KEYS.PORT]: number;

  @IsString()
  @IsNotEmpty()
  [ENV_KEYS.DATABASE_URL]: string;

  @IsString()
  @IsNotEmpty()
  [ENV_KEYS.ENCRYPTION_KEY1]: string;

  @IsString()
  @IsNotEmpty()
  [ENV_KEYS.REDIS_HOST]: string;

  // Security
  @IsString()
  @IsNotEmpty()
  [ENV_KEYS.ALLOWED_ORIGINS]: string;

  // Jwt Secret
  @IsString()
  @IsNotEmpty()
  [ENV_KEYS.JWT_SECRET]: string;

  @IsString()
  @IsNotEmpty()
  [ENV_KEYS.JWT_EXPIRE_AT]: string;

  @IsString()
  @IsNotEmpty()
  [ENV_KEYS.JWT_REFRESH_SECRET]: string;

  @IsString()
  @IsNotEmpty()
  [ENV_KEYS.JWT_REFRESH_EXPIRE_AT]: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(
    EnvironmentVariables,
    {
      ...config,
      PORT: Number(config.PORT),
    },
    { enableImplicitConversion: false },
  );

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    console.error(
      '❌ ENV VALIDATION ERROR',
      errors.map((e) => ({
        property: e.property,
        constraints: e.constraints,
      })),
    );
    throw new Error('Invalid environment variables');
  }

  return validatedConfig;
}
