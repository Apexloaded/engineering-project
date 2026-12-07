import { Public } from '@/shared/common/decorators';
import { Body, Controller, Post } from '@nestjs/common';

@Public()
@Controller('kuda')
export class KudaWebhook {
  // This is a placeholder controller for Kuda webhook handling.
  // Implement webhook endpoints and logic as needed.

  @Public()
  @Post('webhook/listener')
  async handleWebhook(@Body() body: any) {
    // TODO: Implement webhook handling logic
    console.log('Received Kuda webhook:', body);
    return { status: 'ok' };
  }
}
