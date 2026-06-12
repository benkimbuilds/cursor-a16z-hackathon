#!/usr/bin/env node
/**
 * Starts Cloudflare Tunnel to localhost:3000.
 * - If cloudflared/config.yml exists → runs your named (dedicated) tunnel
 * - Otherwise → quick tunnel (*.trycloudflare.com, new URL each run)
 *
 * The public URL is written to cloudflared/tunnel-url.txt
 */
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

const ROOT = process.cwd();
const CF_DIR = path.join(ROOT, "cloudflared");
const CONFIG = path.join(CF_DIR, "config.yml");
const URL_FILE = path.join(CF_DIR, "tunnel-url.txt");
const ORIGIN = process.env.TUNNEL_ORIGIN ?? "http://127.0.0.1:3000";

if (!fs.existsSync(CF_DIR)) fs.mkdirSync(CF_DIR, { recursive: true });

function saveUrl(url) {
  fs.writeFileSync(URL_FILE, `${url}\n`);
  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("  Agent Bond is public at:");
  console.log(`  ${url}`);
  console.log("  (also saved to cloudflared/tunnel-url.txt)");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
}

function runNamed() {
  console.log("Starting named Cloudflare tunnel (cloudflared/config.yml)…");
  const proc = spawn("cloudflared", ["tunnel", "--config", CONFIG, "run"], {
    stdio: "inherit",
  });
  proc.on("exit", (code) => process.exit(code ?? 0));
}

function runQuick() {
  console.log(`Quick tunnel → ${ORIGIN}`);
  console.log("(For a permanent URL, see cloudflared/SETUP.md)\n");

  const proc = spawn("cloudflared", ["tunnel", "--url", ORIGIN], {
    stdio: ["ignore", "pipe", "pipe"],
  });

  const scan = (chunk) => {
    const text = chunk.toString();
    process.stderr.write(text);
    const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    if (match) saveUrl(match[0]);
  };

  proc.stdout.on("data", scan);
  proc.stderr.on("data", scan);
  proc.on("exit", (code) => process.exit(code ?? 0));
}

if (fs.existsSync(CONFIG)) {
  runNamed();
} else {
  runQuick();
}
