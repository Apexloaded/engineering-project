import {
  BillCategoryType,
  ExternalProvider,
  Environment,
} from '../../src/generated/prisma/enums';
import {
  BillCategoryCreateInput,
  BillPaymentProviderCreateInput,
} from '../../src/generated/prisma/models';
import { encrypt } from '../../src/shared/common/utils';

const key = process.env.ENCRYPTION_KEY1!;
export const billPaymentProviders = async (): Promise<
  BillPaymentProviderCreateInput[]
> => [
  {
    id: '60ad191c-abe4-4a31-bbb6-66d148083f87',
    name: 'Safe Haven',
    slug: 'safe-haven',
    supportedCategories: ['AIRTIME', 'MOBILE_DATA', 'ELECTRICITY', 'CABLE_TV'],
    isActive: true,
    provider: ExternalProvider.SAFE_HAVEN,
    configs: {
      create: [
        {
          id: '3a4a645f-17c2-4d57-8252-ab6fb35e493e',
          apiBaseUrl: await encrypt(process.env.SAFE_HAVEN_API_URL_TEST!, key),
          apiKey: await encrypt(process.env.SAFE_HAVEN_OAUTHID_TEST!, key),
          apiSecret: await encrypt(
            process.env.SAFE_HAVEN_PRIVATE_KEY_TEST!,
            key,
          ),
          environment: Environment.SANDBOX,
        },
      ],
    },
  },
];

export const billCategories: BillCategoryCreateInput[] = [
  {
    name: 'Airtime',
    slug: 'airtime',
    type: BillCategoryType.AIRTIME,
    description: 'Mobile airtime top-ups for all supported networks.',
    icon: 'phone',
    isInternational: false,
    sortOrder: 1,
    isActive: true,
  },
  {
    name: 'Mobile Data',
    slug: 'mobile-data',
    type: BillCategoryType.MOBILE_DATA,
    description: 'Internet data bundles for mobile networks.',
    icon: 'wifi',
    isInternational: false,
    sortOrder: 2,
    isActive: true,
  },
  {
    name: 'Cable TV',
    slug: 'cable-tv',
    type: BillCategoryType.CABLE_TV,
    description: 'Subscription payments for cable and satellite TV services.',
    icon: 'tv',
    isInternational: false,
    sortOrder: 3,
    isActive: true,
  },
  {
    name: 'Electricity',
    slug: 'electricity',
    type: BillCategoryType.ELECTRICITY,
    description: 'Prepaid and postpaid electricity bill payments.',
    icon: 'bolt',
    isInternational: false,
    sortOrder: 4,
    isActive: true,
  },
  {
    name: 'Betting',
    slug: 'betting',
    type: BillCategoryType.BETTING,
    description: 'Wallet funding and bill payments for betting platforms.',
    icon: 'ticket',
    isInternational: false,
    sortOrder: 5,
    isActive: true,
  },
  {
    name: 'Gift Cards',
    slug: 'gift-cards',
    type: BillCategoryType.GIFT_CARD,
    description:
      'Purchase digital gift cards for local and international brands.',
    icon: 'gift',
    isInternational: true,
    sortOrder: 6,
    isActive: true,
  },
  {
    name: 'eSIM',
    slug: 'esim',
    type: BillCategoryType.ESIM,
    description: 'Global and regional eSIM data plans for travelers.',
    icon: 'sim',
    isInternational: true,
    sortOrder: 7,
    isActive: true,
  },
  {
    name: 'Solar',
    slug: 'solar',
    type: BillCategoryType.SOLAR,
    description: 'Solar energy and inverter bill payments and top-ups.',
    icon: 'sun',
    isInternational: false,
    sortOrder: 8,
    isActive: true,
  },
];
