import { Pool } from "pg";

const globalForPg = globalThis as typeof globalThis & {
  gradeViewingPool?: Pool;
};

export function getDbPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Add it to the project root .env.local file.");
  }

  if (!globalForPg.gradeViewingPool) {
    globalForPg.gradeViewingPool = new Pool({ connectionString });
  }

  return globalForPg.gradeViewingPool;
}
