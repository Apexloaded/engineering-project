import { Account, SystemWallet } from '@/generated/prisma/client';
import { ExternalProvider, SystemWalletType } from '@/generated/prisma/enums';
import { PrismaService } from '@/shared/database/prisma';
import { BadRequestException, Injectable } from '@nestjs/common';

@Injectable()
export class SystemWalletService {
  constructor(private prisma: PrismaService) {}

  async getWallet(
    type: SystemWalletType,
    currencyCode: string,
    provider?: ExternalProvider,
  ): Promise<SystemWallet & { account: Account }> {
    const wallet = await this.prisma.systemWallet.findFirst({
      where: {
        type,
        currencyCode,
        provider,
      },
      include: { account: true },
    });

    if (!wallet) {
      throw new BadRequestException(
        `System wallet not found: ${type} ${currencyCode}`,
      );
    }

    return wallet;
  }
}
