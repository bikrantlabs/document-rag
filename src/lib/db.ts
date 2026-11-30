import knex, { type Knex } from "knex";
import { logger } from "./logger";

export type Trx = Knex.Transaction;

let db: Knex | null = null;

export const getDb = () => {
  const url = process.env.DATABASE_URL;
  if (!url)
    throw new Error("Please provide DATABASE_URL in environment variable");

  if (!db) {
    db = knex({
      client: "pg",
      connection: url,
      pool: { min: 0, max: 10 },
    });
  }
  return db;
};

export const connectDB = async () => {
  logger.info("Connecting to database");
  await getDb().raw("select 1");
  logger.info("Database connected");
};

export const withTransaction = <T>(
  callback: (trx: Trx) => Promise<T>,
): Promise<T> => getDb().transaction(callback);
