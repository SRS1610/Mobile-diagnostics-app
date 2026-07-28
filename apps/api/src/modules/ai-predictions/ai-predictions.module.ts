import { Module } from '@nestjs/common';

import { CosmeticInspectionsModule } from '../cosmetic-inspections/cosmetic-inspections.module';
import { GradingModule } from '../grading/grading.module';
import { OrganizationsModule } from '../organizations/organizations.module';

import { AIPredictionsService, HttpCvInferenceClient } from './ai-predictions.service';
import { CV_INFERENCE_CLIENT } from './interfaces/ai-prediction.interface';

@Module({
  imports: [CosmeticInspectionsModule, GradingModule, OrganizationsModule],
  providers: [
    AIPredictionsService,
    { provide: CV_INFERENCE_CLIENT, useClass: HttpCvInferenceClient },
  ],
  exports: [AIPredictionsService],
})
export class AIPredictionsModule {}
