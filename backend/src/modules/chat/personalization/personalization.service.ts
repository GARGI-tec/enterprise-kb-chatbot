import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../core/prisma/prisma.service';

export interface UserPreferences {
  responseStyle?: 'concise' | 'detailed' | 'balanced';
  tonality?: 'professional' | 'friendly' | 'technical';
  includeSourceDocuments?: boolean;
  language?: string;
  theme?: 'light' | 'dark';
  maxResponseLength?: number;
  autoSummary?: boolean;
  conversationStyle?: 'contextual' | 'standalone';
}

export interface ConversationMessage {
  role: string;
  content: string;
}

export interface ChatSessionWithMessages {
  messages: ConversationMessage[];
}

@Injectable()
export class PersonalizationService {
  private readonly logger = new Logger(PersonalizationService.name);

  constructor(private prisma: PrismaService) {}

  async getUserPreferences(userId: string): Promise<UserPreferences> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error(`User not found: ${userId}`);
    }

    return (
      (user.preferences as UserPreferences) || this.getDefaultPreferences()
    );
  }

  async updateUserPreferences(
    userId: string,
    preferences: Partial<UserPreferences>,
  ): Promise<UserPreferences> {
    const currentPrefs = await this.getUserPreferences(userId);
    const updatedPrefs = { ...currentPrefs, ...preferences };

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { preferences: updatedPrefs },
    });

    this.logger.log(`Updated preferences for user: ${userId}`);
    return (
      (user.preferences as UserPreferences) || this.getDefaultPreferences()
    );
  }

  async getConversationContext(
    userId: string,
    limit: number = 5,
  ): Promise<ChatSessionWithMessages[]> {
    // Get user's recent conversation topics and preferences
    const recentSessions = await this.prisma.chatSession.findMany({
      where: { userId },
      include: {
        messages: {
          take: 10,
          orderBy: { timestamp: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return recentSessions;
  }

  async buildPersonalizedSystemPrompt(
    userId: string,
    baseContext: string,
  ): Promise<string> {
    const preferences = await this.getUserPreferences(userId);
    const conversationHistory = await this.getConversationContext(userId, 3);

    let prompt = baseContext;

    // Add user preferences to system prompt
    const styleGuide = this.getStyleGuide(preferences);
    prompt += `\n\n${styleGuide}`;

    // Add conversation context if available
    if (conversationHistory.length > 0) {
      const recentTopics = conversationHistory
        .flatMap((s) => s.messages)
        .slice(0, 5);
      if (recentTopics.length > 0) {
        prompt += `\n\nRecent conversation context:`;
        recentTopics.forEach((msg) => {
          prompt += `\n- ${msg.role}: ${msg.content.substring(0, 100)}...`;
        });
      }
    }

    return prompt;
  }

  private getStyleGuide(preferences: UserPreferences): string {
    let guide = `\nPersonalization Settings:`;

    if (preferences.responseStyle === 'concise') {
      guide += `\n- Keep responses brief and to the point (max 3-4 sentences)`;
    } else if (preferences.responseStyle === 'detailed') {
      guide += `\n- Provide comprehensive, detailed explanations with examples`;
    } else {
      guide += `\n- Provide balanced responses with key points and some details`;
    }

    if (preferences.tonality === 'professional') {
      guide += `\n- Use professional and formal tone`;
    } else if (preferences.tonality === 'friendly') {
      guide += `\n- Use friendly and conversational tone`;
    } else {
      guide += `\n- Use technical and precise tone`;
    }

    if (preferences.includeSourceDocuments) {
      guide += `\n- Always cite source documents when applicable`;
    }

    if (preferences.conversationStyle === 'contextual') {
      guide += `\n- Reference previous conversations and maintain context awareness`;
    }

    return guide;
  }

  private getDefaultPreferences(): UserPreferences {
    return {
      responseStyle: 'balanced',
      tonality: 'professional',
      includeSourceDocuments: true,
      language: 'en',
      theme: 'light',
      maxResponseLength: 1000,
      autoSummary: true,
      conversationStyle: 'contextual',
    };
  }

  async recordUserInteraction(
    userId: string,
    interactionType: string,
    data: Record<string, unknown>,
  ): Promise<void> {
    // Store interaction data for future personalization
    // This can be extended to track user behavior patterns
    await Promise.resolve();
    this.logger.debug(`User ${userId} interaction: ${interactionType}`, data);
  }
}
