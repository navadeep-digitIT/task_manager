/**
 * @file prisma/prisma.service.ts
 * @description Enhanced Prisma Client service.
 * Manages the database connection pool using the native 'pg' driver adapter
 * for improved reliability and lifecycle management.
 */

import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private pool: Pool;

  constructor(configService: ConfigService) {
    const connectionString = configService.get<string>('DATABASE_URL');

    /**
     * Database Connection Pool Configuration
     * Optimized for high-concurrency and efficient resource sharing.
     */
    const pool = new Pool({
      connectionString,
      max: configService.get<number>('DB_POOL_MAX'), // Max concurrent connections
      idleTimeoutMillis: 30000, // Close idle connections after 30s
      connectionTimeoutMillis: 2000, // Fail fast if connection cannot be established
      maxUses: 7500, // Close and replace a connection after 7500 uses to prevent memory leaks
    });

    // Configure the Prisma Adapter for PostgreSQL
    const adapter = new PrismaPg(pool);

    super({
      adapter,
      log:
        configService.get<string>('NODE_ENV') === 'production'
          ? ['error', 'warn']
          : ['query', 'error', 'warn'],
    });

    this.pool = pool;
  }

  /**
   * Established database connection when the module is initialized.
   */
  async onModuleInit() {
    await this.$connect();
  }

  /**
   * Gracefully shuts down database connections and pool when the app stops.
   */
  async onModuleDestroy() {
    await this.$disconnect();
    await this.pool.end();
  }
}
