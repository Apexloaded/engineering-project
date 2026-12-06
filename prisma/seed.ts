import {
  PrismaClient,
  UserWalletType,
  WalletAccountType,
} from '../src/generated/prisma/client';
import countries from 'world-countries';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  billCategories,
  billPaymentProviders,
  countryData,
  bankProviders,
  emailTemplates,
  internalWallets,
  users,
} from './data';
import { UserWalletCreateInput } from '@/generated/prisma/models';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function reset() {
  console.log('\n🧹 Resetting database...');
  await prisma.authSession.deleteMany();
  await prisma.providerBill.deleteMany();
  await prisma.bill.deleteMany();
  await prisma.providerBiller.deleteMany();
  await prisma.biller.deleteMany();
  await prisma.user.deleteMany();
  await prisma.country.deleteMany();
  await prisma.currency.deleteMany();
  await prisma.billPaymentProviderConfig.deleteMany();
  await prisma.billPaymentProvider.deleteMany();
  await prisma.billCategory.deleteMany();
  await prisma.emailTemplateVersion.deleteMany();
  await prisma.emailTemplate.deleteMany();
  await prisma.bankAccount.deleteMany();
  await prisma.bankProviderConfig.deleteMany();
  await prisma.bankProvider.deleteMany();
  await prisma.userWallet.deleteMany();
  await prisma.systemWallet.deleteMany();
  console.log('✅ Database reset complete\n');
}

