import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { CoreModule } from '../../core/core.module';
// import { DocumentsModule } from '../documents/documents.module';  // Disabled: Supabase Realtime WebSocket issue
import { PersonalizationModule } from './personalization/personalization.module';
import { PersonalizationService } from './personalization/personalization.service';

@Module({
  imports: [CoreModule, /* DocumentsModule, */ PersonalizationModule],
  providers: [ChatService, PersonalizationService],
  controllers: [ChatController],
})
export class ChatModule {}
