import { EnvModule } from '@/config/env.module';
import { EnvService } from '@/config/env.service';

export const KUDA = 'KUDA';
export type Kuda = {
  config: {
    id: string;
    apiUrl: string;
    authEmail: string;
    apiKey: string;
  };
};

export const KudaProvider = {
  imports: [EnvModule],
  provide: KUDA,
  useFactory: async (env: EnvService) => {
    const config = await env.kuda();
    return { config };
  },
  inject: [EnvService],
};
