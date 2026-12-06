import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { SafeHavenProvider } from './safe-haven.provider';
import { JwtModule } from '@nestjs/jwt';
import {
  SafeHavenAuthService,
  SafeHavenHttpService,
  SafeHavenService,
  SafeHavenClientService,
  SafeHavenSettlementService,
} from './services';

@Module({
  imports: [HttpModule, JwtModule.register({})],
  providers: [
    SafeHavenProvider,
    SafeHavenAuthService,
    SafeHavenService,
    SafeHavenHttpService,
    SafeHavenSettlementService,
    SafeHavenClientService,
  ],
  exports: [SafeHavenProvider, SafeHavenService, SafeHavenSettlementService],
})
export class SafeHavenModule {}
