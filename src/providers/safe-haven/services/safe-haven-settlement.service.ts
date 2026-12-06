import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { BankAccountPurpose } from '@/generated/prisma/enums';
import { PrismaService } from '@/shared/database/prisma';
import { SAFE_HAVEN, type SafeHavenConfig } from '../safe-haven.provider';

/**
 * Resolves the default settlement account
 */
@Injectable()
export class SafeHavenSettlementService {
  constructor(
    @Inject(SAFE_HAVEN) private readonly safeHaven: SafeHavenConfig,
    private readonly prisma: PrismaService,
  ) {}

  async getDefaultSettlementAccount() {
    const bankAccount = await this.prisma.bankAccount.findFirst({
      where: {
        providerId: this.safeHaven.config.providerId,
        isDefault: true,
        isActive: true,
        purpose: BankAccountPurpose.SETTLEMENT,
        environment: this.safeHaven.config.environment,
      },
    });

    if (!bankAccount) {
      throw new InternalServerErrorException(
        'No active settlement account found for Safe Haven',
      );
    }

    return bankAccount;
  }
}
