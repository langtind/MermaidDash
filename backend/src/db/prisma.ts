import { PrismaClient } from "../generated/client";

declare global {
  // eslint-disable-next-line no-var
  var __mermaiddashPrisma: PrismaClient | undefined;
}

/**
 * Connection defaults for SQLite `file:` URLs (ported from ExcaliDash #303).
 * Parameters the operator already set in DATABASE_URL win.
 *
 * - connection_limit=1: SQLite has a single writer anyway; one connection makes
 *   concurrent saves queue inside Prisma instead of colliding with SQLITE_BUSY.
 * - socket_timeout=10: seconds a connection waits on a lock (Prisma default 5).
 * - pool_timeout=30: queue wait while a long transaction (e.g. import) runs.
 */
export function withSqliteConnectionDefaults(databaseUrl: string): string {
  if (!databaseUrl.startsWith("file:")) return databaseUrl;
  const queryStart = databaseUrl.indexOf("?");
  const existing = queryStart === -1 ? "" : databaseUrl.slice(queryStart + 1);
  const present = new Set(
    existing
      .split("&")
      .map((pair) => pair.split("=", 1)[0])
      .filter(Boolean),
  );
  const additions = (
    [
      ["connection_limit", "1"],
      ["socket_timeout", "10"],
      ["pool_timeout", "30"],
    ] as const
  )
    .filter(([key]) => !present.has(key))
    .map(([key, value]) => `${key}=${value}`);
  if (additions.length === 0) return databaseUrl;
  const separator = queryStart === -1 ? "?" : existing === "" ? "" : "&";
  return `${databaseUrl}${separator}${additions.join("&")}`;
}

const createPrismaClient = (): PrismaClient => {
  const url = process.env.DATABASE_URL;
  // Only override absolute file paths (config.ts resolves DATABASE_URL to one).
  // A relative path passed here would resolve against cwd instead of the
  // schema directory, so leave those to Prisma's own handling.
  if (!url || !url.startsWith("file:/")) return new PrismaClient();
  return new PrismaClient({
    datasources: { db: { url: withSqliteConnectionDefaults(url) } },
  });
};

const prismaClient = globalThis.__mermaiddashPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__mermaiddashPrisma = prismaClient;
}

export { prismaClient as prisma };
