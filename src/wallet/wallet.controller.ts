import { Body, Controller, Get, Post } from '@nestjs/common';
import { WalletService } from './services/wallet.service';
import { RequestUser, Roles } from '@/shared/common/decorators';
import { Role } from '@/generated/prisma/enums';
import { CreditWalletDto } from './dto/credit-wallet.dto';

@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Roles(Role.ADMIN)
  @Post('credit')
  async creditWallet(@Body() dto: CreditWalletDto) {
    return this.walletService.credit(dto);
  }

  @Get('')
  async getWallet(@RequestUser('id') userId: string) {
    return this.walletService.getWallets(userId);
  }
}
