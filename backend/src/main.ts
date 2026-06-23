import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Enable CORS for frontend origin in production; default to allow all in development
  const frontendOrigin =
    process.env.FRONTEND_URL ||
    process.env.NEXT_PUBLIC_FRONTEND_URL ||
    (process.env.NODE_ENV === 'development' ? '*' : undefined);
  if (frontendOrigin) {
    app.enableCors({ origin: frontendOrigin, credentials: true });
  } else {
    app.enableCors();
  }

  const port = process.env.PORT ?? 3002;

  let retries = 5;
  while (retries > 0) {
    try {
      await app.listen(port);
      break;
    } catch (err: unknown) {
      const error = err as { code?: string };
      if (error.code === 'EADDRINUSE' && retries > 1) {
        console.log(
          `Port ${port} is in use, retrying in 2s... (${retries - 1} retries left)`,
        );
        await new Promise((resolve) => setTimeout(resolve, 2000));
        retries--;
      } else {
        throw err;
      }
    }
  }

  console.log(
    `Backend running on http://localhost:${port} (env=${process.env.NODE_ENV || 'development'})`,
  );
}
void bootstrap();
