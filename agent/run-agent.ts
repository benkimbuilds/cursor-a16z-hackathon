/**
 * Agent Bond — engagement agent (runs per group).
 *
 * Usage:
 *   npm run agent              # all groups
 *   npm run agent -- --group=1 # one group
 */
import { Agent, CursorAgentError } from "@cursor/sdk";
import fs from "fs";
import path from "path";
import {
  getEngagementReport,
  addPrompt,
  postAgentMessage,
  recordAgentRun,
  getAllGroupIds,
  getGroup,
} from "../lib/store";

function loadEnvFile() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf-8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}
loadEnvFile();

const ROOT = process.cwd();
const AGENT_DIR = path.join(ROOT, "agent");

type NewPrompt = {
  text: string;
  category: "question" | "photo" | "emotion" | "hobby";
  rationale: string;
};

async function runForGroup(apiKey: string, groupId: number) {
  const group = getGroup(groupId);
  if (!group) return;

  const reportPath = path.join(AGENT_DIR, `metrics-report-${groupId}.json`);
  const outputPath = path.join(AGENT_DIR, `new-prompts-${groupId}.json`);

  const report = getEngagementReport(groupId);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  if (fs.existsSync(outputPath)) fs.rmSync(outputPath);

  console.log(
    `\n[${group.name}] ${report.prompts.length} scheduled prompts, ${report.family_size} members.`
  );

  const task = `You are "Agent Bond", the engagement agent for a family daily check-in chat app.

Group: ${group.name} (id ${groupId}).

Your job: analyze how this group engaged with past check-in prompts and produce
a new batch of prompts designed to increase engagement.

Steps:
1. Read agent/metrics-report-${groupId}.json. Key fields per prompt:
   - completion_rate: fraction of the group that responded (the primary metric)
   - responses, reactions, avg_response_length, engagement_score
   - member_activity: who is active and who is drifting away
2. Read agent/PLAYBOOK.md for the current strategy and past learnings.
3. Analyze what worked and what flopped for THIS group.
4. Update agent/PLAYBOOK.md: append a dated learnings entry for group "${group.name}".
5. Write agent/new-prompts-${groupId}.json: a JSON array of exactly 3 objects:
   { "text": string, "category": "question" | "photo" | "emotion" | "hobby", "rationale": string }
   - Do not duplicate prompts already in the report.

Only modify agent/PLAYBOOK.md and agent/new-prompts-${groupId}.json.`;

  await using agent = await Agent.create({
    apiKey,
    model: { id: "composer-2.5" },
    local: { cwd: ROOT },
  });

  const run = await agent.send(task);
  console.log(`agent=${agent.agentId} run=${run.id}`);

  for await (const event of run.stream()) {
    if (event.type === "assistant") {
      for (const block of event.message.content) {
        if (block.type === "text") process.stdout.write(block.text);
      }
    }
  }
  const result = await run.wait();
  process.stdout.write("\n");

  if (result.status === "error") {
    console.error(`Agent run failed for group ${groupId} (run=${run.id}).`);
    return;
  }

  if (!fs.existsSync(outputPath)) {
    console.error(`No output file for group ${groupId}.`);
    return;
  }

  const parsed = JSON.parse(fs.readFileSync(outputPath, "utf-8")) as NewPrompt[];
  const valid = parsed.filter(
    (p) =>
      typeof p.text === "string" &&
      p.text.length > 0 &&
      ["question", "photo", "emotion", "hobby"].includes(p.category)
  );
  if (valid.length === 0) {
    console.error(`No valid prompts for group ${groupId}.`);
    return;
  }

  for (const p of valid) {
    addPrompt(groupId, p.text, p.category, "agent", p.rationale);
    console.log(`+ [${p.category}] ${p.text}`);
  }

  postAgentMessage(
    groupId,
    `Hey everyone — I've been watching how we're checking in and put together ${valid.length} new prompts for the coming days. Next up: "${valid[0].text}"`
  );
  recordAgentRun(
    groupId,
    `Added ${valid.length} prompts: ${valid.map((p) => p.text).join(" | ")}`,
    valid.length
  );
  console.log(`Done for ${group.name}. ${valid.length} prompts added.`);
}

async function main() {
  const apiKey = process.env.CURSOR_API_KEY;
  if (!apiKey) {
    console.error("Set CURSOR_API_KEY in .env");
    process.exit(1);
  }

  const arg = process.argv.find((a) => a.startsWith("--group="));
  const groupIds = arg
    ? [Number(arg.split("=")[1])]
    : getAllGroupIds();

  if (groupIds.length === 0) {
    console.log("No groups yet — create one in the app first.");
    return;
  }

  for (const groupId of groupIds) {
    try {
      await runForGroup(apiKey, groupId);
    } catch (err) {
      if (err instanceof CursorAgentError) {
        console.error(`Startup failed: ${err.message}`);
        process.exit(1);
      }
      throw err;
    }
  }
}

main();
