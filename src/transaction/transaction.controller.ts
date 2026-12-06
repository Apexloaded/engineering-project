import { Controller, Get } from '@nestjs/common';
import { TransactionService } from './services/transaction.service';
import { RequestUserId } from '@/shared/common/decorators';

@Controller('transaction')
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Get('list/all')
  findAll(@RequestUserId() userId: string) {
    return this.transactionService.getUserTransactions(userId);
  }
}
