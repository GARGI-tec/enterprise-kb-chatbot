import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  status() {
    const hf = !!process.env.HUGGINGFACEHUB_API_TOKEN;
    const groq = !!process.env.GROQ_API_KEY;
    const clerk = !!process.env.CLERK_SECRET_KEY;
    const devBypass =
      process.env.DEV_AUTH_BYPASS === 'true' &&
      (process.env.NODE_ENV ?? 'development') === 'development';
    const errors: string[] = [];

    if (!hf) errors.push('HUGGINGFACEHUB_API_TOKEN missing');
    if (!groq) errors.push('GROQ_API_KEY missing');
    if (!clerk && !devBypass) errors.push('CLERK_SECRET_KEY missing');
    if (!clerk && devBypass)
      errors.push('CLERK_SECRET_KEY missing, using DEV_AUTH_BYPASS');

    return {
      ok: hf && groq && (clerk || devBypass),
      embeddingsConfigured: hf,
      modelConfigured: groq,
      clerkConfigured: clerk,
      devBypassEnabled: devBypass,
      errors,
    };
  }
}
