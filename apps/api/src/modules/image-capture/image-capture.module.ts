import { Module } from '@nestjs/common';

import { StorageModule } from '../storage/storage.module';

import { ImageCaptureController } from './image-capture.controller';
import { ImageCaptureService } from './image-capture.service';

@Module({
  imports: [StorageModule],
  controllers: [ImageCaptureController],
  providers: [ImageCaptureService],
  exports: [ImageCaptureService],
})
export class ImageCaptureModule {}
