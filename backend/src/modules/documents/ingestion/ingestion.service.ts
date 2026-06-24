import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { HuggingFaceInferenceEmbeddings } from '@langchain/community/embeddings/hf';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import mammoth from 'mammoth';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import fs from 'fs/promises';
import fsSync from 'fs';
import { randomUUID } from 'crypto';
import { ChatGroq } from '@langchain/groq';

interface SupabaseFile {
  arrayBuffer(): Promise<ArrayBuffer>;
}

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);
  private embeddings: HuggingFaceInferenceEmbeddings | null = null;
  private supabase: SupabaseClient | null = null;
  private s3Bucket: string | null = null;
  private groqModel: ChatGroq | null = null;

  constructor(private prisma: PrismaService) {
    const hfToken = process.env.HUGGINGFACEHUB_API_TOKEN;
    if (hfToken) {
      this.embeddings = new HuggingFaceInferenceEmbeddings({
        apiKey: hfToken,
        model: 'sentence-transformers/all-MiniLM-L6-v2',
      });
    } else {
      this.logger.warn(
        'HUGGINGFACEHUB_API_TOKEN not set — embedding generation will fail if used',
      );
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (supabaseUrl && supabaseServiceRoleKey) {
      this.supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
        realtime: { params: { eventsPerSecond: 0 } },
      });
    } else {
      this.logger.error(
        'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variable is missing',
      );
    }

    this.s3Bucket = process.env.S3_BUCKET ?? null;
    if (!this.s3Bucket) {
      this.logger.error('S3_BUCKET environment variable is missing');
    }

    const groqKey = process.env.GROQ_API_KEY;
    const groqModelName = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';
    if (groqKey) {
      this.groqModel = new ChatGroq({
        apiKey: groqKey,
        model: groqModelName,
        temperature: 0.3,
        maxTokens: 512,
      });
    }
  }

  async processDocument(documentId: string, filePath: string) {
    this.logger.log(`Starting ingestion for document: ${documentId}`);

    try {
      // 1. Text Extraction from Supabase Storage
      const text = await this.extractText(filePath);

      // 2. Chunking
      const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
      });
      const chunks = await splitter.splitText(text);

      // 3. Embedding Generation
      if (!this.embeddings) {
        throw new Error(
          'Hugging Face embeddings not configured (HUGGINGFACEHUB_API_TOKEN missing)',
        );
      }
      const embeddings = await this.embeddings.embedDocuments(chunks);

      // 4. Vector Storage
      await this.prisma.$transaction(async (tx) => {
        // Update document status to INDEXED
        await tx.document.update({
          where: { id: documentId },
          data: { status: 'INDEXED' },
        });

        // Store chunks with embeddings using parameterized raw SQL for pgvector support.
        for (let i = 0; i < chunks.length; i++) {
          const chunk = chunks[i];
          const embeddingVector = `[${embeddings[i].join(',')}]`;
          const pageNumber = Math.floor(i / 5) + 1;
          const chunkId = randomUUID();

          await tx.$executeRaw`
            INSERT INTO "DocumentChunk" ("id", "documentId", "textContent", "embedding", "pageNumber")
            VALUES (${chunkId}, ${documentId}, ${chunk}, ${embeddingVector}::vector, ${pageNumber})
          `;
        }
      });

      this.logger.log(`Successfully indexed document: ${documentId}`);

      // 5. Generate summary asynchronously
      this.generateSummaryAsync(documentId, text).catch((err) => {
        const message = err instanceof Error ? err.message : String(err);
        this.logger.warn(
          `Failed to generate summary for document ${documentId}: ${message}`,
        );
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Ingestion failed for ${documentId}: ${message}`);
      await this.prisma.document.update({
        where: { id: documentId },
        data: { status: 'ERROR' },
      });
    }
  }

  private async generateSummaryAsync(
    documentId: string,
    text: string,
  ): Promise<void> {
    if (!this.groqModel) {
      this.logger.warn(
        'Groq model not configured, skipping summary generation',
      );
      return;
    }

    try {
      const summaryPrompt = `You are a document summarization expert. Provide a comprehensive yet concise summary of the following text, highlighting key takeaways and main arguments.

Return the summary in clean, user-friendly markdown format with clear sections and bullet points.

Format requirements:
- Start with a heading like "Summary" or "Document Summary".
- Include a short overview paragraph.
- Include a bulleted list of key takeaways.
- Keep each bullet concise and readable.
- Do not include any explanation about formatting.

Text:
${text.substring(0, 3000)}`;

      const response = await this.groqModel.invoke([['user', summaryPrompt]]);
      const summary = response.content as string;

      await this.prisma.document.update({
        where: { id: documentId },
        data: { summary },
      });

      this.logger.log(`Generated summary for document: ${documentId}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Summary generation failed for ${documentId}: ${message}`,
      );
    }
  }

  public async extractText(filePath: string): Promise<string> {
    try {
      // Download the file from Supabase Storage bucket
      if (!this.s3Bucket) throw new Error('S3_BUCKET is not configured');
      if (!this.supabase)
        throw new Error(
          'Supabase client not initialized. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.',
        );

      let buffer: Buffer | null = null;

      // Try Supabase download first (production flow)
      try {
        const { data, error } = await this.supabase.storage
          .from(this.s3Bucket)
          .download(filePath);

        if (error) throw error;
        if (data) {
          const arrayBuffer = await (data as SupabaseFile).arrayBuffer();
          buffer = Buffer.from(arrayBuffer);
        }
      } catch (supabaseErr) {
        this.logger.warn(
          `Supabase download failed for ${filePath}, falling back to local filesystem: ${
            supabaseErr instanceof Error ? supabaseErr.message : String(supabaseErr)
          }`,
        );
      }

      // If Supabase download didn't provide a buffer, try local filesystem path
      if (!buffer) {
        // If path looks absolute or file exists locally, read it
        try {
          if (fsSync.existsSync(filePath)) {
            buffer = await fs.readFile(filePath);
          } else {
            throw new Error('File not found in Supabase and local filesystem');
          }
        } catch (fsErr) {
          throw fsErr;
        }
      }
      const extension = filePath.split('.').pop()?.toLowerCase();

      if (extension === 'pdf') {
        // pdf-parse accepts a Buffer and returns either a function export
        // or an object exposing PDFParse. Support both shapes.
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const pdfParseMod = await import('pdf-parse');
        const pdfParseFn = (pdfParseMod as any).default ?? pdfParseMod;

        if (typeof pdfParseFn === 'function') {
          const textResult = await pdfParseFn(buffer);
          return (textResult.text as string) || String(textResult);
        }

        if (pdfParseFn && typeof pdfParseFn.PDFParse === 'function') {
          const parser = new pdfParseFn.PDFParse({ data: buffer });
          const result = await parser.getText();
          return (result?.text as string) || String(result);
        }

        throw new Error('Unsupported pdf-parse export shape');
      } else if (extension === 'docx') {
        const { value } = await mammoth.extractRawText({ buffer });
        return value;
      } else if (extension === 'txt') {
        return buffer.toString('utf-8');
      } else {
        throw new Error(
          `Unsupported file extension: .${extension}. Only .pdf, .docx, and .txt are supported.`,
        );
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Extraction failed for ${filePath}: ${message}`);
      throw error;
    }
  }
}
