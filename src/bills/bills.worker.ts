import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { BillService } from "./bills.service";

@Injectable()
export class BillWorker {
  private readonly logger = new Logger(BillWorker.name);
  private isRunning = false;

  constructor(private readonly billService: BillService) { }

  @Cron(CronExpression.EVERY_MINUTE)
  async reconcileRequest(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn("Bill reconciliation is already in progress");
      return;
    }

this.isRunning = true;
try {
  const paymentSummary = await this.billService.initReconciliation();
  if(paymentSummary.checked > 0) {
    this.logger.log(`Payment processed length = ${paymentSummary.checked}`)
  }
} catch(error) {
  this.logger.error("An error occurred trying to reconcile a bill")
} finally {
  this.isRunning = false;
}
  }
}