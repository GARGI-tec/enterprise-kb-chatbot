import { Test, TestingModule } from '@nestjs/testing';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { IngestionService } from './ingestion/ingestion.service';
import { SummarizationService } from './summarization/summarization.service';
import { PrismaService } from '../../core/prisma/prisma.service';

describe('DocumentsController', () => {
  let controller: DocumentsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentsController],
      providers: [
        {
          provide: DocumentsService,
          useValue: {
            findAll: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: IngestionService,
          useValue: {
            processDocument: jest.fn(),
          },
        },
        {
          provide: SummarizationService,
          useValue: {
            getSummary: jest.fn(),
            generateDocumentSummary: jest.fn(),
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

    controller = module.get<DocumentsController>(DocumentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
