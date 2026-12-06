-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'CLOSED');

-- CreateEnum
CREATE TYPE "Platform" AS ENUM ('WHATSAPP', 'TELEGRAM', 'WEB', 'IOS', 'ANDROID');

-- CreateEnum
CREATE TYPE "WalletStatus" AS ENUM ('ACTIVE', 'FROZEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('USER_WALLET', 'PLATFORM_FEE', 'PLATFORM_RESERVE', 'ESCROW', 'SETTLEMENT');

-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('BILL_PAYMENT', 'DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'CARD_CHARGE', 'BANK_TRANSFER_IN', 'BANK_TRANSFER_OUT', 'PAYOUT', 'FEE', 'REFUND', 'REVERSAL', 'ADJUSTMENT', 'LOAN_DISBURSEMENT', 'LOAN_REPAYMENT');

-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REVERSED');

-- CreateEnum
CREATE TYPE "EntryType" AS ENUM ('DEBIT', 'CREDIT');

-- CreateEnum
CREATE TYPE "TransactionCategory" AS ENUM ('AIRTIME', 'DATA', 'ELECTRICITY', 'CABLE_TV', 'INTERNET', 'EDUCATION', 'WALLET_FUNDING', 'WALLET_WITHDRAWAL', 'WALLET_TO_WALLET', 'CARD_PAYMENT', 'BANK_TRANSFER', 'USSD_PAYMENT', 'COMMISSION', 'FEE', 'REFUND', 'LOAN');

-- CreateEnum
CREATE TYPE "Channel" AS ENUM ('WHATSAPP', 'TELEGRAM', 'MOBILE_APP', 'WEB_APP', 'API', 'ADMIN');

-- CreateEnum
CREATE TYPE "WalletAction" AS ENUM ('CHECK_BALANCE', 'DEPOSIT', 'WITHDRAW', 'TRANSFER', 'REQUEST_PAYMENT', 'REFUND');

-- CreateEnum
CREATE TYPE "ValidationStatus" AS ENUM ('PENDING', 'VALID', 'INVALID');

-- CreateEnum
CREATE TYPE "ExecutionStatus" AS ENUM ('PENDING', 'EXECUTING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "BillCategoryType" AS ENUM ('AIRTIME', 'MOBILE_DATA', 'CABLE_TV', 'ELECTRICITY', 'BETTING', 'GIFT_CARD', 'ESIM', 'SOLAR');

-- CreateEnum
CREATE TYPE "ExternalProvider" AS ENUM ('RELOADLY', 'KUDA', 'PAGA', 'FLUTTERWAVE', 'PAYSTACK', 'STRIPE', 'PAYPAL');

-- CreateEnum
CREATE TYPE "BillStatus" AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'PARTIAL', 'FAILED', 'CANCELLED', 'OVERDUE');

-- CreateEnum
CREATE TYPE "GroupBillStatus" AS ENUM ('OPEN', 'CLOSED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MemberStatus" AS ENUM ('ACTIVE', 'LEFT', 'REMOVED');

-- CreateEnum
CREATE TYPE "BillPaymentType" AS ENUM ('APP_BILL', 'CUSTOM_BILL');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentMethodType" AS ENUM ('CARD', 'BANK_ACCOUNT', 'WALLET', 'USSD', 'BANK_TRANSFER');

-- CreateEnum
CREATE TYPE "ShareStatus" AS ENUM ('PENDING', 'VIEWED', 'ACCEPTED', 'DECLINED');

-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'PAID', 'EXPIRED');

-- CreateEnum
CREATE TYPE "LoanStatus" AS ENUM ('PENDING', 'APPROVED', 'ACTIVE', 'REPAID', 'DEFAULTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "RecurrenceFrequency" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "ReminderType" AS ENUM ('DUE_DATE', 'OVERDUE', 'PAYMENT_CONFIRMATION', 'CUSTOM');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('BILL_REMINDER', 'BILL_PAID', 'BILL_OVERDUE', 'BILL_SHARED', 'BILL_REQUEST', 'LOAN_REQUEST', 'LOAN_APPROVED', 'LOAN_REPAYMENT', 'GROUP_BILL_INVITATION', 'GROUP_BILL_CONTRIBUTION', 'GROUP_BILL_COMPLETED', 'PAYMENT_SUCCESS', 'PAYMENT_FAILED', 'WALLET_DEPOSIT', 'WALLET_WITHDRAWAL', 'SECURITY_ALERT');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('EMAIL', 'SMS', 'WHATSAPP', 'TELEGRAM', 'PUSH', 'IN_APP');

-- CreateEnum
CREATE TYPE "MessageType" AS ENUM ('TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT', 'LOCATION', 'CONTACT', 'STICKER', 'INTERACTIVE', 'BUTTON', 'TEMPLATE', 'REACTION', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "ProviderEnvironment" AS ENUM ('SANDBOX', 'PRODUCTION');

-- CreateEnum
CREATE TYPE "WebhookSource" AS ENUM ('WHATSAPP', 'TELEGRAM', 'PROVIDER_PAGA', 'PROVIDER_KUDA');

-- CreateEnum
CREATE TYPE "WebhookStatus" AS ENUM ('PENDING', 'PROCESSING', 'PROCESSED', 'FAILED', 'RETRYING');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT,
    "phoneNumber" TEXT,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "firstName" TEXT NOT NULL,
    "lastName" TEXT,
    "profileImage" TEXT,
    "pin" CHAR(60),
    "pinSetAt" TIMESTAMP(3),
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "countryCode" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_platforms" (
    "id" TEXT NOT NULL,
    "platformUserId" TEXT NOT NULL,
    "platformUsername" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "userId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_platforms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Country" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "currencyCode" TEXT NOT NULL,

    CONSTRAINT "Country_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "Currency" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "symbol" TEXT,
    "decimals" INTEGER NOT NULL DEFAULT 2,
    "paymentProviderId" TEXT,

    CONSTRAINT "Currency_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "user_preferences" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "timezone" TEXT NOT NULL DEFAULT 'Africa/Lagos',
    "emailNotifications" BOOLEAN NOT NULL DEFAULT true,
    "smsNotifications" BOOLEAN NOT NULL DEFAULT true,
    "whatsappNotifications" BOOLEAN NOT NULL DEFAULT true,
    "telegramNotifications" BOOLEAN NOT NULL DEFAULT true,
    "pushNotifications" BOOLEAN NOT NULL DEFAULT true,
    "billReminderDays" INTEGER NOT NULL DEFAULT 3,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "currencyCode" TEXT,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallets" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cachedBalance" DECIMAL(20,8) NOT NULL DEFAULT 0,
    "lastSyncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "WalletStatus" NOT NULL DEFAULT 'ACTIVE',
    "frozenAt" TIMESTAMP(3),
    "frozenReason" TEXT,
    "dailyDebitLimit" DECIMAL(20,2) NOT NULL DEFAULT 1000000,
    "dailyCreditLimit" DECIMAL(20,2) NOT NULL DEFAULT 5000000,
    "accountType" "AccountType" NOT NULL DEFAULT 'USER_WALLET',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "currencyCode" TEXT NOT NULL,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_transactions" (
    "id" TEXT NOT NULL,
    "transactionType" "TransactionType" NOT NULL,
    "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
    "walletCommandId" TEXT,
    "reversesTransactionId" TEXT,
    "reversedByTransactionId" TEXT,
    "totalAmount" DECIMAL(20,8) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "metadata" JSONB,
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),

    CONSTRAINT "ledger_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_entries" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "debitWalletId" TEXT,
    "creditWalletId" TEXT,
    "entryType" "EntryType" NOT NULL,
    "amount" DECIMAL(20,8) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "runningBalance" DECIMAL(20,8) NOT NULL,
    "entrySequence" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id")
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
    "paymentConfigId" TEXT,
    "channel" "Channel" NOT NULL,
    "channelConfigId" TEXT,
    "channelReference" TEXT,
    "providerReference" TEXT,
    "providerResponse" JSONB,
    "providerStatus" TEXT,
    "paymentMethod" "PaymentMethodType",
    "paymentMethodId" TEXT,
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
CREATE TABLE "wallet_commands" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "action" "WalletAction" NOT NULL,
    "rawInput" TEXT NOT NULL,
    "parsedCommand" JSONB NOT NULL,
    "validationStatus" "ValidationStatus" NOT NULL DEFAULT 'PENDING',
    "validationErrors" JSONB,
    "executionStatus" "ExecutionStatus" NOT NULL DEFAULT 'PENDING',
    "resultTransactionId" TEXT,
    "messageId" TEXT NOT NULL,
    "aiModel" TEXT,
    "aiConfidence" DECIMAL(3,2),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validatedAt" TIMESTAMP(3),
    "executedAt" TIMESTAMP(3),

    CONSTRAINT "wallet_commands_pkey" PRIMARY KEY ("id")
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
    "currencyCode" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "countryCode" TEXT NOT NULL,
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
    "description" TEXT,
    "amount" DECIMAL(10,2) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "validity" TEXT,
    "metadata" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_billers" (
    "id" TEXT NOT NULL,
    "billerId" TEXT NOT NULL,
    "configId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "provider" "ExternalProvider" NOT NULL,
    "providerBillId" TEXT NOT NULL,
    "providerBillCode" TEXT,
    "commission" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    "commissionType" TEXT NOT NULL DEFAULT 'PERCENTAGE',
    "supportsLookup" BOOLEAN NOT NULL DEFAULT false,
    "supportsVariation" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "minAmount" DECIMAL(10,2),
    "maxAmount" DECIMAL(10,2),
    "providerMetadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "provider_billers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_bills" (
    "id" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "price" DECIMAL(10,2),
    "providerCode" TEXT,
    "providerBillerId" TEXT NOT NULL,
    "billId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "provider_bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "beneficiaries" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "nickname" TEXT NOT NULL,
    "accountNumber" TEXT,
    "meterNumber" TEXT,
    "smartCardNumber" TEXT,
    "phoneNumber" TEXT,
    "email" TEXT,
    "billerId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "beneficiaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_bills" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "billerId" TEXT,
    "isCustomBill" BOOLEAN NOT NULL DEFAULT false,
    "customCategory" TEXT,
    "beneficiaryId" TEXT,
    "accountNumber" TEXT,
    "meterNumber" TEXT,
    "smartCardNumber" TEXT,
    "recipientPhone" TEXT,
    "recipientEmail" TEXT,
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
CREATE TABLE "group_bills" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "targetAmount" DECIMAL(18,2) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "currentAmount" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "maxMembers" INTEGER,
    "minContribution" DECIMAL(18,2),
    "maxContribution" DECIMAL(18,2),
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3),
    "status" "GroupBillStatus" NOT NULL DEFAULT 'OPEN',
    "isFragmentOwnership" BOOLEAN NOT NULL DEFAULT false,
    "assetDetails" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "group_bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "group_bill_members" (
    "id" TEXT NOT NULL,
    "groupBillId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "contributedAmount" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "ownershipPercentage" DECIMAL(5,2),
    "status" "MemberStatus" NOT NULL DEFAULT 'ACTIVE',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "group_bill_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_payments" (
    "id" TEXT NOT NULL,
    "userBillId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "billType" "BillPaymentType" NOT NULL DEFAULT 'APP_BILL',
    "billerId" TEXT,
    "billId" TEXT,
    "customBillCategory" TEXT,
    "recipientName" TEXT,
    "recipientAccount" TEXT,
    "recipientBank" TEXT,
    "amount" DECIMAL(18,2) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "paymentMethodId" TEXT,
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
    "accountNumber" TEXT,
    "meterNumber" TEXT,
    "smartCardNumber" TEXT,
    "recipientPhone" TEXT,
    "recipientEmail" TEXT,
    "metadata" JSONB,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "transactionId" TEXT,

    CONSTRAINT "bill_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_methods" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "PaymentMethodType" NOT NULL,
    "cardLast4" CHAR(4),
    "cardBrand" TEXT,
    "cardExpMonth" SMALLINT,
    "cardExpYear" SMALLINT,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "providerToken" TEXT,
    "provider" "ExternalProvider",
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_methods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_shares" (
    "id" TEXT NOT NULL,
    "userBillId" TEXT NOT NULL,
    "sharerId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "message" TEXT,
    "status" "ShareStatus" NOT NULL DEFAULT 'PENDING',
    "sharedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "viewedAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "bill_shares_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_requests" (
    "id" TEXT NOT NULL,
    "userBillId" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "message" TEXT,
    "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "bill_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_loans" (
    "id" TEXT NOT NULL,
    "userBillId" TEXT NOT NULL,
    "lenderId" TEXT NOT NULL,
    "borrowerId" TEXT NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "interestRate" DECIMAL(5,2),
    "interestAmount" DECIMAL(18,2),
    "totalAmount" DECIMAL(18,2) NOT NULL,
    "amountRepaid" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "dueDate" TIMESTAMP(3),
    "status" "LoanStatus" NOT NULL DEFAULT 'PENDING',
    "terms" TEXT,
    "agreedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bill_loans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loan_repayments" (
    "id" TEXT NOT NULL,
    "loanId" TEXT NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "repaidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "loan_repayments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scheduled_bills" (
    "id" TEXT NOT NULL,
    "userBillId" TEXT NOT NULL,
    "frequency" "RecurrenceFrequency" NOT NULL,
    "interval" INTEGER NOT NULL DEFAULT 1,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "nextRunDate" TIMESTAMP(3) NOT NULL,
    "autoPayEnabled" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scheduled_bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_reminders" (
    "id" TEXT NOT NULL,
    "userBillId" TEXT NOT NULL,
    "remindAt" TIMESTAMP(3) NOT NULL,
    "reminderType" "ReminderType" NOT NULL,
    "sendEmail" BOOLEAN NOT NULL DEFAULT false,
    "sendSms" BOOLEAN NOT NULL DEFAULT false,
    "sendWhatsapp" BOOLEAN NOT NULL DEFAULT true,
    "sendTelegram" BOOLEAN NOT NULL DEFAULT false,
    "sendPush" BOOLEAN NOT NULL DEFAULT true,
    "isSent" BOOLEAN NOT NULL DEFAULT false,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bill_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "message" TEXT NOT NULL,
    "entityType" TEXT,
    "entityId" TEXT,
    "channels" "NotificationChannel"[],
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conversations" (
    "id" TEXT NOT NULL,
    "userPlatformId" TEXT NOT NULL,
    "channelConfigId" TEXT,
    "context" JSONB,
    "currentIntent" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "messageType" "MessageType" NOT NULL DEFAULT 'TEXT',
    "isFromUser" BOOLEAN NOT NULL,
    "intent" TEXT,
    "entities" JSONB,
    "confidence" DECIMAL(3,2),
    "metadata" JSONB,
    "platform" "Platform" NOT NULL,
    "platformMessageId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_payment_providers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "supportedCategories" "BillCategoryType"[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bill_payment_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill_payment_provider_configs" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "environment" "ProviderEnvironment" NOT NULL DEFAULT 'SANDBOX',
    "apiBaseUrl" TEXT NOT NULL,
    "apiKey" TEXT,
    "apiSecret" TEXT,
    "apiConfig" JSONB,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "dailyLimit" INTEGER,
    "monthlyLimit" INTEGER,
    "isHealthy" BOOLEAN NOT NULL DEFAULT true,
    "lastHealthCheck" TIMESTAMP(3),
    "failureCount" INTEGER NOT NULL DEFAULT 0,
    "defaultCommissionRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "defaultCommissionType" TEXT NOT NULL DEFAULT 'PERCENTAGE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bill_payment_provider_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_providers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "supportedPaymentMethods" "PaymentMethodType"[],
    "supportsPayouts" BOOLEAN NOT NULL DEFAULT false,
    "supportsPayins" BOOLEAN NOT NULL DEFAULT true,
    "supportsRecurring" BOOLEAN NOT NULL DEFAULT false,
    "supportsWebhooks" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_provider_configs" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "environment" "ProviderEnvironment" NOT NULL DEFAULT 'SANDBOX',
    "apiBaseUrl" TEXT NOT NULL,
    "publicKey" TEXT,
    "secretKey" TEXT,
    "encryptKey" TEXT,
    "merchantId" TEXT,
    "webhookSecret" TEXT,
    "apiConfig" JSONB,
    "webhookUrl" TEXT,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "minTransactionAmount" DECIMAL(20,2),
    "maxTransactionAmount" DECIMAL(20,2),
    "dailyLimit" DECIMAL(20,2),
    "monthlyLimit" DECIMAL(20,2),
    "percentageFee" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "flatFee" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "capFee" DECIMAL(10,2),
    "isHealthy" BOOLEAN NOT NULL DEFAULT true,
    "lastHealthCheck" TIMESTAMP(3),
    "failureCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_provider_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "channel_providers" (
    "name" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "platform" "Platform" NOT NULL,
    "description" TEXT,
    "supportsText" BOOLEAN NOT NULL DEFAULT true,
    "supportsMedia" BOOLEAN NOT NULL DEFAULT false,
    "supportsInteractive" BOOLEAN NOT NULL DEFAULT false,
    "supportsTemplates" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "channel_providers_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "channel_provider_configs" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "environment" "ProviderEnvironment" NOT NULL DEFAULT 'SANDBOX',
    "apiBaseUrl" TEXT,
    "apiToken" TEXT,
    "apiSecret" TEXT,
    "phoneNumberId" TEXT,
    "businessId" TEXT,
    "botToken" TEXT,
    "botUsername" TEXT,
    "appId" TEXT,
    "webhookUrl" TEXT,
    "webhookSecret" TEXT,
    "apiConfig" JSONB,
    "messagesPerSecond" INTEGER,
    "messagesPerMinute" INTEGER,
    "messagesPerHour" INTEGER,
    "dailyMessageLimit" INTEGER,
    "monthlyMessageLimit" INTEGER,
    "sessionTimeoutMinutes" INTEGER NOT NULL DEFAULT 30,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isHealthy" BOOLEAN NOT NULL DEFAULT true,
    "lastHealthCheck" TIMESTAMP(3),
    "failureCount" INTEGER NOT NULL DEFAULT 0,
    "totalMessagesSent" INTEGER NOT NULL DEFAULT 0,
    "totalMessagesReceived" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "channel_provider_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exchange_rates" (
    "id" TEXT NOT NULL,
    "fromCurrency" CHAR(3) NOT NULL,
    "toCurrency" CHAR(3) NOT NULL,
    "rate" DECIMAL(18,6) NOT NULL,
    "effectiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exchange_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_logs" (
    "id" TEXT NOT NULL,
    "source" "WebhookSource" NOT NULL,
    "channelConfigId" TEXT,
    "method" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "headers" JSONB NOT NULL,
    "body" JSONB NOT NULL,
    "status" "WebhookStatus" NOT NULL DEFAULT 'PENDING',
    "processedAt" TIMESTAMP(3),
    "responseStatus" INTEGER,
    "responseBody" JSONB,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "nextRetryAt" TIMESTAMP(3),
    "transactionId" TEXT,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webhook_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_limits" (
    "id" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "debitAmount" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "creditAmount" DECIMAL(20,2) NOT NULL DEFAULT 0,
    "transactionCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_limits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_sessions" (
    "id" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "expiresIn" INTEGER NOT NULL,
    "tokenType" TEXT,
    "provider" "ExternalProvider" NOT NULL,
    "scope" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Keyv" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "ttl" BIGINT,

    CONSTRAINT "Keyv_pkey" PRIMARY KEY ("key")
);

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
CREATE UNIQUE INDEX "user_platforms_platformUserId_key" ON "user_platforms"("platformUserId");

-- CreateIndex
CREATE INDEX "user_platforms_userId_platformUserId_idx" ON "user_platforms"("userId", "platformUserId");

-- CreateIndex
CREATE INDEX "user_platforms_channelId_idx" ON "user_platforms"("channelId");

-- CreateIndex
CREATE INDEX "user_platforms_lastActiveAt_idx" ON "user_platforms"("lastActiveAt");

-- CreateIndex
CREATE UNIQUE INDEX "user_preferences_userId_key" ON "user_preferences"("userId");

-- CreateIndex
CREATE INDEX "idx_pref_user" ON "user_preferences"("userId");

-- CreateIndex
CREATE INDEX "idx_wallet_user" ON "wallets"("userId");

-- CreateIndex
CREATE INDEX "idx_wallet_currency" ON "wallets"("currencyCode");

-- CreateIndex
CREATE INDEX "idx_wallet_status" ON "wallets"("status");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_userId_currencyCode_key" ON "wallets"("userId", "currencyCode");

-- CreateIndex
CREATE UNIQUE INDEX "ledger_transactions_reversesTransactionId_key" ON "ledger_transactions"("reversesTransactionId");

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
CREATE INDEX "idx_txn_created" ON "ledger_transactions"("createdAt");

-- CreateIndex
CREATE INDEX "idx_txn_idempotency" ON "ledger_transactions"("idempotencyKey");

-- CreateIndex
CREATE INDEX "idx_txn_command" ON "ledger_transactions"("walletCommandId");

-- CreateIndex
CREATE INDEX "idx_entry_txn" ON "ledger_entries"("transactionId");

-- CreateIndex
CREATE INDEX "idx_entry_debit" ON "ledger_entries"("debitWalletId");

-- CreateIndex
CREATE INDEX "idx_entry_credit" ON "ledger_entries"("creditWalletId");

-- CreateIndex
CREATE INDEX "idx_entry_created" ON "ledger_entries"("createdAt");

-- CreateIndex
CREATE INDEX "idx_entry_currency" ON "ledger_entries"("currencyCode");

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
CREATE INDEX "transactions_paymentConfigId_idx" ON "transactions"("paymentConfigId");

-- CreateIndex
CREATE INDEX "transactions_channelConfigId_idx" ON "transactions"("channelConfigId");

-- CreateIndex
CREATE INDEX "transactions_providerReference_idx" ON "transactions"("providerReference");

-- CreateIndex
CREATE UNIQUE INDEX "wallet_commands_messageId_key" ON "wallet_commands"("messageId");

-- CreateIndex
CREATE INDEX "idx_cmd_user" ON "wallet_commands"("userId");

-- CreateIndex
CREATE INDEX "idx_cmd_message" ON "wallet_commands"("messageId");

-- CreateIndex
CREATE INDEX "idx_cmd_action" ON "wallet_commands"("action");

-- CreateIndex
CREATE INDEX "idx_cmd_validation" ON "wallet_commands"("validationStatus");

-- CreateIndex
CREATE INDEX "idx_cmd_execution" ON "wallet_commands"("executionStatus");

-- CreateIndex
CREATE INDEX "idx_cmd_created" ON "wallet_commands"("createdAt");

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
CREATE INDEX "ier_category" ON "billers"("categoryId");

-- CreateIndex
CREATE INDEX "idx_biller_code" ON "billers"("code");

-- CreateIndex
CREATE INDEX "idx_biller_active" ON "billers"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "billers_categoryId_name_code_key" ON "billers"("categoryId", "name", "code");

-- CreateIndex
CREATE INDEX "bills_billerId_isActive_idx" ON "bills"("billerId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "bills_billerId_code_key" ON "bills"("billerId", "code");

-- CreateIndex
CREATE INDEX "provider_billers_isActive_configId_idx" ON "provider_billers"("isActive", "configId");

-- CreateIndex
CREATE INDEX "provider_billers_billerId_isActive_providerBillId_idx" ON "provider_billers"("billerId", "isActive", "providerBillId");

-- CreateIndex
CREATE UNIQUE INDEX "provider_billers_billerId_providerBillId_providerBillCode_c_key" ON "provider_billers"("billerId", "providerBillId", "providerBillCode", "configId");

-- CreateIndex
CREATE INDEX "provider_bills_providerBillerId_isActive_idx" ON "provider_bills"("providerBillerId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "provider_bills_providerBillerId_billId_key" ON "provider_bills"("providerBillerId", "billId");

-- CreateIndex
CREATE INDEX "idx_beneficiary_user" ON "beneficiaries"("userId");

-- CreateIndex
CREATE INDEX "idx_beneficiary_biller" ON "beneficiaries"("billerId");

-- CreateIndex
CREATE UNIQUE INDEX "user_bills_groupBillId_key" ON "user_bills"("groupBillId");

-- CreateIndex
CREATE INDEX "idx_bill_creator" ON "user_bills"("creatorId");

-- CreateIndex
CREATE INDEX "idx_biller" ON "user_bills"("billerId");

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
CREATE INDEX "idx_groupbill_status" ON "group_bills"("status");

-- CreateIndex
CREATE INDEX "idx_groupbill_end" ON "group_bills"("endDate");

-- CreateIndex
CREATE INDEX "idx_member_groupbill" ON "group_bill_members"("groupBillId");

-- CreateIndex
CREATE INDEX "idx_member_user" ON "group_bill_members"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "group_bill_members_groupBillId_userId_key" ON "group_bill_members"("groupBillId", "userId");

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
CREATE INDEX "idx_paymethod_user" ON "payment_methods"("userId");

-- CreateIndex
CREATE INDEX "idx_paymethod_default" ON "payment_methods"("isDefault");

-- CreateIndex
CREATE INDEX "idx_share_bill" ON "bill_shares"("userBillId");

-- CreateIndex
CREATE INDEX "idx_share_recipient" ON "bill_shares"("recipientId");

-- CreateIndex
CREATE INDEX "idx_share_status" ON "bill_shares"("status");

-- CreateIndex
CREATE INDEX "idx_request_bill" ON "bill_requests"("userBillId");

-- CreateIndex
CREATE INDEX "idx_request_recipient" ON "bill_requests"("recipientId");

-- CreateIndex
CREATE INDEX "idx_request_status" ON "bill_requests"("status");

-- CreateIndex
CREATE INDEX "idx_loan_bill" ON "bill_loans"("userBillId");

-- CreateIndex
CREATE INDEX "idx_loan_lender" ON "bill_loans"("lenderId");

-- CreateIndex
CREATE INDEX "idx_loan_borrower" ON "bill_loans"("borrowerId");

-- CreateIndex
CREATE INDEX "idx_loan_status" ON "bill_loans"("status");

-- CreateIndex
CREATE INDEX "idx_loan_due" ON "bill_loans"("dueDate");

-- CreateIndex
CREATE INDEX "idx_repayment_loan" ON "loan_repayments"("loanId");

-- CreateIndex
CREATE INDEX "idx_repayment_date" ON "loan_repayments"("repaidAt");

-- CreateIndex
CREATE UNIQUE INDEX "scheduled_bills_userBillId_key" ON "scheduled_bills"("userBillId");

-- CreateIndex
CREATE INDEX "idx_scheduled_next" ON "scheduled_bills"("nextRunDate");

-- CreateIndex
CREATE INDEX "idx_scheduled_active" ON "scheduled_bills"("isActive");

-- CreateIndex
CREATE INDEX "idx_reminder_bill" ON "bill_reminders"("userBillId");

-- CreateIndex
CREATE INDEX "idx_reminder_time" ON "bill_reminders"("remindAt");

-- CreateIndex
CREATE INDEX "idx_reminder_sent" ON "bill_reminders"("isSent");

-- CreateIndex
CREATE INDEX "idx_notif_user" ON "notifications"("userId");

-- CreateIndex
CREATE INDEX "idx_notif_read" ON "notifications"("isRead");

-- CreateIndex
CREATE INDEX "idx_notif_created" ON "notifications"("createdAt");

-- CreateIndex
CREATE INDEX "idx_conv_platform" ON "conversations"("userPlatformId");

-- CreateIndex
CREATE INDEX "idx_conv_active" ON "conversations"("isActive");

-- CreateIndex
CREATE INDEX "idx_conv_last" ON "conversations"("lastMessageAt");

-- CreateIndex
CREATE INDEX "idx_msg_conv" ON "messages"("conversationId");

-- CreateIndex
CREATE INDEX "idx_msg_created" ON "messages"("createdAt");

-- CreateIndex
CREATE INDEX "idx_msg_platform_id" ON "messages"("platformMessageId");

-- CreateIndex
CREATE INDEX "idx_msg_type" ON "messages"("messageType");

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
CREATE INDEX "bill_payment_provider_configs_isActive_priority_idx" ON "bill_payment_provider_configs"("isActive", "priority");

-- CreateIndex
CREATE INDEX "bill_payment_provider_configs_environment_idx" ON "bill_payment_provider_configs"("environment");

-- CreateIndex
CREATE UNIQUE INDEX "bill_payment_provider_configs_providerId_environment_key" ON "bill_payment_provider_configs"("providerId", "environment");

-- CreateIndex
CREATE UNIQUE INDEX "payment_providers_name_key" ON "payment_providers"("name");

-- CreateIndex
CREATE UNIQUE INDEX "payment_providers_slug_key" ON "payment_providers"("slug");

-- CreateIndex
CREATE INDEX "payment_providers_slug_idx" ON "payment_providers"("slug");

-- CreateIndex
CREATE INDEX "payment_providers_isActive_idx" ON "payment_providers"("isActive");

-- CreateIndex
CREATE INDEX "payment_provider_configs_providerId_idx" ON "payment_provider_configs"("providerId");

-- CreateIndex
CREATE INDEX "payment_provider_configs_isActive_priority_idx" ON "payment_provider_configs"("isActive", "priority");

-- CreateIndex
CREATE INDEX "payment_provider_configs_environment_idx" ON "payment_provider_configs"("environment");

-- CreateIndex
CREATE UNIQUE INDEX "payment_provider_configs_providerId_environment_key" ON "payment_provider_configs"("providerId", "environment");

-- CreateIndex
CREATE UNIQUE INDEX "channel_providers_title_key" ON "channel_providers"("title");

-- CreateIndex
CREATE UNIQUE INDEX "channel_providers_platform_key" ON "channel_providers"("platform");

-- CreateIndex
CREATE INDEX "channel_providers_platform_idx" ON "channel_providers"("platform");

-- CreateIndex
CREATE INDEX "channel_providers_isActive_idx" ON "channel_providers"("isActive");

-- CreateIndex
CREATE INDEX "channel_provider_configs_providerId_idx" ON "channel_provider_configs"("providerId");

-- CreateIndex
CREATE INDEX "channel_provider_configs_isActive_priority_idx" ON "channel_provider_configs"("isActive", "priority");

-- CreateIndex
CREATE INDEX "channel_provider_configs_environment_idx" ON "channel_provider_configs"("environment");

-- CreateIndex
CREATE UNIQUE INDEX "channel_provider_configs_providerId_environment_key" ON "channel_provider_configs"("providerId", "environment");

-- CreateIndex
CREATE INDEX "idx_rate_pair" ON "exchange_rates"("fromCurrency", "toCurrency");

-- CreateIndex
CREATE INDEX "idx_rate_time" ON "exchange_rates"("effectiveAt");

-- CreateIndex
CREATE UNIQUE INDEX "exchange_rates_fromCurrency_toCurrency_effectiveAt_key" ON "exchange_rates"("fromCurrency", "toCurrency", "effectiveAt");

-- CreateIndex
CREATE INDEX "webhook_logs_source_status_idx" ON "webhook_logs"("source", "status");

-- CreateIndex
CREATE INDEX "webhook_logs_transactionId_idx" ON "webhook_logs"("transactionId");

-- CreateIndex
CREATE INDEX "webhook_logs_createdAt_idx" ON "webhook_logs"("createdAt");

-- CreateIndex
CREATE INDEX "daily_limits_walletId_idx" ON "daily_limits"("walletId");

-- CreateIndex
CREATE INDEX "daily_limits_date_idx" ON "daily_limits"("date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_limits_walletId_date_key" ON "daily_limits"("walletId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_audience_key" ON "auth_sessions"("audience");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_accessToken_key" ON "auth_sessions"("accessToken");

-- CreateIndex
CREATE INDEX "auth_sessions_audience_idx" ON "auth_sessions"("audience");

-- CreateIndex
CREATE INDEX "auth_sessions_provider_idx" ON "auth_sessions"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_audience_accessToken_key" ON "auth_sessions"("audience", "accessToken");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_countryCode_fkey" FOREIGN KEY ("countryCode") REFERENCES "Country"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_platforms" ADD CONSTRAINT "user_platforms_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_platforms" ADD CONSTRAINT "user_platforms_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "channel_providers"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Country" ADD CONSTRAINT "Country_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Currency" ADD CONSTRAINT "Currency_paymentProviderId_fkey" FOREIGN KEY ("paymentProviderId") REFERENCES "payment_providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_transactions" ADD CONSTRAINT "ledger_transactions_walletCommandId_fkey" FOREIGN KEY ("walletCommandId") REFERENCES "wallet_commands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_transactions" ADD CONSTRAINT "ledger_transactions_reversesTransactionId_fkey" FOREIGN KEY ("reversesTransactionId") REFERENCES "ledger_transactions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "ledger_transactions" ADD CONSTRAINT "ledger_transactions_reversedByTransactionId_fkey" FOREIGN KEY ("reversedByTransactionId") REFERENCES "ledger_transactions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "ledger_transactions" ADD CONSTRAINT "ledger_transactions_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "ledger_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_debitWalletId_fkey" FOREIGN KEY ("debitWalletId") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_creditWalletId_fkey" FOREIGN KEY ("creditWalletId") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_paymentConfigId_fkey" FOREIGN KEY ("paymentConfigId") REFERENCES "payment_provider_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_channelConfigId_fkey" FOREIGN KEY ("channelConfigId") REFERENCES "channel_provider_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_commands" ADD CONSTRAINT "wallet_commands_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billers" ADD CONSTRAINT "billers_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billers" ADD CONSTRAINT "billers_countryCode_fkey" FOREIGN KEY ("countryCode") REFERENCES "Country"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billers" ADD CONSTRAINT "billers_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "bill_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bills" ADD CONSTRAINT "bills_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bills" ADD CONSTRAINT "bills_billerId_fkey" FOREIGN KEY ("billerId") REFERENCES "billers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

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
ALTER TABLE "beneficiaries" ADD CONSTRAINT "beneficiaries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "beneficiaries" ADD CONSTRAINT "beneficiaries_billerId_fkey" FOREIGN KEY ("billerId") REFERENCES "billers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bills" ADD CONSTRAINT "user_bills_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bills" ADD CONSTRAINT "user_bills_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bills" ADD CONSTRAINT "user_bills_billerId_fkey" FOREIGN KEY ("billerId") REFERENCES "billers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bills" ADD CONSTRAINT "user_bills_beneficiaryId_fkey" FOREIGN KEY ("beneficiaryId") REFERENCES "beneficiaries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_bills" ADD CONSTRAINT "user_bills_groupBillId_fkey" FOREIGN KEY ("groupBillId") REFERENCES "group_bills"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_bills" ADD CONSTRAINT "group_bills_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_bill_members" ADD CONSTRAINT "group_bill_members_groupBillId_fkey" FOREIGN KEY ("groupBillId") REFERENCES "group_bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_bill_members" ADD CONSTRAINT "group_bill_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_billPaymentConfigId_fkey" FOREIGN KEY ("billPaymentConfigId") REFERENCES "bill_payment_provider_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_userBillId_fkey" FOREIGN KEY ("userBillId") REFERENCES "user_bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "payment_methods"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_billerId_fkey" FOREIGN KEY ("billerId") REFERENCES "billers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_billId_fkey" FOREIGN KEY ("billId") REFERENCES "bills"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payments" ADD CONSTRAINT "bill_payments_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_methods" ADD CONSTRAINT "payment_methods_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_shares" ADD CONSTRAINT "bill_shares_userBillId_fkey" FOREIGN KEY ("userBillId") REFERENCES "user_bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_shares" ADD CONSTRAINT "bill_shares_sharerId_fkey" FOREIGN KEY ("sharerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_shares" ADD CONSTRAINT "bill_shares_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_requests" ADD CONSTRAINT "bill_requests_userBillId_fkey" FOREIGN KEY ("userBillId") REFERENCES "user_bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_requests" ADD CONSTRAINT "bill_requests_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_requests" ADD CONSTRAINT "bill_requests_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_loans" ADD CONSTRAINT "bill_loans_currencyCode_fkey" FOREIGN KEY ("currencyCode") REFERENCES "Currency"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_loans" ADD CONSTRAINT "bill_loans_userBillId_fkey" FOREIGN KEY ("userBillId") REFERENCES "user_bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_loans" ADD CONSTRAINT "bill_loans_lenderId_fkey" FOREIGN KEY ("lenderId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_loans" ADD CONSTRAINT "bill_loans_borrowerId_fkey" FOREIGN KEY ("borrowerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loan_repayments" ADD CONSTRAINT "loan_repayments_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "bill_loans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scheduled_bills" ADD CONSTRAINT "scheduled_bills_userBillId_fkey" FOREIGN KEY ("userBillId") REFERENCES "user_bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_reminders" ADD CONSTRAINT "bill_reminders_userBillId_fkey" FOREIGN KEY ("userBillId") REFERENCES "user_bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_userPlatformId_fkey" FOREIGN KEY ("userPlatformId") REFERENCES "user_platforms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_channelConfigId_fkey" FOREIGN KEY ("channelConfigId") REFERENCES "channel_provider_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_payment_provider_configs" ADD CONSTRAINT "bill_payment_provider_configs_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "bill_payment_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_provider_configs" ADD CONSTRAINT "payment_provider_configs_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "payment_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "channel_provider_configs" ADD CONSTRAINT "channel_provider_configs_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "channel_providers"("name") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_logs" ADD CONSTRAINT "webhook_logs_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_logs" ADD CONSTRAINT "webhook_logs_channelConfigId_fkey" FOREIGN KEY ("channelConfigId") REFERENCES "channel_provider_configs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
