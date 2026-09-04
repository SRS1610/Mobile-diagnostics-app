import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import configuration from './config/configuration';
import { validate } from './config/validation';
import { PrismaModule } from './database/prisma.module';
import { AIPredictionsModule } from './modules/ai-predictions/ai-predictions.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { AuthModule } from './modules/auth/auth.module';
import { ButtonTestsModule } from './modules/button-tests/button-tests.module';
import { CommentsModule } from './modules/comments/comments.module';
import { ConnectivityTestsModule } from './modules/connectivity-tests/connectivity-tests.module';
import { CosmeticInspectionsModule } from './modules/cosmetic-inspections/cosmetic-inspections.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DeviceModelsModule } from './modules/device-models/device-models.module';
import { DevicesModule } from './modules/devices/devices.module';
import { DiagnosticSessionsModule } from './modules/diagnostic-sessions/diagnostic-sessions.module';
import { GradingModule } from './modules/grading/grading.module';
import { HardwareTestsModule } from './modules/hardware-tests/hardware-tests.module';
import { ImageCaptureModule } from './modules/image-capture/image-capture.module';
import { MembershipsModule } from './modules/memberships/memberships.module';
import { ModelVersionsModule } from './modules/model-versions/model-versions.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { ReportsModule } from './modules/reports/reports.module';
import { RetrainingModule } from './modules/retraining/retraining.module';
import { ReviewerFeedbackModule } from './modules/reviewer-feedback/reviewer-feedback.module';
import { SensorTestsModule } from './modules/sensor-tests/sensor-tests.module';
import { StorageModule } from './modules/storage/storage.module';
import { SupabaseModule } from './modules/supabase/supabase.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate,
    }),
    PrismaModule,
    SupabaseModule,
    AuthModule,
    OrganizationsModule,
    MembershipsModule,
    DeviceModelsModule,
    DevicesModule,
    DiagnosticSessionsModule,
    HardwareTestsModule,
    ButtonTestsModule,
    SensorTestsModule,
    ConnectivityTestsModule,
    StorageModule,
    ImageCaptureModule,
    GradingModule,
    CosmeticInspectionsModule,
    ModelVersionsModule,
    AIPredictionsModule,
    ReviewerFeedbackModule,
    RetrainingModule,
    ReportsModule,
    AuditLogsModule,
    CommentsModule,
    DashboardModule,
  ],
})
export class AppModule {}
