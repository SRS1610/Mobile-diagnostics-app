import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import configuration from './config/configuration';
import { validate } from './config/validation';
import { PrismaModule } from './database/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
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
    // Remaining feature modules are registered here as they're built out
    // batch by batch (devices, diagnostics, cosmetic pipeline, reports,
    // etc.) — see README for the build order.
  ],
})
export class AppModule {}
