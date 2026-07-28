import { Module } from '@nestjs/common';

import { ModelVersionsController } from './model-versions.controller';
import { ModelVersionsService } from './model-versions.service';

@Module({
  controllers: [ModelVersionsController],
  providers: [ModelVersionsService],
  exports: [ModelVersionsService],
})
export class ModelVersionsModule {}
