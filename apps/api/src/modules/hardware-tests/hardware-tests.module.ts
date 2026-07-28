import { Module } from '@nestjs/common';

import { HardwareTestsController } from './hardware-tests.controller';
import { HardwareTestsService } from './hardware-tests.service';

@Module({
  controllers: [HardwareTestsController],
  providers: [HardwareTestsService],
  exports: [HardwareTestsService],
})
export class HardwareTestsModule {}
