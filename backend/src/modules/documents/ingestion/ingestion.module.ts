import { Module } from '@nestjs/common';
import { IngestionService } from './ingestion.service';
import { CoreModule } from '../../../core/core.module';

@Module({
  imports: [CoreModule],
  providers: [IngestionService],
  exports: [IngestionService],
})
export class IngestionModule {}
