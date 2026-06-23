import { Module } from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';
import { CoreModule } from '../../core/core.module';
import { IngestionService } from './ingestion/ingestion.service';
import { IngestionModule } from './ingestion/ingestion.module';
import { SummarizationModule } from './summarization/summarization.module';
import { SummarizationService } from './summarization/summarization.service';

@Module({
  imports: [CoreModule, IngestionModule, SummarizationModule],
  providers: [DocumentsService, IngestionService, SummarizationService],
  controllers: [DocumentsController],
  exports: [DocumentsService, IngestionService, SummarizationService],
})
export class DocumentsModule {}
