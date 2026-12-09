import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { BillService } from "./bills.service";

@Injectable()
export class BillWorker {
  private readonly logger = new Logger(BillWorker.name);

  constructor(private readonly billService: BillService) { }

  @Cron(CronExpression.EVERY_MINUTE)
  async reconcileRequest(): Promise<void> {

  }
}