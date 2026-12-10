import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";

@Injectable()
export class BillWorker {
  private readonly logger = new Logger(BillWorker.name);

  @Cron(CronExpression.EVERY_MINUTE)
  async reconcileRequest(): Promise<void> {

  }
}