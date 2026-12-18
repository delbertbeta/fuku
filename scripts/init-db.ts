import { ensureDbReady, closeDb } from "../src/lib/db";

ensureDbReady()
  .then(() => {
    closeDb();
  })
  .catch((err) => {
    console.error("Failed to initialize database:", err);
    process.exit(1);
  });
