import { Module } from '@nestjs/common';

import { SensorTestsController } from './sensor-tests.controller';
import { SensorTestsService } from './sensor-tests.service';

@Module({
  controllers: [SensorTestsController],
  providers: [SensorTestsService],
  exports: [SensorTestsService],
})
export class SensorTestsModule {}
