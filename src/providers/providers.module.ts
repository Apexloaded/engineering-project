import { Module } from '@nestjs/common';
import { ProviderSyncService } from './provider-sync.service';
import { SafeHavenModule } from './safe-haven/safe-haven.module';
import { KudaModule } from './kuda/kuda.module';

@Module({
  imports: [SafeHavenModule, KudaModule],
  providers: [ProviderSyncService],
  exports: [ProviderSyncService],
})
export class ProvidersModule {}
