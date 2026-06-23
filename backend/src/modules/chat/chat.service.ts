import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { HuggingFaceInferenceEmbeddings } from '@langchain/community/embeddings/hf';
import { ChatGroq } from '@langchain/groq';
import { IngestionService } from '../documents/ingestion/ingestion.service';
import { PersonalizationService } from './personalization/personalization.service';

interface ContextChunk {
  textContent: string;
  documentId: string;
}

export interface SuggestedDocument {
  documentId: string;
  excerpt: string;
  rank: number;
}

export interface ChatResponse {
  answer: string;
  sources: string[];
  sessionId: string;
  suggestedDocuments: SuggestedDocument[];
  contextSummary: string;
  gapDetected: boolean;
}

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);
  private embeddings: HuggingFaceInferenceEmbeddings | null = null;
  private model: ChatGroq | null = null;

  constructor(
    private prisma: PrismaService,
    private readonly ingestionService: IngestionService,
    private readonly personalizationService: PersonalizationService,
  ) {
    const hfKey = process.env.HUGGINGFACEHUB_API_TOKEN;
    const groqKey = process.env.GROQ_API_KEY;
    const groqModel = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

    if (hfKey) {
      this.embeddings = new HuggingFaceInferenceEmbeddings({
        apiKey: hfKey,
        model: 'sentence-transformers/all-MiniLM-L6-v2',
      });
    }

    if (groqKey) {
      this.model = new ChatGroq({
        apiKey: groqKey,
        model: groqModel,
        temperature: 0.7,
        maxTokens: 1024,
        topP: 0.95,
        frequencyPenalty: 0,
        presencePenalty: 0,
        streaming: true,
      });
    }
  }

  async summarizeDocument(documentId: string) {
    if (!this.model) {
      throw new Error('Groq model not configured (GROQ_API_KEY missing)');
    }

    const document = await this.prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      throw new Error('Document not found');
    }

    if (!document.filePath) {
      throw new Error('Document file path not found');
    }
    const text = await this.ingestionService.extractText(document.filePath);

    const summaryPrompt = `You are a document summarization expert. Provide a comprehensive yet concise summary of the following text, highlighting key takeaways and main arguments.

    Text:
    ${text}`;

    try {
      const response = await this.model.invoke([['user', summaryPrompt]]);
      return {
        summary: response.content as string,
        documentId: documentId,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`LLM summarization failed: ${message}`);
      throw new Error(`AI service failed to generate summary: ${message}`);
    }
  }

  private async getChatHistory(sessionId: string, limit: number = 10) {
    return await this.prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { timestamp: 'asc' },
      take: limit,
    });
  }

  private buildSystemPrompt(context: string) {
    return `You are a helpful and knowledgeable AI assistant. Use the provided context as supporting information for the user's question. If the question can be answered without the provided context, answer it using general knowledge.

RULES:
1. Use the provided context when it is relevant to the user's question.
2. If the answer is not in the provided context, answer from general knowledge whenever possible.
3. If you are asked for specific information about the organization or its documents and the context does not provide it, say "I do not have enough information to answer that question." Do not make up details.
4. Be clear and direct, and avoid unnecessary verbosity unless the user asks for more detail.
5. Always be helpful and accurate.

Context:
${context}`;
  }

  private async buildPersonalizedSystemPrompt(
    userId: string,
    context: string,
  ): Promise<string> {
    const basePrompt = this.buildSystemPrompt(context);
    return await this.personalizationService.buildPersonalizedSystemPrompt(
      userId,
      basePrompt,
    );
  }

  private async getContext(queryEmbedding: number[], organizationId: string) {
    const chunkLimit = Number(process.env.CHAT_CONTEXT_DOCS || '3');
    const embeddingVector = `[${queryEmbedding.join(',')}]`;

    const chunks = await this.prisma.$queryRaw<ContextChunk[]>`
      SELECT "textContent", "documentId"
      FROM "DocumentChunk"
      JOIN "Document" ON "DocumentChunk"."documentId" = "Document"."id"
      WHERE "Document"."organizationId" = ${organizationId}
      ORDER BY "embedding" <=> ${embeddingVector}::vector
      LIMIT ${chunkLimit}
    `;

    const context =
      chunks.length > 0
        ? chunks.map((c) => c.textContent).join('\n\n')
        : 'No relevant documents found. Answer from general knowledge if needed.';

    const suggestedDocuments: SuggestedDocument[] = chunks.map((chunk, index) => {
      const excerpt = (chunk.textContent || '').replace(/\s+/g, ' ').slice(0, 220);
      return {
        documentId: chunk.documentId,
        excerpt: excerpt + (excerpt.length >= 220 ? '...' : ''),
        rank: index + 1,
      };
    });

    const contextSummary = chunks.length
      ? chunks
          .map((chunk, idx) =>
            `Doc ${chunk.documentId} excerpt ${idx + 1}: ${chunk.textContent
              .replace(/\s+/g, ' ')
              .slice(0, 140)}${chunk.textContent.length > 140 ? '...' : ''}`,
          )
          .join(' ')
      : 'No relevant document context was found for this query.';

    const gapDetected = chunks.length === 0;

    return {
      chunks,
      systemPrompt: this.buildSystemPrompt(context),
      suggestedDocuments,
      contextSummary,
      gapDetected,
    };
  }

  private async ensureSession(
    userId: string,
    organizationId: string,
    userEmail: string | undefined,
    sessionId?: string,
    query?: string,
  ): Promise<{ id: string; userId: string; organizationId: string }> {
    let session: { id: string; userId: string; organizationId: string } | null =
      null;
    if (sessionId) {
      const found = await this.prisma.chatSession.findUnique({
        where: { id: sessionId },
      });
      if (found)
        session = {
          id: found.id,
          userId: found.userId,
          organizationId: found.organizationId,
        };
    }

    if (!session) {
      if (!userId) {
        throw new Error(
          'Authenticated user is required to create a chat session',
        );
      }

      await this.prisma.organization.upsert({
        where: { id: organizationId },
        update: {},
        create: {
          id: organizationId,
          name: organizationId,
          slug: organizationId,
        },
      });

      await this.prisma.user.upsert({
        where: { id: userId },
        update: {},
        create: {
          id: userId,
          organizationId,
          email: userEmail || `${userId}@example.com`,
          fullName: userEmail ? userEmail.split('@')[0] : 'Dev User',
          role: 'VIEWER',
        },
      });

      session = await this.prisma.chatSession.create({
        data: {
          userId,
          organizationId,
          title: query?.substring(0, 50) ?? 'Chat session',
        },
      });
    }

    return session;
  }

  private async persistMessages(
    sessionId: string,
    query: string,
    answer: string,
  ): Promise<void> {
    await this.prisma.chatMessage.create({
      data: {
        sessionId,
        role: 'user',
        content: query,
      },
    });

    await this.prisma.chatMessage.create({
      data: {
        sessionId,
        role: 'assistant',
        content: answer,
      },
    });
  }

  async getResponse(
    query: string,
    organizationId: string,
    userId: string,
    userEmail?: string,
    sessionId?: string,
  ): Promise<ChatResponse> {
    try {
      // 1. Setup session and history
      const session = await this.ensureSession(
        userId,
        organizationId,
        userEmail,
        sessionId,
        query,
      );
      const history = await this.getChatHistory(session.id);

      // 2. Embed the query
      if (!this.embeddings) {
        throw new Error(
          'Hugging Face embeddings not configured (HUGGINGFACEHUB_API_TOKEN missing)',
        );
      }
      if (!this.model) {
        throw new Error('Groq model not configured (GROQ_API_KEY missing)');
      }

      const queryEmbedding = await this.embeddings.embedQuery(query);
      const { chunks, systemPrompt, suggestedDocuments, contextSummary, gapDetected } = await this.getContext(
        queryEmbedding,
        organizationId,
      );

      // Use personalized system prompt
      const personalizedPrompt = await this.buildPersonalizedSystemPrompt(
        userId,
        systemPrompt,
      );

      // 3. Construct messages with memory
      const messages: Array<[string, string]> = [
        ['system', personalizedPrompt],
      ];
      for (const msg of history) {
        messages.push([
          msg.role === 'user' ? 'user' : 'assistant',
          msg.content,
        ]);
      }
      messages.push(['user', query]);

      // 4. Generate response
      const response = await this.model.invoke(messages);

      let answerText = response.content as string;
      // If there were no context chunks, ensure the assistant's general-knowledge
      // answers are clearly labeled. Some LLM responses may omit the prefix
      // despite instructions, so add it conservatively here.
      if ((!chunks || chunks.length === 0) && !answerText.trim().startsWith('Note: answered from general knowledge')) {
        answerText = `Note: answered from general knowledge.\n\n${answerText}`;
      }

      // If there are document chunks, append a separate "Document Evidence" section
      // with brief excerpts so uploaded documents remain visible and separate.
      if (chunks && chunks.length > 0) {
        const evidenceLines = chunks.map((c) => {
          const excerpt = (c.textContent || '').replace(/\s+/g, ' ').slice(0, 300);
          return `- [doc:${c.documentId}] ${excerpt}${excerpt.length >= 300 ? '...' : ''}`;
        });
        answerText += `\n\n---\n\nDocument Evidence:\n${evidenceLines.join('\n')}`;
      }

      await this.persistMessages(session.id, query, answerText);

      return {
        answer: answerText,
        sources: chunks.map((c) => c.documentId),
        sessionId: session.id,
        suggestedDocuments,
        contextSummary,
        gapDetected,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Chat response generation failed: ${message}`);
      throw error;
    }
  }

  async *streamResponse(
    query: string,
    organizationId: string,
    userId: string,
    userEmail?: string,
    sessionId?: string,
  ) {
    try {
      // 1. Setup session and history
      const session = await this.ensureSession(
        userId,
        organizationId,
        userEmail,
        sessionId,
        query,
      );
      const history = await this.getChatHistory(session.id);

      if (!this.embeddings) {
        throw new Error(
          'Hugging Face embeddings not configured (HUGGINGFACEHUB_API_TOKEN missing)',
        );
      }
      if (!this.model) {
        throw new Error('Groq model not configured (GROQ_API_KEY missing)');
      }

      const queryEmbedding = await this.embeddings.embedQuery(query);
        const { chunks, systemPrompt, suggestedDocuments, contextSummary, gapDetected } = await this.getContext(
          queryEmbedding,
          organizationId,
        );

      // Use personalized system prompt
      const personalizedPrompt = await this.buildPersonalizedSystemPrompt(
        userId,
        systemPrompt,
      );

      // 2. Construct messages with memory
      const messages: Array<[string, string]> = [
        ['system', personalizedPrompt],
      ];
      for (const msg of history) {
        messages.push([
          msg.role === 'user' ? 'user' : 'assistant',
          msg.content,
        ]);
      }
      messages.push(['user', query]);

      // Yield the sessionId first so the frontend can track it
      yield { type: 'session', sessionId: session.id };

      await this.prisma.chatMessage.create({
        data: {
          sessionId: session.id,
          role: 'user',
          content: query,
        },
      });

      let answer = '';
      const stream = await this.model.stream(messages);

      for await (const chunk of stream) {
        const text = chunk?.text ?? '';
        if (text) {
          answer += text;
          yield { type: 'text', text };
        }
      }

      // Post-process streaming answer: if no context chunks, ensure prefix.
      if ((!chunks || chunks.length === 0) && !answer.trim().startsWith('Note: answered from general knowledge')) {
        answer = `Note: answered from general knowledge.\n\n${answer}`;
      }
      
        // Send metadata about retrieved context so frontend can render evidence and suggestions
        yield {
          type: 'meta',
          suggestedDocuments,
          contextSummary,
          gapDetected,
        };

      // Append Document Evidence for streamed responses when available
      if (chunks && chunks.length > 0) {
        const evidenceLines = chunks.map((c) => {
          const excerpt = (c.textContent || '').replace(/\s+/g, ' ').slice(0, 300);
          return `- [doc:${c.documentId}] ${excerpt}${excerpt.length >= 300 ? '...' : ''}`;
        });
        answer += `\n\n---\n\nDocument Evidence:\n${evidenceLines.join('\n')}`;
      }

      await this.prisma.chatMessage.create({
        data: {
          sessionId: session.id,
          role: 'assistant',
          content: answer,
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Chat stream failed: ${message}`);
      yield { type: 'error', message };
    }
  }
}
