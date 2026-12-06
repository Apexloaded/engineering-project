import { Module } from '@nestjs/common';
import { BillService } from './bills.service';
import { BillsController } from './bills.controller';
import { SafeHavenModule } from '@/providers/safe-haven/safe-haven.module';
import { WalletModule } from '@/wallet/wallet.module';
import { ProvidersModule } from '@/providers/providers.module';

@Module({
  imports: [WalletModule, SafeHavenModule, ProvidersModule],
  controllers: [BillsController],
  providers: [BillService],
})
export class BillsModule {}
