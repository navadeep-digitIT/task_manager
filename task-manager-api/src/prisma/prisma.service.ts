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
    // 1. Create a native PostgreSQL connection pool
    const connectionString = configService.get<string>('DATABASE_URL');
    const pool = new Pool({ connectionString });

    // 2. Configure the Prisma Adapter for PostgreSQL
    const adapter = new PrismaPg(pool);

    // 3. Initialize the parent PrismaClient with the adapter and logging
    super({
      adapter,
      log: ['query', 'error', 'warn'],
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
