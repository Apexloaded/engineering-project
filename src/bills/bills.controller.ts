import {
  Body,
  Controller,
  Get,
  Post,
  Query,
} from '@nestjs/common';
import { BillService } from './bills.service';
import { RequestUser } from '@/shared/common/decorators';
import { type AuthUser } from '@/shared/interfaces';
import { ListBillersDto } from './dto/list-bills.dto';
import { PurchaseBillDto } from './dto/purchase-bill.dto';

@Controller('bills')
export class BillsController {
  constructor(private readonly billService: BillService) {}

  @Get('categories')
  listCategories(@RequestUser() authUser: AuthUser) {
    return this.billService.getCategories(authUser);
  }

  @Get('billers')
  listBillers(@Query() dto: ListBillersDto) {
    return this.billService.listBillers(dto);
  }

  @Post('process')
  purchaseBill(
    @RequestUser() authUser: AuthUser,
    @Body() dto: PurchaseBillDto,
  ) {
    return this.billService.purchaseBill(authUser.id, dto);
  }
}
