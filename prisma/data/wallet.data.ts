import {
  SystemWalletType,
  ExternalProvider,
  WalletAccountType,
} from '../../src/generated/prisma/enums';
import { SystemWalletCreateInput } from '../../src/generated/prisma/models';

export const internalWallets: SystemWalletCreateInput[] = [
  {
    type: SystemWalletType.COLLECTION,
    currency: {
      connect: {
        code: 'NGN',
      },
    },
    provider: ExternalProvider.SAFE_HAVEN,
    account: {
      create: {
        type: WalletAccountType.SYSTEM_WALLET,
        currency: {
          connect: {
            code: 'NGN',
          },
        },
      },
    },
  },
  {
    type: SystemWalletType.PROVIDER_FEE_EXPENSE,
    currency: {
      connect: {
        code: 'NGN',
      },
    },
    account: {
      create: {
        type: WalletAccountType.SYSTEM_WALLET,
        currency: {
          connect: {
            code: 'NGN',
          },
        },
      },
    },
  },
  {
    type: SystemWalletType.PLATFORM_RESERVE,
    currency: {
      connect: {
        code: 'NGN',
      },
    },
    account: {
      create: {
        type: WalletAccountType.SYSTEM_WALLET,
        currency: {
          connect: {
            code: 'NGN',
          },
        },
      },
    },
  },
  {
    type: SystemWalletType.PLATFORM_REVENUE,
    currency: {
      connect: {
        code: 'NGN',
      },
    },
    account: {
      create: {
        type: WalletAccountType.SYSTEM_WALLET,
        currency: {
          connect: { code: 'NGN' },
        },
      },
    },
  },
  {
    type: SystemWalletType.ESCROW,
    currency: {
      connect: {
        code: 'NGN',
      },
    },
    account: {
      create: {
        type: WalletAccountType.SYSTEM_WALLET,
        currency: {
          connect: { code: 'NGN' },
        },
      },
    },
  },
  {
    type: SystemWalletType.SETTLEMENT,
    currency: {
      connect: {
        code: 'NGN',
      },
    },
    account: {
      create: {
        type: WalletAccountType.SYSTEM_WALLET,
        currency: {
          connect: { code: 'NGN' },
        },
      },
    },
  },
  {
    type: SystemWalletType.BILLER,
    currency: {
      connect: {
        code: 'NGN',
      },
    },
    account: {
      create: {
        type: WalletAccountType.SYSTEM_WALLET,
        currency: {
          connect: { code: 'NGN' },
        },
      },
    },
  },
  {
    type: SystemWalletType.SUSPENSE,
    currency: {
      connect: {
        code: 'NGN',
      },
    },
    account: {
      create: {
        type: WalletAccountType.SYSTEM_WALLET,
        currency: {
          connect: { code: 'NGN' },
        },
      },
    },
  },
];
