import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { join } from 'path';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');
  // Sin CORS a propósito: a este back solo lo llaman otros backs, nunca un navegador.

  const indexHtml = join(__dirname, '..', 'index.html');
  const http = app.getHttpAdapter().getInstance();
  http.get(['/', '/api'], (_req: Request, res: Response) => {
    res.sendFile(indexHtml);
  });

  const config = new DocumentBuilder()
    .setTitle('API SUSCRIPCIONES')
    .setVersion('1.0')
    .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header' }, 'x-api-key')
    .addApiKey({ type: 'apiKey', name: 'x-sistema', in: 'header' }, 'x-sistema')
    .addApiKey({ type: 'apiKey', name: 'x-usuario', in: 'header' }, 'x-usuario')
    .addSecurityRequirements({
      'x-api-key': [],
      'x-sistema': [],
      'x-usuario': [],
    })
    .build();
  SwaggerModule.setup(
    'api/docs',
    app,
    SwaggerModule.createDocument(app, config),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  if (!process.env.ADMIN_API_KEY_HASH) {
    console.warn(
      'ADMIN_API_KEY_HASH no está definido: nadie podrá entrar como administrador.',
    );
  }
  const port = process.env.PORT || 5010;
  await app.listen(port, '0.0.0.0');
  console.log(`API suscripciones en http://localhost:${port}/api`);
}
void bootstrap();
