import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

// Los importes viajan como número en las respuestas, igual que en logística.
// Sin esto Decimal sale como texto ("100.00").
(Prisma.Decimal.prototype as any).toJSON = function (this: Prisma.Decimal) {
  return this.toNumber();
};

function urlConPool(url: string | undefined): string | undefined {
  if (!url) return url;
  try {
    const u = new URL(url);
    if (!u.searchParams.has('connection_limit')) {
      u.searchParams.set(
        'connection_limit',
        process.env.DB_CONNECTION_LIMIT || '20',
      );
    }
    if (!u.searchParams.has('pool_timeout')) {
      u.searchParams.set('pool_timeout', process.env.DB_POOL_TIMEOUT || '20');
    }
    return u.toString();
  } catch {
    return url;
  }
}

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  readonly client: PrismaClient;

  constructor() {
    const url = urlConPool(process.env.DATABASE_URL);
    this.client = new PrismaClient(
      url ? { datasources: { db: { url } } } : undefined,
    );
  }

  async onModuleInit() {
    await this.client.$connect();
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}
