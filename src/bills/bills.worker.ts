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
        if(this.isRunning) {
            this.logger.warn("This bill reconciliation worker is already running");
            return;
        }

        this.isRunning = true;
        try {
            const billSummary = await this.billService.initReconciliation();
            if(billSummary.checked > 0) {
                this.logger.log(JSON.stringify(billSummary))
            }
        } catch(error) {
            this.logger.error("Error occurred, please investigate")
        } finally {
            this.isRunning = false;
        }
    }
}