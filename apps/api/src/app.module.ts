import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import configuration from './config/configuration';
import { validate } from './config/validation';
import { PrismaModule } from './database/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate,
    }),
    PrismaModule,
    // Feature modules are registered here as they're built out batch by
    // batch (auth, organizations, devices, diagnostics, cosmetic pipeline,
    // reports, etc.) — see README for the build order.
  ],
})
export class AppModule {}
