import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  UseGuards,
  Request,
  InternalServerErrorException,
  Res,
  Param,
} from '@nestjs/common';
import type { Response } from 'express';
import { ChatService } from './chat.service';
import { AuthGuard } from '../../common/guards/auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import {
  PersonalizationService,
  UserPreferences,
} from './personalization/personalization.service';
import { AuthenticatedUser } from '../../common/types/express';

@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly personalizationService: PersonalizationService,
  ) {}

  @UseGuards(AuthGuard, TenantGuard)
  @Post('summarize')
  async summarize(
    @Body() body: { documentId: string },
    @Request() req: { user?: AuthenticatedUser; organizationId?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    try {
      return await this.chatService.summarizeDocument(body.documentId);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Summarization service failed';
      if (res.headersSent) {
        try {
          res.write(JSON.stringify({ error: message }) + '\n');
          res.end();
        } catch {
          // ignore if response already closed
        }
        return;
      }
      throw new InternalServerErrorException(message);
    }
  }

  @UseGuards(AuthGuard, TenantGuard)
  @Post('message')
  async sendMessage(
    @Body() body: { query: string; sessionId?: string },
    @Request()
    req: {
      user?: AuthenticatedUser;
      organizationId?: string;
      headers: Record<string, string | undefined>;
    },
    @Res({ passthrough: true }) res: Response,
  ) {
    try {
      const userEmail =
        req.user?.email ||
        req.user?.primaryEmailAddress?.emailAddress ||
        req.user?.emailAddresses?.[0]?.emailAddress ||
        undefined;

      const organizationId = req.organizationId;
      if (!organizationId) {
        throw new InternalServerErrorException('Organization ID missing');
      }

      const shouldStream = req.headers['x-stream'] === 'true';
      if (shouldStream) {
        res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');

        const stream = this.chatService.streamResponse(
          body.query,
          organizationId,
          req.user?.id ?? '',
          userEmail,
          body.sessionId,
        );

        for await (const token of stream) {
          if (typeof token === 'object' && token !== null) {
            res.write(JSON.stringify(token) + '\n');
          } else {
            res.write(JSON.stringify({ text: token }) + '\n');
          }
          (res as { flush?: () => void }).flush?.();
        }

        res.write(JSON.stringify({ done: true }) + '\n');
        res.end();
        return;
      }

      return await this.chatService.getResponse(
        body.query,
        organizationId,
        req.user?.id ?? '',
        userEmail,
        body.sessionId,
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Chat service failed';
      if (res.headersSent) {
        try {
          res.write(JSON.stringify({ error: message }) + '\n');
          res.end();
        } catch {
          // ignore if response already closed
        }
        return;
      }
      throw new InternalServerErrorException(message);
    }
  }

  @UseGuards(AuthGuard)
  @Get('preferences')
  async getPreferences(@Request() req: { user?: AuthenticatedUser }) {
    if (!req.user?.id)
      throw new InternalServerErrorException('User ID missing');
    return await this.personalizationService.getUserPreferences(req.user.id);
  }

  @UseGuards(AuthGuard)
  @Put('preferences')
  async updatePreferences(
    @Body() body: Partial<UserPreferences>,
    @Request() req: { user?: AuthenticatedUser },
  ) {
    if (!req.user?.id)
      throw new InternalServerErrorException('User ID missing');
    return await this.personalizationService.updateUserPreferences(
      req.user.id,
      body,
    );
  }

  @UseGuards(AuthGuard)
  @Get('history/:sessionId')
  async getSessionHistory(
    @Param('sessionId') _sessionId: string,
    @Request() req: { user?: AuthenticatedUser },
  ) {
    if (!req.user?.id)
      throw new InternalServerErrorException('User ID missing');
    return await this.personalizationService.getConversationContext(
      req.user.id,
      10,
    );
  }
}
