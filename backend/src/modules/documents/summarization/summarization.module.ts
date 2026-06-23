import { Module } from '@nestjs/common';
import { SummarizationService } from './summarization.service';
import { CoreModule } from '../../../core/core.module';

@Module({
  imports: [CoreModule],
  providers: [SummarizationService],
  exports: [SummarizationService],
})
export class SummarizationModule {}
