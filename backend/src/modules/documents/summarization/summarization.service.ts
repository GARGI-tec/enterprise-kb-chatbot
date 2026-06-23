import { Injectable, Logger } from '@nestjs/common';
import { ChatGroq } from '@langchain/groq';
import { PrismaService } from '../../../core/prisma/prisma.service';

@Injectable()
export class SummarizationService {
  private readonly logger = new Logger(SummarizationService.name);
  private model: ChatGroq | null = null;

  constructor(private prisma: PrismaService) {
    const groqKey = process.env.GROQ_API_KEY;
    const groqModel = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

    if (groqKey) {
      this.model = new ChatGroq({
        apiKey: groqKey,
        model: groqModel,
        temperature: 0.3,
        maxTokens: 512,
        topP: 1,
      });
    }
  }

  async summarizeText(
    text: string,
    summaryType: 'brief' | 'comprehensive' = 'comprehensive',
  ): Promise<string> {
    if (!this.model) {
      throw new Error('Groq model not configured (GROQ_API_KEY missing)');
    }

    const lengthGuide =
      summaryType === 'brief'
        ? 'Provide a concise 2-3 sentence summary'
        : 'Provide a comprehensive summary highlighting key points, main arguments, and critical information';

    const summaryPrompt = `You are a document summarization expert. ${lengthGuide} of the following text.

Text:
${text}

Return the summary in clean, user-friendly markdown format with clear sections and bullet points.

Format requirements:
- Start with a short heading like "Summary".
- Include a brief overview paragraph.
- Include a bulleted list of key takeaways.
- Keep each bullet concise and readable.
- Do not include a preamble about formatting.

Summary:`;

    try {
      const response = await this.model.invoke([['user', summaryPrompt]]);
      return response.content as string;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Summarization failed: ${message}`);
      throw error;
    }
  }

  async generateDocumentSummary(documentId: string): Promise<string> {
    const doc = await this.prisma.document.findUnique({
      where: { id: documentId },
      include: { chunks: { take: 20 } }, // Get more chunks for better summarization
    });

    if (!doc) {
      throw new Error(`Document not found: ${documentId}`);
    }

    if (!doc.chunks || doc.chunks.length === 0) {
      throw new Error(`No content chunks found for document: ${documentId}`);
    }

    // Combine chunks for summarization
    const combinedText = doc.chunks.map((c) => c.textContent).join('\n\n');
    const summary = await this.summarizeText(combinedText, 'comprehensive');

    // Store summary in document
    await this.prisma.document.update({
      where: { id: documentId },
      data: { summary },
    });

    this.logger.log(`Summary generated for document: ${documentId}`);
    return summary;
  }

  async getSummary(documentId: string): Promise<string> {
    const doc = await this.prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!doc) {
      throw new Error(`Document not found: ${documentId}`);
    }

    return doc.summary || 'No summary available';
  }
}
