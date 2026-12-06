-- CreateEnum
CREATE TYPE "Environment" AS ENUM ('SANDBOX', 'PRODUCTION');

-- CreateEnum
CREATE TYPE "ExternalProvider" AS ENUM ('RELOADLY', 'KUDA', 'SAFE_HAVEN');

-- CreateEnum
CREATE TYPE "Platform" AS ENUM ('WHATSAPP', 'TELEGRAM', 'WEB', 'IOS', 'ANDROID');

-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REVERSED');

-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('BILL_PAYMENT', 'DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'CARD_CHARGE', 'BANK_TRANSFER_IN', 'BANK_TRANSFER_OUT', 'PAYOUT', 'FEE', 'REFUND', 'REVERSAL', 'ADJUSTMENT', 'LOAN_DISBURSEMENT', 'LOAN_REPAYMENT');

-- CreateEnum
CREATE TYPE "BankApiProvider" AS ENUM ('SAFE_HAVEN');

-- CreateEnum
CREATE TYPE "BankAccountPurpose" AS ENUM ('FLOATING', 'EXPENSE', 'SETTLEMENT', 'RESERVE');

-- CreateEnum
CREATE TYPE "BillPaymentType" AS ENUM ('APP_BILL', 'CUSTOM_BILL');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "BillCategoryType" AS ENUM ('AIRTIME', 'MOBILE_DATA', 'CABLE_TV', 'ELECTRICITY', 'BETTING', 'GIFT_CARD', 'ESIM', 'SOLAR');

-- CreateEnum
CREATE TYPE "BillIdentifierType" AS ENUM ('ACCOUNT_NUMBER', 'METER_NUMBER', 'SMART_CARD_NUMBER', 'PHONE', 'FIBRE_X_ID', 'EMAIL');

-- CreateEnum
CREATE TYPE "UserBillOrigin" AS ENUM ('SELF', 'GIFT', 'REQUEST');

-- CreateEnum
CREATE TYPE "BillStatus" AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'PARTIAL', 'FAILED', 'CANCELLED', 'OVERDUE');

-- CreateEnum
CREATE TYPE "EmailTemplateCategory" AS ENUM ('auth_email_verification', 'welcome_user');

-- CreateEnum
CREATE TYPE "TemplateStatus" AS ENUM ('DRAFT', 'ACTIVE');

-- CreateEnum
CREATE TYPE "VersionStatus" AS ENUM ('DRAFT', 'LIVE');

-- CreateEnum
CREATE TYPE "WalletAccountType" AS ENUM ('USER_WALLET', 'SYSTEM_WALLET');

-- CreateEnum
CREATE TYPE "WalletStatus" AS ENUM ('ACTIVE', 'FROZEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "SystemWalletType" AS ENUM ('COLLECTION', 'PROVIDER_FEE_EXPENSE', 'PLATFORM_REVENUE', 'PLATFORM_RESERVE', 'ESCROW', 'SETTLEMENT', 'BILLER', 'SUSPENSE');

-- CreateEnum
CREATE TYPE "UserWalletType" AS ENUM ('MAIN_WALLET', 'SAVING_WALLET');

-- CreateEnum
CREATE TYPE "WalletCategory" AS ENUM ('FIAT', 'CRYPTO');

-- CreateEnum
CREATE TYPE "TransactionCategory" AS ENUM ('AIRTIME', 'DATA', 'ELECTRICITY', 'CABLE_TV', 'INTERNET', 'EDUCATION', 'WALLET_FUNDING', 'WALLET_WITHDRAWAL', 'WALLET_TO_WALLET', 'CARD_PAYMENT', 'BANK_TRANSFER', 'USSD_PAYMENT', 'COMMISSION', 'FEE', 'REFUND', 'LOAN');

-- CreateEnum
CREATE TYPE "Channel" AS ENUM ('WHATSAPP', 'TELEGRAM', 'MOBILE_APP', 'WEB_APP', 'API', 'ADMIN');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'CLOSED');

-- CreateEnum
CREATE TYPE "WebhookSource" AS ENUM ('WHATSAPP', 'TELEGRAM', 'PROVIDER_PAGA', 'PROVIDER_KUDA', 'SAFE_HAVEN');

-- CreateEnum
CREATE TYPE "WebhookStatus" AS ENUM ('PENDING', 'PROCESSING', 'PROCESSED', 'FAILED', 'RETRYING');

