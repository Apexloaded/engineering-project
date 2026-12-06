import {
  BankApiProvider,
  Environment,
} from '../../src/generated/prisma/enums';
import { BankProviderCreateInput } from '../../src/generated/prisma/internal/prismaNamespaceBrowser';
import { encrypt } from '../../src/shared/common/utils';

const key = process.env.ENCRYPTION_KEY1!;
export const bankProviders = async (): Promise<BankProviderCreateInput[]> => [
  {
    name: 'Safe Haven MFB',
    slug: 'safe-haven-mfb',
    isActive: true,
    provider: BankApiProvider.SAFE_HAVEN,
    configs: {
      create: [
        {
          baseUrl: await encrypt(process.env.SAFE_HAVEN_API_URL_TEST!, key),
          secretKey: await encrypt(
            process.env.SAFE_HAVEN_PRIVATE_KEY_TEST!,
            key,
          ),
          merchantId: await encrypt(process.env.SAFE_HAVEN_OAUTHID_TEST!, key),
          environment: Environment.SANDBOX,
          webhookUrl: process.env.SAFE_HAVEN_WEBHOOK_URL_TEST,
        },
      ],
    },
    accounts: {
      create: [
        {
          accountNumber: '0109877884',
          currencyCode: 'NGN',
          purpose: 'SETTLEMENT',
          environment: Environment.SANDBOX,
          isDefault: true,
        },
      ],
    },
  },
];
