import { Module } from '@nestjs/common';

import { ConnectivityTestsController } from './connectivity-tests.controller';
import { ConnectivityTestsService } from './connectivity-tests.service';

@Module({
  controllers: [ConnectivityTestsController],
  providers: [ConnectivityTestsService],
  exports: [ConnectivityTestsService],
})
export class ConnectivityTestsModule {}
