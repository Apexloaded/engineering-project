import { Module } from '@nestjs/common';
import { ProvidersService } from './providers.service';
import { SafeHavenModule } from './safe-haven/safe-haven.module';

@Module({
  providers: [ProvidersService],
  imports: [SafeHavenModule],
})

export class ProvidersModule {}
