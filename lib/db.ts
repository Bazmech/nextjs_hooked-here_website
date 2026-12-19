import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { statements } from "@/db/statements";
import * as schema from "@/db/schema";
import { seedFishingSpots } from "@/lib/seed-fishing-spots";

export function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

export function databaseConfigured() {
  return Boolean(databaseUrl());
}

type Database = NeonHttpDatabase<typeof schema>;

let database: Database | null = null;
let schemaReady: Promise<void> | null = null;

export function getDb() {
  if (!database) {
    const url = databaseUrl();
    if (!url) {
      throw new Error("The catch log database is not connected.");
    }
    database = drizzle(neon(url), { schema });
  }
  return database;
}

async function applySchema() {
  const url = databaseUrl();
  if (!url) {
    throw new Error("The catch log database is not connected.");
  }
  const sql = neon(url);
  for (const statement of statements) {
    try {
      await sql.query(statement);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const extensionDenied =
        statement.startsWith("create extension") &&
        /permission denied|already exists|feature not supported/i.test(message);
      if (extensionDenied) continue;
      throw error;
    }
  }
}

export function ensureSchema() {
  if (!schemaReady) {
    schemaReady = applySchema()
      .then(() => seedFishingSpots())
      .catch((error) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady;
}

export async function withDb<T>(run: (db: Database) => Promise<T>) {
  await ensureSchema();
  return run(getDb());
}
