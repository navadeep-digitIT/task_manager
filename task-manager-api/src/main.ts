/**
 * @file main.ts
 * @description Entry point for the NestJS application.
 * Configures global middleware, CORS, prefixing, and starts the HTTP server.
 */

import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import { Logger, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import compression from 'compression';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

/**
 * Bootstraps the NestJS application.
 */
async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  // Enable Gzip/Brotli compression to reduce payload size
  app.use(compression());

  // Use a global exception filter to sanitize error messages for the client
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Set global API versioning prefix
  app.setGlobalPrefix('api/v1');

  // Use Helmet for general security headers including CSP
  // This helps prevent XSS, clickjacking, and other code injection attacks
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"], // Restrict content loading to the application's origin
          scriptSrc: ["'self'"], // Only allow scripts from our own domain
          objectSrc: ["'none'"], // Prevent plugins like Flash
          upgradeInsecureRequests: [], // Automatically upgrade HTTP to HTTPS in production
        },
      },
    }),
  );

  // Enable cookie parsing for secure JWT storage
  app.use(cookieParser());

  // Add global validation pipe for request bodies
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strips away non-whitelisted properties
      forbidNonWhitelisted: true, // Rejects requests with non-whitelisted properties
      transform: true, // Automatically transforms types from body to DTO
    }),
  );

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
