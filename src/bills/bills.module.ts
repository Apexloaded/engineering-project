import { Module } from '@nestjs/common';
import { BillService } from './bills.service';
import { BillsController } from './bills.controller';
import { SafeHavenModule } from '@/providers/safe-haven/safe-haven.module';
import { WalletModule } from '@/wallet/wallet.module';

@Module({
  imports: [WalletModule, SafeHavenModule],
  controllers: [BillsController],
  providers: [BillService],
})
export class BillsModule {}
