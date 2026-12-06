/*
  Warnings:

  - The values [auth,welcome,welcome_premium,billing,receipt,notification,support,transactional] on the enum `EmailTemplateCategory` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "EmailTemplateCategory_new" AS ENUM ('auth_email_verification', 'auth_password_reset', 'auth_2fa', 'auth_account_locked', 'welcome_user', 'welcome_user_premium', 'billing_invoice', 'billing_receipt', 'billing_payment_failed', 'billing_subscription', 'notification_alert', 'notification_activity', 'notification_update', 'support_ticket_created', 'support_ticket_resolved', 'support_help', 'transactional_confirm', 'transactional_alert');
ALTER TABLE "email_templates" ALTER COLUMN "category" TYPE "EmailTemplateCategory_new" USING ("category"::text::"EmailTemplateCategory_new");
ALTER TYPE "EmailTemplateCategory" RENAME TO "EmailTemplateCategory_old";
ALTER TYPE "EmailTemplateCategory_new" RENAME TO "EmailTemplateCategory";
DROP TYPE "public"."EmailTemplateCategory_old";
COMMIT;
