import { getDb, closeDb } from "../src/lib/db";

async function main() {
  const db = getDb();
  const tables = await db
    .prepare("SELECT name FROM sqlite_master WHERE type='table'")
    .all();
  console.log("Tables:", tables);
  closeDb();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
