import path from "path";
import fs from "fs";

/** Persistent data root. On Railway, mount a volume at /app/data and set this env var. */
export function getDataDir(): string {
  const dir = process.env.AGENTBOND_DATA_DIR ?? path.join(process.cwd(), "data");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function getUploadsDir(): string {
  const dir = path.join(getDataDir(), "uploads");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}
