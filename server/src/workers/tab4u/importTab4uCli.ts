/**
 * CLI: fetch Tab4U chord pages and upsert into Mongo.
 * May violate site ToS or copyright — operator responsibility.
 */
import { config } from "dotenv";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import {
  importTab4uUrlsSequential,
  tab4uImportUserAgent,
} from "./tab4uImporter.ts";

const serverRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
config({ path: join(serverRoot, ".env") });

function parseUrlList(): string[] {
  const fromEnv = (process.env.TAB4U_IMPORT_URLS ?? "")
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const fromArgv = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  return [...fromEnv, ...fromArgv];
}

async function main(): Promise<void> {
  const urls = parseUrlList();
  if (!urls.length) {
    console.error(
      "No URLs provided. Pass /tabs/songs/... URLs as args or TAB4U_IMPORT_URLS=comma,separated."
    );
    process.exit(1);
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error(
      "MONGODB_URI not set — add it to server/.env (same as the API) or export it."
    );
    process.exit(1);
  }

  await mongoose.connect(mongoUri);

  const delayMs = Number(process.env.TAB4U_IMPORT_DELAY_MS ?? 1400);

  try {
    console.log(`User-Agent: ${tab4uImportUserAgent().slice(0, 72)}…`);
    const rows = await importTab4uUrlsSequential(urls, delayMs);
    let okCount = 0;
    rows.forEach((r, i) => {
      if (r.ok) {
        okCount++;
        console.log(`[${i + 1}/${rows.length}] OK ${r.jamoveoId}: ${r.title} — ${r.artist}`);
      } else {
        console.error(`[${i + 1}/${rows.length}] FAIL ${r.url}: ${r.error}`);
      }
    });
    console.log(`Done (${okCount}/${rows.length} ok).`);
  } finally {
    await mongoose.disconnect().catch(() => undefined);
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
