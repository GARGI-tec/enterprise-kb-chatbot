import { Test, TestingModule } from '@nestjs/testing';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { PersonalizationService } from './personalization/personalization.service';
import { PrismaService } from '../../core/prisma/prisma.service';

describe('ChatController', () => {
  let controller: ChatController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [
        {
          provide: ChatService,
          useValue: {
            summarizeDocument: jest.fn(),
            getResponse: jest.fn(),
            streamResponse: jest.fn(),
          },
        },
        {
          provide: PersonalizationService,
          useValue: {
            getUserPreferences: jest.fn(),
            updateUserPreferences: jest.fn(),
            getConversationContext: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            organization: { findUnique: jest.fn() },
          },
        },
      ],
    }).compile();

    controller = module.get<ChatController>(ChatController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
