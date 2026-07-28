import { Module } from '@nestjs/common';

import { ButtonTestsController } from './button-tests.controller';
import { ButtonTestsService } from './button-tests.service';

@Module({
  controllers: [ButtonTestsController],
  providers: [ButtonTestsService],
  exports: [ButtonTestsService],
})
export class ButtonTestsModule {}
