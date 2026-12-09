import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { BillsModule } from './bills/bills.module';
import { AuthModule } from './auth/auth.module';
import { ProvidersModule } from './providers/providers.module';
import { SharedModule } from './shared/shared.module';
import { EnvModule } from './config/env.module';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.validator';
import { APP_GUARD } from '@nestjs/core';
import { JwtGuard, RolesGuard } from './shared/common/guards';
import { WalletModule } from './wallet/wallet.module';
import { TransactionModule } from './transaction/transaction.module';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'], // Point to external file,
      validate: validateEnv,
      ignoreEnvFile: false,
    }),
    BillsModule,
    AuthModule,
    ProvidersModule,
    SharedModule,
    EnvModule,
    WalletModule,
    TransactionModule,
    ScheduleModule.forRoot()
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
