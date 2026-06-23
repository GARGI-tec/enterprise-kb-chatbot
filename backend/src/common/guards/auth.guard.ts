import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { createClerkClient } from '@clerk/clerk-sdk-node';
import { Request } from 'express';
import { ClerkSession, AuthenticatedUser } from '../types/express';

@Injectable()
export class AuthGuard implements CanActivate {
  private clerk: ReturnType<typeof createClerkClient> | null = null;

  constructor() {
    const key = process.env.CLERK_SECRET_KEY;
    if (key) {
      this.clerk = createClerkClient({ secretKey: key });
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization;
    const devBypass =
      process.env.DEV_AUTH_BYPASS === 'true' &&
      (process.env.NODE_ENV ?? 'development') === 'development';
    if (process.env.DEV_AUTH_BYPASS === 'true' && !devBypass) {
      console.warn(
        'DEV_AUTH_BYPASS is set but NODE_ENV is not development — ignoring for safety.',
      );
    }
    if (devBypass) {
      const devUserId = request.headers['x-dev-user-id'] || 'dev-user';
      const devEmail = request.headers['x-dev-user-email'] || 'dev@example.com';
      request.user = { id: devUserId, email: devEmail } as AuthenticatedUser;
      return true;
    }

    if (!authHeader) {
      throw new UnauthorizedException('No authorization token provided');
    }

    if (!this.clerk) {
      throw new UnauthorizedException('Authentication provider not configured');
    }

    try {
      const token = authHeader.replace('Bearer ', '');
      const session = (await this.clerk.verifyToken(
        token,
      )) as ClerkSession | null;

      if (!session) {
        throw new UnauthorizedException('Invalid session');
      }

      const userId =
        session.userId || session.sub || session.id || session.user_id;

      if (!userId) {
        throw new UnauthorizedException(
          'Authenticated user ID missing from Clerk token',
        );
      }

      request.user = { ...session, id: userId };
      return true;
    } catch (error) {
      if ((process.env.NODE_ENV ?? 'development') !== 'production') {
        console.error('Auth verification error:', error);
        throw new UnauthorizedException(
          `Authentication failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }

      throw new UnauthorizedException('Authentication failed');
    }
  }
}