async function main() {
  await reset();

  /**
   * 1️⃣ Extract unique currencies
   */
  const currencyMap = new Map<
    string,
    { code: string; name: string; symbol?: string; decimals: number }
  >();

  countries.forEach((c) => {
    if (!c.currencies) return;

    Object.entries(c.currencies).forEach(([code, currency]) => {
      if (!currencyMap.has(code)) {
        currencyMap.set(code, {
          code,
          name: currency.name,
          symbol: currency.symbol,
          decimals: 2,
        });
      }
    });
  });

  /**
   * 2️⃣ Seed currencies
   */
  await prisma.currency.createMany({
    data: Array.from(currencyMap.values()),
    skipDuplicates: true,
  });

  /**
   * 3️⃣ Seed countries
   */
  await prisma.country.createMany({
    data: countryData,
    skipDuplicates: true,
  });

  console.log(
    `🌍 Seeded ${currencyMap.size} currencies and ${countryData.length} countries`,
  );

  /**
   * 4️⃣ Seed users (admins and regular users)
   */
  const userData = await users();
  const userResults = await prisma.user.createMany({
    data: userData,
    skipDuplicates: true,
  });

  const userList = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      firstName: true,
      role: true,
    },
  });

  console.log(`👥 Seeded ${userResults.count} users`);
  userList.forEach((user) => {
    console.log(
      `   • ${user.firstName} (${user.email}) → Role: ${user.role} | ID: ${user.id}`,
    );
  });

  /**
   * 4️⃣.1️⃣ Seed wallets for regular users
   */
  const regularUsers = userList.filter((u) => u.role === 'USER');
  const userWallets = await Promise.all(
    regularUsers.map(async (user) => {
      const wallet = await prisma.userWallet.create({
        data: {
          user: {
            connect: {
              id: user.id,
            },
          },
          currency: {
            connect: {
              code: 'NGN',
            },
          },
          type: UserWalletType.MAIN_WALLET,
          account: {
            create: {
              type: WalletAccountType.USER_WALLET,
              currency: {
                connect: {
                  code: 'NGN',
                },
              },
            },
          },
        },
      });

      // Back-fill Account.userWalletId — Prisma does not auto-populate this
      // because both sides of the one-to-one carry an explicit FK column.
      await prisma.account.update({
        where: { id: wallet.accountId },
        data: { userWalletId: wallet.id },
      });

      return wallet;
    }),
  );

  console.log(`💳 Seeded ${userWallets.length} user wallets`);
  regularUsers.forEach((user) => {
    console.log(`   • ${user.firstName} (${user.email}) → NGN wallet created`);
  });

  /**
   * 5️⃣ Seed Bill Payment Providers
   */
  const billProviders = await billPaymentProviders();

  const billProviderData = await Promise.all(
    billProviders.map((bp) =>
      prisma.billPaymentProvider.create({
        data: bp,
        select: {
          id: true,
          name: true,
        },
      }),
    ),
  );
  const billPaymentProviderConfigs =
    await prisma.billPaymentProviderConfig.findMany({
      select: {
        environment: true,
        provider: { select: { name: true } },
        id: true,
      },
    });

  console.log(`💳 Seeded ${billProviderData.length} Bill Payment Providers`);
  billProviderData.forEach((bp) => {
    console.log(`   • ${bp.name} → ID: ${bp.id}`);
  });

  console.log(
    `⚙️  Found ${billPaymentProviderConfigs.length} Bill Payment Provider Configs`,
  );

  billPaymentProviderConfigs.forEach((config) => {
    console.log(
      `   • ${config.provider.name} [${config.environment}] → Config ID: ${config.id}`,
    );
  });

  /**
   * 6️⃣ Seed Bill Categories
   */
  const billCategoryResult = await prisma.billCategory.createMany({
    data: billCategories,
    skipDuplicates: true,
  });

  console.log(`📂 Seeded ${billCategoryResult.count} Bill Categories`);
  console.log(
    '   Categories:',
    billCategories.map((c) => `• ${c.name}`).join(', '),
  );

  /**
   * 7️⃣ Seed Bank Providers
   */
  const bankProvidersData = await bankProviders();
  const bankProviderData = await Promise.all(
    bankProvidersData.map((p) =>
      prisma.bankProvider.create({
        data: p,
        select: {
          id: true,
          name: true,
        },
      }),
    ),
  );
  const bankProviderConfigs = await prisma.bankProviderConfig.findMany({
    select: {
      environment: true,
      provider: { select: { name: true } },
      id: true,
    },
  });

  console.log(`💳 Seeded ${bankProviderData.length} Bank Providers`);
  bankProviderData.forEach((bp) => {
    console.log(`   • ${bp.name} → ID: ${bp.id}`);
  });

  console.log(`⚙️  Found ${bankProviderConfigs.length} Bank Provider Configs`);

  bankProviderConfigs.forEach((config) => {
    console.log(
      `   • ${config.provider.name} [${config.environment}] → Config ID: ${config.id}`,
    );
  });

  /**
   * 8️⃣ Seed Email Templates
   */
  const emailTemplateResult = await Promise.all(
    emailTemplates.map((t) =>
      prisma.emailTemplate.create({
        data: t,
        select: {
          id: true,
          slug: true,
          category: true,
          versions: true,
        },
      }),
    ),
  );
  // Update templates with current version ID
  await Promise.all(
    emailTemplateResult.map((t) =>
      prisma.emailTemplate.update({
        where: { id: t.id },
        data: { currentVersionId: t.versions[0].id },
      }),
    ),
  );
  console.log(`✉️  Seeded ${emailTemplateResult.length} Email Templates`);
  console.log(
    '   Templates:',
    emailTemplateResult.map((t) => `• ${t.slug} (${t.category})`).join(', '),
  );

  /**
   * 9️⃣ Seed Internal Wallets
   */
  const systemWallets = await Promise.all(
    internalWallets.map(async (wallet) => {
      const systemWallet = await prisma.systemWallet.create({
        data: wallet,
      });

      // Back-fill Account.systemWalletId — same chicken-and-egg issue as userWalletId
      await prisma.account.update({
        where: { id: systemWallet.accountId },
        data: { systemWalletId: systemWallet.id },
      });

      return systemWallet;
    }),
  );
  console.log(`💰 Seeded ${systemWallets.length} Internal Wallets`);

  console.log('\n🎉 Seeding completed successfully\n');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
