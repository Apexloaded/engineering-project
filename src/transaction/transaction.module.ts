import { Module } from '@nestjs/common';
import { TransactionService } from './services/transaction.service';
import { LedgerService } from './services/ledger.service';
import { TransactionController } from './transaction.controller';

@Module({
  controllers: [TransactionController],
  providers: [TransactionService, LedgerService],
  exports: [LedgerService],
})
export class TransactionModule {}
