import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import {
  KudaHttpService,
  KudaClientService,
  KudaAuthService,
  KudaService,
} from './services';
import { KudaProvider } from './kuda.provider';
import { KudaWebhook } from './kuda.webhook';

@Module({
  imports: [HttpModule],
  controllers: [KudaWebhook],
  providers: [
    KudaProvider,
    KudaClientService,
    KudaHttpService,
    KudaAuthService,
    KudaService
  ],
  exports: [
    KudaHttpService,
    KudaAuthService,
    KudaClientService,
    KudaProvider,
    KudaService,
  ],
})
export class KudaModule {}