-- CreateTable
CREATE TABLE "currencies" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "symbol" TEXT,
    "decimals" INTEGER NOT NULL DEFAULT 2,

    CONSTRAINT "currencies_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "countries" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "flagEmoji" TEXT,
    "flagUrl" TEXT,
    "currencyCode" TEXT NOT NULL,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "bank_providers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "provider" "BankApiProvider" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "bank_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_accounts" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "purpose" "BankAccountPurpose" NOT NULL,
    "environment" "Environment" NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_provider_configs" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "environment" "Environment" NOT NULL,
    "secretKey" TEXT,
    "baseUrl" TEXT NOT NULL,
    "merchantId" TEXT,
    "webhookUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "bank_provider_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_payments" (
    "id" TEXT NOT NULL,
    "userBillId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "billType" "BillPaymentType" NOT NULL DEFAULT 'APP_BILL',
    "billerId" TEXT,
    "billId" TEXT,
    "billReference" TEXT NOT NULL,
    "customBillCategory" TEXT,
    "recipientName" TEXT,
    "recipientAccount" TEXT,
    "recipientBank" TEXT,
    "amount" DECIMAL(18,2) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "walletId" TEXT,
    "billPaymentConfigId" TEXT,
    "providerReference" TEXT,
    "providerStatus" TEXT,
    "providerResponse" JSONB,
    "commissionAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "failureReason" TEXT,
    "isSettled" BOOLEAN NOT NULL DEFAULT false,
    "settledAt" TIMESTAMP(3),
    "settlementReference" TEXT,
    "webhookReceived" BOOLEAN NOT NULL DEFAULT false,
    "webhookReceivedAt" TIMESTAMP(3),
    "identifier" TEXT,
    "identifierType" "BillIdentifierType",
    "metadata" JSONB,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "transactionId" TEXT,

    CONSTRAINT "bill_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_payment_providers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "provider" "ExternalProvider" NOT NULL,
    "supportedCategories" "BillCategoryType"[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "bill_payment_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_payment_provider_configs" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "environment" "Environment" NOT NULL DEFAULT 'SANDBOX',
    "apiBaseUrl" TEXT NOT NULL,
    "apiKey" TEXT,
    "apiSecret" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "bill_payment_provider_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_billers" (
    "id" TEXT NOT NULL,
    "billerId" TEXT NOT NULL,
    "configId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "providerBillerId" TEXT NOT NULL,
    "commission" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    "commissionType" TEXT NOT NULL DEFAULT 'PERCENTAGE',
    "commissionCap" DECIMAL(10,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "provider_billers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_bills" (
    "id" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "providerBillCode" TEXT,
    "providerBillerId" TEXT NOT NULL,
    "billId" TEXT NOT NULL,

    CONSTRAINT "provider_bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "BillCategoryType" NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isInternational" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bill_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billers" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "logo" TEXT,
    "currencyCode" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "countryCode" TEXT NOT NULL,
    "syncHash" CHAR(64) NOT NULL,
    "commissionRate" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    "commissionType" TEXT NOT NULL DEFAULT 'PERCENTAGE',
    "hasBills" BOOLEAN NOT NULL DEFAULT false,
    "minAmount" DECIMAL(18,2),
    "maxAmount" DECIMAL(18,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isB2BEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "billers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bills" (
    "id" TEXT NOT NULL,
    "billerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "identityCode" TEXT NOT NULL,
    "description" TEXT,
    "type" TEXT,
    "syncHash" CHAR(64) NOT NULL,
    "isFixedAmount" BOOLEAN NOT NULL DEFAULT true,
    "amount" DECIMAL(10,2) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "dataAllowanceValue" DECIMAL(65,30),
    "dataAllowanceUnit" TEXT,
    "voiceMinutes" INTEGER,
    "smsAllowance" INTEGER,
    "validityValue" INTEGER,
    "validityUnit" TEXT,
    "validity" TEXT,
    "metadata" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_bills" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "origin" "UserBillOrigin" NOT NULL DEFAULT 'SELF',
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "billerId" TEXT,
    "billId" TEXT,
    "billReference" TEXT NOT NULL,
    "isCustomBill" BOOLEAN NOT NULL DEFAULT false,
    "customCategory" TEXT,
    "beneficiaryId" TEXT,
    "identifier" TEXT,
    "identifierType" "BillIdentifierType",
    "amount" DECIMAL(18,2) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "dueDate" TIMESTAMP(3),
    "status" "BillStatus" NOT NULL DEFAULT 'PENDING',
    "groupBillId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_templates" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "category" "EmailTemplateCategory" NOT NULL,
    "requiredVariables" JSONB,
    "optionalVariables" JSONB,
    "tags" TEXT[],
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "status" "TemplateStatus" NOT NULL DEFAULT 'DRAFT',

    CONSTRAINT "email_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_template_versions" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "subject" VARCHAR(500) NOT NULL,
    "body" TEXT NOT NULL,
    "plainText" TEXT,
    "status" "VersionStatus" NOT NULL DEFAULT 'DRAFT',

    CONSTRAINT "email_template_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_wallets" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "type" "UserWalletType" NOT NULL DEFAULT 'MAIN_WALLET',
    "category" "WalletCategory" NOT NULL DEFAULT 'FIAT',
    "cachedBalance" DECIMAL(20,8) NOT NULL DEFAULT 0,
    "lastSyncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "WalletStatus" NOT NULL DEFAULT 'ACTIVE',
    "frozenAt" TIMESTAMP(3),
    "frozenReason" TEXT,
    "dailyDebitLimit" DECIMAL(20,2) NOT NULL DEFAULT 1000000,
    "dailyCreditLimit" DECIMAL(20,2) NOT NULL DEFAULT 5000000,
    "currencyCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_wallets" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "type" "SystemWalletType" NOT NULL,
    "cachedBalance" DECIMAL(20,8) NOT NULL DEFAULT 0,
    "lastSyncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "provider" "ExternalProvider",
    "currencyCode" TEXT NOT NULL,

    CONSTRAINT "system_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "type" "WalletAccountType" NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "userWalletId" TEXT,
    "systemWalletId" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_transactions" (
    "id" TEXT NOT NULL,
    "transactionType" "TransactionType" NOT NULL,
    "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
    "walletCommandId" TEXT,
    "reversedByTransactionId" TEXT,
    "totalAmount" DECIMAL(20,8) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "metadata" JSONB,
    "failureReason" TEXT,
    "completedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),

    CONSTRAINT "ledger_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_entries" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "debitAccountId" TEXT NOT NULL,
    "creditAccountId" TEXT NOT NULL,
    "amount" DECIMAL(20,8) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "runningBalance" DECIMAL(20,8) NOT NULL,
    "entrySequence" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT,
    "metadata" JSONB,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_limits" (
    "id" TEXT NOT NULL,
    "userWalletId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "debitAmount" DECIMAL(20,2) NOT NULL DEFAULT 0,

    CONSTRAINT "daily_limits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "TransactionType" NOT NULL,
    "category" "TransactionCategory" NOT NULL,
    "amount" DECIMAL(20,2) NOT NULL,
    "fee" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "currencyCode" TEXT NOT NULL,
    "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT NOT NULL,
    "bankConfigId" TEXT,
    "channel" "Channel" NOT NULL,
    "channelReference" TEXT,
    "providerReference" TEXT,
    "providerResponse" JSONB,
    "providerStatus" TEXT,
    "customerEmail" TEXT,
    "customerPhone" TEXT,
    "customerName" TEXT,
    "description" TEXT NOT NULL,
    "metadata" JSONB,
    "webhookReceived" BOOLEAN NOT NULL DEFAULT false,
    "webhookReceivedAt" TIMESTAMP(3),
    "reversalOf" TEXT,
    "reversedBy" TEXT,
    "reversedAt" TIMESTAMP(3),
    "initiatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT,
    "phoneNumber" TEXT,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "firstName" TEXT NOT NULL,
    "lastName" TEXT,
    "profileImage" TEXT,
    "password" CHAR(60),
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "isEmailVerified" BOOLEAN NOT NULL DEFAULT false,
    "isPhoneVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "countryCode" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_sessions" (
    "id" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "assertionToken" TEXT,
    "expiresIn" INTEGER NOT NULL,
    "tokenType" TEXT,
    "provider" "ExternalProvider" NOT NULL,
    "scope" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bank_providers_name_key" ON "bank_providers"("name");

-- CreateIndex
CREATE UNIQUE INDEX "bank_providers_slug_key" ON "bank_providers"("slug");

-- CreateIndex
CREATE INDEX "bank_providers_isActive_idx" ON "bank_providers"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "bank_accounts_accountNumber_key" ON "bank_accounts"("accountNumber");

-- CreateIndex
CREATE INDEX "bank_accounts_purpose_idx" ON "bank_accounts"("purpose");

-- CreateIndex
CREATE INDEX "bank_accounts_isActive_idx" ON "bank_accounts"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "bank_accounts_providerId_purpose_environment_isDefault_key" ON "bank_accounts"("providerId", "purpose", "environment", "isDefault");

-- CreateIndex
CREATE UNIQUE INDEX "bank_provider_configs_providerId_environment_key" ON "bank_provider_configs"("providerId", "environment");

-- CreateIndex
CREATE UNIQUE INDEX "bill_payments_providerReference_key" ON "bill_payments"("providerReference");

-- CreateIndex
CREATE UNIQUE INDEX "bill_payments_transactionId_key" ON "bill_payments"("transactionId");

-- CreateIndex
CREATE INDEX "bill_payments_userBillId_idx" ON "bill_payments"("userBillId");

-- CreateIndex
CREATE INDEX "bill_payments_userId_idx" ON "bill_payments"("userId");

-- CreateIndex
CREATE INDEX "bill_payments_billerId_idx" ON "bill_payments"("billerId");

-- CreateIndex
CREATE INDEX "bill_payments_billId_idx" ON "bill_payments"("billId");

-- CreateIndex
CREATE INDEX "bill_payments_status_idx" ON "bill_payments"("status");

-- CreateIndex
CREATE INDEX "bill_payments_billPaymentConfigId_idx" ON "bill_payments"("billPaymentConfigId");

-- CreateIndex
CREATE INDEX "bill_payments_providerReference_idx" ON "bill_payments"("providerReference");

-- CreateIndex
CREATE INDEX "bill_payments_isSettled_idx" ON "bill_payments"("isSettled");

-- CreateIndex
CREATE INDEX "bill_payments_createdAt_idx" ON "bill_payments"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "bill_payment_providers_name_key" ON "bill_payment_providers"("name");

-- CreateIndex
CREATE UNIQUE INDEX "bill_payment_providers_slug_key" ON "bill_payment_providers"("slug");

-- CreateIndex
CREATE INDEX "bill_payment_providers_slug_idx" ON "bill_payment_providers"("slug");

-- CreateIndex
CREATE INDEX "bill_payment_providers_isActive_idx" ON "bill_payment_providers"("isActive");

-- CreateIndex
CREATE INDEX "bill_payment_provider_configs_providerId_idx" ON "bill_payment_provider_configs"("providerId");

-- CreateIndex
CREATE INDEX "bill_payment_provider_configs_isActive_idx" ON "bill_payment_provider_configs"("isActive");

-- CreateIndex
CREATE INDEX "bill_payment_provider_configs_environment_idx" ON "bill_payment_provider_configs"("environment");

-- CreateIndex
CREATE UNIQUE INDEX "bill_payment_provider_configs_providerId_environment_key" ON "bill_payment_provider_configs"("providerId", "environment");

-- CreateIndex
CREATE UNIQUE INDEX "provider_billers_providerBillerId_key" ON "provider_billers"("providerBillerId");

-- CreateIndex
CREATE INDEX "provider_billers_isActive_configId_idx" ON "provider_billers"("isActive", "configId");

-- CreateIndex
CREATE INDEX "provider_billers_billerId_isActive_providerBillerId_idx" ON "provider_billers"("billerId", "isActive", "providerBillerId");

-- CreateIndex
CREATE UNIQUE INDEX "provider_billers_billerId_providerBillerId_configId_key" ON "provider_billers"("billerId", "providerBillerId", "configId");

-- CreateIndex
CREATE INDEX "provider_bills_providerBillerId_isActive_idx" ON "provider_bills"("providerBillerId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "bill_categories_name_key" ON "bill_categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "bill_categories_slug_key" ON "bill_categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "bill_categories_type_key" ON "bill_categories"("type");

-- CreateIndex
CREATE INDEX "idx_category_active_sort" ON "bill_categories"("isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "billers_code_key" ON "billers"("code");

-- CreateIndex
CREATE INDEX "idx_biller_category" ON "billers"("categoryId");

-- CreateIndex
CREATE INDEX "idx_biller_code" ON "billers"("code");

-- CreateIndex
CREATE INDEX "idx_biller_active" ON "billers"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "billers_categoryId_name_code_key" ON "billers"("categoryId", "name", "code");

-- CreateIndex
CREATE UNIQUE INDEX "bills_code_key" ON "bills"("code");

-- CreateIndex
CREATE INDEX "bills_billerId_isActive_idx" ON "bills"("billerId", "isActive");

-- CreateIndex
CREATE INDEX "idx_bill_sync_hash" ON "bills"("syncHash");

-- CreateIndex
CREATE UNIQUE INDEX "bills_billerId_identityCode_key" ON "bills"("billerId", "identityCode");

-- CreateIndex
CREATE UNIQUE INDEX "user_bills_groupBillId_key" ON "user_bills"("groupBillId");

-- CreateIndex
CREATE INDEX "idx_bill_creator" ON "user_bills"("creatorId");

-- CreateIndex
CREATE INDEX "idx_bill_biller" ON "user_bills"("billerId");

-- CreateIndex
CREATE INDEX "idx_bill_beneficiary" ON "user_bills"("beneficiaryId");

-- CreateIndex
CREATE INDEX "idx_bill_status" ON "user_bills"("status");

-- CreateIndex
CREATE INDEX "idx_bill_due" ON "user_bills"("dueDate");

-- CreateIndex
CREATE INDEX "idx_bill_group" ON "user_bills"("groupBillId");

-- CreateIndex
CREATE INDEX "idx_bill_created" ON "user_bills"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "email_templates_slug_key" ON "email_templates"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "user_wallets_accountId_key" ON "user_wallets"("accountId");

-- CreateIndex
CREATE INDEX "idx_user_wallet_user" ON "user_wallets"("userId");

-- CreateIndex
CREATE INDEX "idx_user_wallet_currency" ON "user_wallets"("currencyCode");

-- CreateIndex
CREATE INDEX "idx_user_wallet_status" ON "user_wallets"("status");

-- CreateIndex
CREATE UNIQUE INDEX "user_wallets_userId_currencyCode_type_key" ON "user_wallets"("userId", "currencyCode", "type");

-- CreateIndex
CREATE UNIQUE INDEX "system_wallets_accountId_key" ON "system_wallets"("accountId");

-- CreateIndex
CREATE INDEX "idx_system_wallet_type" ON "system_wallets"("type");

-- CreateIndex
CREATE INDEX "idx_system_wallet_currency" ON "system_wallets"("currencyCode");

-- CreateIndex
CREATE INDEX "idx_system_wallet_provider" ON "system_wallets"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "system_wallets_type_currencyCode_provider_key" ON "system_wallets"("type", "currencyCode", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_userWalletId_key" ON "accounts"("userWalletId");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_systemWalletId_key" ON "accounts"("systemWalletId");

-- CreateIndex
CREATE INDEX "idx_account_type" ON "accounts"("type");

-- CreateIndex
CREATE INDEX "idx_account_currency" ON "accounts"("currencyCode");

-- CreateIndex
CREATE UNIQUE INDEX "ledger_transactions_reversedByTransactionId_key" ON "ledger_transactions"("reversedByTransactionId");

-- CreateIndex
CREATE UNIQUE INDEX "ledger_transactions_idempotencyKey_key" ON "ledger_transactions"("idempotencyKey");

-- CreateIndex
CREATE INDEX "idx_txn_status" ON "ledger_transactions"("status");

-- CreateIndex
CREATE INDEX "idx_txn_type" ON "ledger_transactions"("transactionType");

-- CreateIndex
CREATE INDEX "idx_txn_currency" ON "ledger_transactions"("currencyCode");

-- CreateIndex
CREATE INDEX "idx_txn_idempotency" ON "ledger_transactions"("idempotencyKey");

-- CreateIndex
CREATE INDEX "idx_entry_txn" ON "ledger_entries"("transactionId");

-- CreateIndex
CREATE INDEX "idx_entry_debit_account" ON "ledger_entries"("debitAccountId");

-- CreateIndex
CREATE INDEX "idx_entry_credit_account" ON "ledger_entries"("creditAccountId");

-- CreateIndex
CREATE INDEX "idx_entry_currency" ON "ledger_entries"("currencyCode");

-- CreateIndex
CREATE INDEX "idx_daily_limit_wallet" ON "daily_limits"("userWalletId");

-- CreateIndex
CREATE INDEX "idx_daily_limit_date" ON "daily_limits"("date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_limits_userWalletId_date_key" ON "daily_limits"("userWalletId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_idempotencyKey_key" ON "transactions"("idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_providerReference_key" ON "transactions"("providerReference");

-- CreateIndex
CREATE INDEX "transactions_userId_idx" ON "transactions"("userId");

-- CreateIndex
CREATE INDEX "transactions_idempotencyKey_idx" ON "transactions"("idempotencyKey");

-- CreateIndex
CREATE INDEX "transactions_status_idx" ON "transactions"("status");

-- CreateIndex
CREATE INDEX "transactions_type_category_idx" ON "transactions"("type", "category");

-- CreateIndex
CREATE INDEX "transactions_createdAt_idx" ON "transactions"("createdAt");

-- CreateIndex
CREATE INDEX "transactions_bankConfigId_idx" ON "transactions"("bankConfigId");

-- CreateIndex
CREATE INDEX "transactions_providerReference_idx" ON "transactions"("providerReference");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phoneNumber_key" ON "users"("phoneNumber");

-- CreateIndex
CREATE INDEX "idx_user_phone" ON "users"("phoneNumber");

-- CreateIndex
CREATE INDEX "idx_user_email" ON "users"("email");

-- CreateIndex
CREATE INDEX "idx_user_status" ON "users"("status");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_audience_key" ON "auth_sessions"("audience");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_accessToken_key" ON "auth_sessions"("accessToken");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_refreshToken_key" ON "auth_sessions"("refreshToken");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_assertionToken_key" ON "auth_sessions"("assertionToken");

-- CreateIndex
CREATE INDEX "auth_sessions_audience_idx" ON "auth_sessions"("audience");

-- CreateIndex
CREATE INDEX "auth_sessions_provider_idx" ON "auth_sessions"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_audience_accessToken_key" ON "auth_sessions"("audience", "accessToken");

-- AddForeignKey
ALTER TABLE "countries" ADD CONSTRAINT "countries_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bank_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_provider_configs" ADD CONSTRAINT "bank_provider_configs_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bank_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_billPaymentConfigId_fkey" FOREIGN KEY ("billPaymentConfigId") REFERENCES "bill_payment_provider_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_userBillId_fkey" FOREIGN KEY ("userBillId") REFERENCES "user_bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_billerId_fkey" FOREIGN KEY ("billerId") REFERENCES "billers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_billId_fkey" FOREIGN KEY ("billId") REFERENCES "bills"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payment_provider_configs" ADD CONSTRAINT "bill_payment_provider_configs_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bill_payment_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_billers" ADD CONSTRAINT "provider_billers_billerId_fkey" FOREIGN KEY ("billerId") REFERENCES "billers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_billers" ADD CONSTRAINT "provider_billers_configId_fkey" FOREIGN KEY ("configId") REFERENCES "bill_payment_provider_configs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_billers" ADD CONSTRAINT "provider_billers_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bill_payment_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_bills" ADD CONSTRAINT "provider_bills_providerBillerId_fkey" FOREIGN KEY ("providerBillerId") REFERENCES "provider_billers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_bills" ADD CONSTRAINT "provider_bills_billId_fkey" FOREIGN KEY ("billId") REFERENCES "bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billers" ADD CONSTRAINT "billers_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billers" ADD CONSTRAINT "billers_countryCode_fkey" FOREIGN KEY ("countryCode") REFERENCES "countries"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billers" ADD CONSTRAINT "billers_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "bill_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bills" ADD CONSTRAINT "bills_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bills" ADD CONSTRAINT "bills_billerId_fkey" FOREIGN KEY ("billerId") REFERENCES "billers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bills" ADD CONSTRAINT "user_bills_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bills" ADD CONSTRAINT "user_bills_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bills" ADD CONSTRAINT "user_bills_billerId_fkey" FOREIGN KEY ("billerId") REFERENCES "billers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_template_versions" ADD CONSTRAINT "email_template_versions_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "email_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_wallets" ADD CONSTRAINT "user_wallets_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_wallets" ADD CONSTRAINT "user_wallets_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_wallets" ADD CONSTRAINT "user_wallets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_wallets" ADD CONSTRAINT "system_wallets_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_wallets" ADD CONSTRAINT "system_wallets_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_transactions" ADD CONSTRAINT "ledger_transactions_reversedByTransactionId_fkey" FOREIGN KEY ("reversedByTransactionId") REFERENCES "ledger_transactions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "ledger_transactions" ADD CONSTRAINT "ledger_transactions_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "ledger_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_debitAccountId_fkey" FOREIGN KEY ("debitAccountId") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_creditAccountId_fkey" FOREIGN KEY ("creditAccountId") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_limits" ADD CONSTRAINT "daily_limits_userWalletId_fkey" FOREIGN KEY ("userWalletId") REFERENCES "user_wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "currencies"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_bankConfigId_fkey" FOREIGN KEY ("bankConfigId") REFERENCES "bank_provider_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_countryCode_fkey" FOREIGN KEY ("countryCode") REFERENCES "countries"("code") ON DELETE SET NULL ON UPDATE CASCADE;
