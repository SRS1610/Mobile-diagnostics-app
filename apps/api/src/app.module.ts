import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import configuration from './config/configuration';
import { validate } from './config/validation';
import { PrismaModule } from './database/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { DeviceModelsModule } from './modules/device-models/device-models.module';
import { DevicesModule } from './modules/devices/devices.module';
import { DiagnosticSessionsModule } from './modules/diagnostic-sessions/diagnostic-sessions.module';
import { MembershipsModule } from './modules/memberships/memberships.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate,
    }),
    PrismaModule,
    AuthModule,
    OrganizationsModule,
    MembershipsModule,
    DeviceModelsModule,
    DevicesModule,
    DiagnosticSessionsModule,
    // Remaining feature modules are registered here as they're built out
    // batch by batch (hardware/button/sensor/connectivity tests, cosmetic
    // pipeline, reports, etc.) — see README for the build order.
  ],
})
export class AppModule {}
