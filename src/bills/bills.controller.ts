import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { BillService } from './bills.service';
import { RequestUser, Roles } from '@/shared/common/decorators';
import { type AuthUser } from '@/shared/interfaces';
import { ListBillersDto } from './dto/list-bills.dto';
import { PurchaseBillDto } from './dto/purchase-bill.dto';
import { Role } from '@/generated/prisma/enums';
import { ProviderSyncService } from '@/providers/provider-sync.service';

@Controller('bills')
export class BillsController {
  constructor(
    private readonly billService: BillService,
    private readonly syncService: ProviderSyncService,
  ) {}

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

  @Roles(Role.ADMIN)
  @Post('sync/:providerId')
  syncProvider(@Param('providerId') providerId: string) {
    return this.syncService.syncProvider({ providerId });
  }
}
