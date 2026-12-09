import { Module } from '@nestjs/common';
import { BillService } from './bills.service';
import { BillsController } from './bills.controller';
import { SafeHavenModule } from '@/providers/safe-haven/safe-haven.module';
import { WalletModule } from '@/wallet/wallet.module';
import { ProvidersModule } from '@/providers/providers.module';
import { KudaModule } from '@/providers/kuda/kuda.module';
import { BillWorker } from './bills.worker';

@Module({
  imports: [WalletModule, SafeHavenModule, KudaModule, ProvidersModule],
  controllers: [BillsController],
  providers: [BillService, BillWorker],
})
export class BillsModule { }
