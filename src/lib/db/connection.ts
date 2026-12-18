import fs from "fs";
import path from "path";
import type { DatabaseStatement, IDatabaseAdapter } from "./adapter/base";
import { SQLiteAdapter } from "./adapter/sqlite";
import { MariaDBAdapter } from "./adapter/mariadb";
import { initializeSchema } from "./schema";

let rawAdapter: IDatabaseAdapter | null = null;
let wrappedAdapter: IDatabaseAdapter | null = null;
let initPromise: Promise<void> | null = null;
let initDone = false;

async function awaitInit(): Promise<void> {
  if (!initDone && initPromise) {
    await initPromise;
  }
}

function wrapAdapter(raw: IDatabaseAdapter): IDatabaseAdapter {
  return {
    async query(sql: string, params?: any[]): Promise<any[]> {
      await awaitInit();
      return raw.query(sql, params);
    },
    async exec(sql: string, params?: any[]): Promise<void> {
      await awaitInit();
      return raw.exec(sql, params);
    },
    prepare(sql: string): DatabaseStatement {
      return {
        async get(params?: any[]) {
          await awaitInit();
          return raw.prepare(sql).get(params);
        },
        async all(params?: any[]) {
          await awaitInit();
          return raw.prepare(sql).all(params);
        },
        async run(params?: any[]) {
          await awaitInit();
          return raw.prepare(sql).run(params);
        },
      };
    },
    async transaction<T>(fn: () => T | Promise<T>): Promise<T> {
      await awaitInit();
      return raw.transaction(fn);
    },
    close(): void {
      raw.close();
    },
  };
}

export function getDb(): IDatabaseAdapter {
  if (!wrappedAdapter) {
    const dbType = process.env.DATABASE_TYPE || "sqlite";
    rawAdapter =
      dbType === "mariadb" ? createMariaDBAdapter() : createSQLiteAdapter();

    initDone = false;
    initPromise = initializeSchema(rawAdapter).then(() => {
      initDone = true;
    });
    wrappedAdapter = wrapAdapter(rawAdapter);
  }
  return wrappedAdapter;
}

export async function ensureDbReady(): Promise<void> {
  getDb();
  await awaitInit();
}

function createSQLiteAdapter(): IDatabaseAdapter {
  const dbPath = process.env.DATABASE_PATH || "./data/outfit-platform.db";
  const dbDir = path.dirname(dbPath);

  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  return new SQLiteAdapter(dbPath);
}

function createMariaDBAdapter(): IDatabaseAdapter {
  const url = process.env.MARIADB_URL;

  if (!url) {
    throw new Error(
      "MARIADB_URL environment variable is required when DATABASE_TYPE=mariadb"
    );
  }

  return new MariaDBAdapter(url);
}

export function closeDb(): void {
  if (rawAdapter) {
    rawAdapter.close();
  }
  rawAdapter = null;
  wrappedAdapter = null;
  initPromise = null;
  initDone = false;
}
