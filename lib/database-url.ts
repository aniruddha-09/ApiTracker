export function resolveDatabaseUrl(): string {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_PRISMA_URL;
  if (!url) {
    throw new Error("DATABASE_URL or POSTGRES_PRISMA_URL must be set");
  }
  process.env.DATABASE_URL = url;
  return url;
}
