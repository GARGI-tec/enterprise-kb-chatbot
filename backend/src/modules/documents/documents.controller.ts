import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
  InternalServerErrorException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { memoryStorage } from 'multer';
import { createClient } from '@supabase/supabase-js';
import { DocumentsService } from './documents.service';
import { IngestionService } from './ingestion/ingestion.service';
import { SummarizationService } from './summarization/summarization.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthenticatedUser } from '../../common/types/express';

@Controller('documents')
export class DocumentsController {
  constructor(
    private readonly documentsService: DocumentsService,
    private readonly ingestionService: IngestionService,
    private readonly summarizationService: SummarizationService,
  ) {}

  @UseGuards(AuthGuard, TenantGuard)
  @Get()
  async findAll(@Request() req: { organizationId?: string }) {
    const organizationId = req.organizationId;
    if (!organizationId) {
      throw new InternalServerErrorException('Organization ID missing');
    }
    return this.documentsService.findAll(organizationId);
  }

  @UseGuards(AuthGuard, TenantGuard)
  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @Request() req: { organizationId?: string },
  ) {
    const organizationId = req.organizationId;
    if (!organizationId) {
      throw new InternalServerErrorException('Organization ID missing');
    }
    return this.documentsService.findOne(id, organizationId);
  }

  @UseGuards(AuthGuard, TenantGuard)
  @Get(':id/summary')
  async getSummary(
    @Param('id') id: string,
    @Request() req: { organizationId?: string },
  ) {
    const organizationId = req.organizationId;
    if (!organizationId) {
      throw new InternalServerErrorException('Organization ID missing');
    }
    await this.documentsService.findOne(id, organizationId);
    return this.summarizationService.getSummary(id);
  }

  @UseGuards(AuthGuard, TenantGuard)
  @Post(':id/summarize')
  async createSummary(
    @Param('id') id: string,
    @Request() req: { organizationId?: string },
  ) {
    const organizationId = req.organizationId;
    if (!organizationId) {
      throw new InternalServerErrorException('Organization ID missing');
    }
    await this.documentsService.findOne(id, organizationId);
    const summary = await this.summarizationService.generateDocumentSummary(id);
    return { documentId: id, summary };
  }

  @UseGuards(AuthGuard, TenantGuard)
  @Post()
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async create(
    @UploadedFile() file: Express.Multer.File,
    @Request() req: { organizationId?: string; user?: AuthenticatedUser },
  ) {
    const organizationId = req.organizationId;
    if (!organizationId) {
      throw new InternalServerErrorException('Organization ID missing');
    }
    const userId = req.user?.id;
    if (!userId) {
      throw new InternalServerErrorException('User ID missing');
    }

    if (!file || !file.buffer) {
      throw new InternalServerErrorException('File upload failed');
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      throw new InternalServerErrorException('Supabase storage not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
    const extension = file.originalname.split('.').pop() || 'bin';
    const storagePath = `uploads/${organizationId}/${randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(process.env.S3_BUCKET || '')
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (uploadError) {
      throw new InternalServerErrorException(
        `Failed to upload file to storage: ${uploadError.message}`,
      );
    }

    const doc = await this.documentsService.create(
      {
        filename: file.originalname,
        filePath: storagePath,
      },
      organizationId,
      userId,
    );

    // Trigger ingestion asynchronously
    this.ingestionService.processDocument(doc.id, storagePath).catch((err) => {
      console.error(`Ingestion failed for doc ${doc.id}:`, err);
    });

    return doc;
  }

  @UseGuards(AuthGuard, TenantGuard)
  @Delete(':id')
  async remove(
    @Param('id') id: string,
    @Request() req: { organizationId?: string },
  ) {
    const organizationId = req.organizationId;
    if (!organizationId) {
      throw new InternalServerErrorException('Organization ID missing');
    }
    return this.documentsService.delete(id, organizationId);
  }
}
