import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '../../common/guards/auth.guard';
import { AuthenticatedUser } from '../../common/types/express';

@Controller('auth')
export class AuthController {
  @UseGuards(AuthGuard)
  @Get('verify')
  verify(@Request() req: { user?: AuthenticatedUser }) {
    return { user: req.user };
  }
}
