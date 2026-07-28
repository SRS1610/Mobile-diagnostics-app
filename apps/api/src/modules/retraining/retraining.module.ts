import { Module } from '@nestjs/common';

import { RetrainingController } from './retraining.controller';
import { RetrainingService } from './retraining.service';

@Module({
  controllers: [RetrainingController],
  providers: [RetrainingService],
  exports: [RetrainingService],
})
export class RetrainingModule {}
