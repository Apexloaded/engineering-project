import { EnvModule } from '@/config/env.module';
import { EnvService } from '@/config/env.service';
import { Environment } from '@/generated/prisma/enums';

export const SAFE_HAVEN = 'SAFE_HAVEN';
export type SafeHavenConfig = {
  config: {
    id: string;
    apiUrl: string;
    privateKey: string;
    oauthId: string;
    environment: Environment;
    providerId: string;
    identityId: string;
    webhookUrl: string;
  };
};

export const SafeHavenProvider = {
  imports: [EnvModule],
  provide: SAFE_HAVEN,
  useFactory: async (env: EnvService): Promise<SafeHavenConfig> => {
    const config = await env.safeHaven();
    return { config };
  },
  inject: [EnvService],
};
