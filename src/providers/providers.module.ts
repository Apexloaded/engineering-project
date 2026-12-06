import { Module } from '@nestjs/common';
import { ProviderSyncService } from './provider-sync.service';
import { SafeHavenModule } from './safe-haven/safe-haven.module';

@Module({
  providers: [ProviderSyncService],
  imports: [SafeHavenModule],
  exports: [ProviderSyncService],
})
export class ProvidersModule {}
