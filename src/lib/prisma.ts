import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, RecordStatus } from "@/generated/prisma/client";
import { createAuditExtension } from "@/server/db/audit-extension";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is required.");
}

// Singleton pattern for development (prevents multiple connections on hot reload)
const globalForPrisma = globalThis as unknown as { prisma: ReturnType<typeof createPrismaClient> };

function createPrismaClient() {
  const rawClient = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl! }),
  });

  const baseClient = rawClient.$extends({
    query: {
      // Auto-filter soft-deleted records on event tables
      operationalEvent: {
        async findMany({ args, query }) {
          args.where = { recordStatus: RecordStatus.active, ...args.where };
          return query(args);
        },
        async findFirst({ args, query }) {
          args.where = { recordStatus: RecordStatus.active, ...args.where };
          return query(args);
        },
        async count({ args, query }) {
          args.where = { recordStatus: RecordStatus.active, ...args.where };
          return query(args);
        },
      },
      projectEvent: {
        async findMany({ args, query }) {
          args.where = { recordStatus: RecordStatus.active, ...args.where };
          return query(args);
        },
      },
      clientEvent: {
        async findMany({ args, query }) {
          args.where = { recordStatus: RecordStatus.active, ...args.where };
          return query(args);
        },
      },
      siteEvent: {
        async findMany({ args, query }) {
          args.where = { recordStatus: RecordStatus.active, ...args.where };
          return query(args);
        },
      },
      assetEvent: {
        async findMany({ args, query }) {
          args.where = { recordStatus: RecordStatus.active, ...args.where };
          return query(args);
        },
      },
    },
  });

  return baseClient.$extends(createAuditExtension(rawClient));
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
