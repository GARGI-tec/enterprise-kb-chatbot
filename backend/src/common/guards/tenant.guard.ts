import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { Request } from 'express';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as { id: string } | undefined;
    const orgId = request.headers['x-organization-id'] as string | undefined;
    const devBypass =
      process.env.DEV_AUTH_BYPASS === 'true' &&
      (process.env.NODE_ENV ?? 'development') === 'development';

    if (process.env.DEV_AUTH_BYPASS === 'true' && !devBypass) {
      console.warn(
        'DEV_AUTH_BYPASS is set but NODE_ENV is not development — ignoring for safety.',
      );
    }

    if (devBypass) {
      const devOrg = orgId || 'dev-org';
      if (!user || !devOrg) {
        throw new ForbiddenException('Organization context missing');
      }
      request.organizationId = devOrg;
      return true;
    }

    if (!user || !orgId) {
      if (user && (process.env.NODE_ENV ?? 'development') === 'development') {
        request.organizationId = 'dev-org';
        return true;
      }
      throw new ForbiddenException('Organization context missing');
    }

    const organization = await this.prisma.organization.findFirst({
      where: {
        id: orgId,
        users: {
          some: { id: user.id },
        },
      },
    });

    if (!organization) {
      throw new ForbiddenException('User does not belong to this organization');
    }

    request.organizationId = orgId;
    return true;
  }
}
