/**
 * @file app.module.ts
 * @description Root application module.
 * Orchestrates the integration of core modules like Auth, Users, Tasks, and Database (Prisma).
 */

import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { UsersModule } from './users/users.module';
import { TasksModule } from './tasks/tasks.module';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { CacheModule } from '@nestjs/cache-manager';

@Module({
  imports: [
    // Global configuration module for environment variables
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // Implement global caching for read-heavy operations
    CacheModule.register({
      isGlobal: true,
      ttl: 60000, // Default 1 minute
    }),
    // Implement global rate limiting to prevent brute-force and DoS
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 Minute
        limit: 100, // Default 100 requests per minute
      },
    ]),
    PrismaModule,
    AuthModule,
    UsersModule,
    TasksModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Enable rate limiting globally
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
