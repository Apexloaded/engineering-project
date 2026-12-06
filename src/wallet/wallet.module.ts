import { Module } from '@nestjs/common';
import { WalletService } from './services/wallet.service';
import { WalletController } from './wallet.controller';
import { SystemWalletService } from './services/system-wallet.service';
import { TransactionModule } from '@/transaction/transaction.module';

@Module({
  imports: [TransactionModule],
  controllers: [WalletController],
  providers: [WalletService, SystemWalletService],
  exports: [WalletService],
})
export class WalletModule {}
