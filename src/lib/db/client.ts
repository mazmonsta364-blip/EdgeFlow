import { PrismaClient } from "@prisma/client";
import { createRequire } from "node:module";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const require = createRequire(import.meta.url);

function normalizeDatabaseUrl(rawUrl: string | undefined): string {
  if (!rawUrl) {
    throw new Error("DATABASE_URL is required.");
  }

  const url = new URL(rawUrl);
  const sslMode = url.searchParams.get("sslmode");

  if (
    sslMode &&
    ["prefer", "require", "verify-ca"].includes(sslMode) &&
    !url.searchParams.has("uselibpqcompat")
  ) {
    url.searchParams.set("uselibpqcompat", "true");
  }

  return url.toString();
}

function createPrismaClient(): PrismaClient {
  const connectionString = normalizeDatabaseUrl(process.env.DATABASE_URL);

  try {
    const adapterPackage = "@prisma/adapter-pg";
    const { PrismaPg } = require(adapterPackage) as {
      PrismaPg: new (config: { connectionString: string }) => unknown;
    };

    return new PrismaClient({
      adapter: new PrismaPg({ connectionString }),
    } as never);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Prisma 7 requires the Postgres driver adapter. Run npm.cmd install to install @prisma/adapter-pg and pg. ${reason}`,
    );
  }
}

export const prisma =
  globalForPrisma.prisma ??
  createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
