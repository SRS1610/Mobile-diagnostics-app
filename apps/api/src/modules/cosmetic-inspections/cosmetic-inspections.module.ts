import { Module } from '@nestjs/common';

import { GradingModule } from '../grading/grading.module';

import { CosmeticInspectionsController } from './cosmetic-inspections.controller';
import { CosmeticInspectionsService } from './cosmetic-inspections.service';

@Module({
  imports: [GradingModule],
  controllers: [CosmeticInspectionsController],
  providers: [CosmeticInspectionsService],
  exports: [CosmeticInspectionsService],
})
export class CosmeticInspectionsModule {}
