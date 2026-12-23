import { Public } from './auth/decorators';
import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Public()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
  @Get('health-test')
  getHealthTest(): string {
    return this.appService.getHealthTest();
  }
}
