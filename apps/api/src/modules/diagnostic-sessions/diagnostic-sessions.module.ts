import { Module } from '@nestjs/common';

import { DiagnosticSessionsController } from './diagnostic-sessions.controller';
import { DiagnosticSessionsService } from './diagnostic-sessions.service';

@Module({
  controllers: [DiagnosticSessionsController],
  providers: [DiagnosticSessionsService],
  exports: [DiagnosticSessionsService],
})
export class DiagnosticSessionsModule {}
