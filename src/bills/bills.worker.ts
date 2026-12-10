import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { BillService } from "./bills.service";

@Injectable()
export class BillWorker {
  private readonly logger = new Logger(BillWorker.name);
  private isRunning = false;

  constructor(private readonly billService: BillService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async reconcileRequest(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn("Reconciliation in progress already");
      return;
    }

    this.isRunning = true;
    try {
        const paymentSummary = await this.billService.initReconciliation();
        if(paymentSummary.checked > 0) {
          this.logger.log(`
            Bill reconciliation cycle: 
            Payment = ${paymentSummary.checked}
            `)
        }
    }catch(error) {
      this.logger.error("Error occurred while processing request");

    }finally {
      this.isRunning = false;
    }
  }
}