import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { IngestionService } from '../documents/ingestion/ingestion.service';
import { PersonalizationService } from './personalization/personalization.service';

describe('ChatService', () => {
  let service: ChatService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: PrismaService,
          useValue: {
            document: { findUnique: jest.fn() },
            chatMessage: { findMany: jest.fn(), create: jest.fn() },
            organization: { upsert: jest.fn() },
            user: { upsert: jest.fn() },
            chatSession: { findUnique: jest.fn(), create: jest.fn() },
            $queryRaw: jest.fn(),
            $transaction: jest.fn((cb) =>
              cb({
                document: { update: jest.fn() },
              }),
            ),
          },
        },
        {
          provide: IngestionService,
          useValue: {
            extractText: jest.fn(),
          },
        },
        {
          provide: PersonalizationService,
          useValue: {
            buildPersonalizedSystemPrompt: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
