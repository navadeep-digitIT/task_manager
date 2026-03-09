/**
 * @file main.ts
 * @description Entry point for the NestJS application. 
 * Configures global middleware, CORS, prefixing, and starts the HTTP server.
 */

import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import { Logger } from '@nestjs/common';

/**
 * Bootstraps the NestJS application.
 */
async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  // Set global API versioning prefix
  app.setGlobalPrefix('api/v1');
  
  // Enable cookie parsing for secure JWT storage
  app.use(cookieParser());

  // Configure dynamic CORS origins from environment
  const origins = [
    'http://localhost:3000',
    process.env.wifiIP,
    process.env.FRONTEND_URL,
  ].filter(Boolean);

  logger.log(`Allowing CORS origins: ${origins.join(', ')}`);

  app.enableCors({
    origin: origins,
    credentials: true, // Required for HttpOnly cookies
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });

  const port = process.env.PORT || 4000;
  
  // Bind to 0.0.0.0 to allow access from local network if needed
  await app.listen(port, '0.0.0.0');
  logger.log(`Server running on http://localhost:${port}`);
}

bootstrap();
