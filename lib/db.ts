import { DatabaseSync } from "node:sqlite";
import path from "path";
import { getDataDir } from "./paths";

declare global {
  var __agentbondDb: DatabaseSync | undefined;
  var __agentbondDbInit: boolean | undefined;
}

function isNextBuildPhase() {
  return process.env.NEXT_PHASE === "phase-production-build";
}

function openDatabase() {
  const dbPath = isNextBuildPhase()
    ? ":memory:"
    : path.join(getDataDir(), "agentbond.db");
  const instance = new DatabaseSync(dbPath, { enableForeignKeyConstraints: true });
  if (!isNextBuildPhase()) {
    instance.exec("PRAGMA journal_mode = WAL");
    instance.exec("PRAGMA busy_timeout = 5000");
  }
  return instance;
}

function getDb(): DatabaseSync {
  if (!global.__agentbondDb) {
    global.__agentbondDb = openDatabase();
    if (!global.__agentbondDbInit) {
      if (tableExists(global.__agentbondDb, "members") && !hasColumn(global.__agentbondDb, "members", "group_id")) {
        migrateLegacyDatabase(global.__agentbondDb);
      } else {
        createSchema(global.__agentbondDb);
      }
      global.__agentbondDbInit = true;
    }
  }
  return global.__agentbondDb;
}

function hasColumn(db: DatabaseSync, table: string, column: string): boolean {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  return cols.some((c) => c.name === column);
}

function tableExists(db: DatabaseSync, table: string): boolean {
  const row = db
    .prepare("SELECT COUNT(*) c FROM sqlite_master WHERE type='table' AND name=?")
    .get(table) as { c: number };
  return row.c > 0;
}

export function generateJoinCode(): string {
  const db = getDb();
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 30; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!db.prepare("SELECT id FROM groups WHERE join_code = ?").get(code)) return code;
  }
  throw new Error("Could not generate unique join code");
}

export const DEFAULT_PROMPTS: { text: string; category: string }[] = [
  { text: "Send a photo from your day — anything that made you smile 📸", category: "photo" },
  { text: "How was your day, in one word + one sentence?", category: "question" },
  { text: "Emotional check-in: pick the mood that fits right now and tell us why 💛", category: "emotion" },
  { text: "What's one thing you did for your hobby this week?", category: "hobby" },
  { text: "Share something you're grateful for today 🙏", category: "question" },
  { text: "Photo challenge: show us what's outside your window right now 🪟", category: "photo" },
  { text: "What made you laugh today? 😂", category: "question" },
];

function createSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      join_code TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES groups(id),
      name TEXT NOT NULL,
      emoji TEXT NOT NULL,
      color TEXT NOT NULL,
      is_agent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS prompts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES groups(id),
      text TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'question',
      source TEXT NOT NULL DEFAULT 'seed',
      rationale TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS prompt_schedule (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES groups(id),
      prompt_id INTEGER NOT NULL REFERENCES prompts(id),
      date TEXT NOT NULL,
      UNIQUE(group_id, date)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES groups(id),
      member_id INTEGER REFERENCES members(id),
      kind TEXT NOT NULL DEFAULT 'text',
      content TEXT,
      photo_url TEXT,
      mood TEXT,
      prompt_id INTEGER REFERENCES prompts(id),
      reminder_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_id INTEGER NOT NULL REFERENCES messages(id),
      member_id INTEGER NOT NULL REFERENCES members(id),
      emoji TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(message_id, member_id, emoji)
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES groups(id),
      title TEXT NOT NULL,
      emoji TEXT NOT NULL DEFAULT '⏰',
      time TEXT NOT NULL,
      member_id INTEGER REFERENCES members(id),
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reminder_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reminder_id INTEGER NOT NULL REFERENCES reminders(id),
      date TEXT NOT NULL,
      message_id INTEGER,
      UNIQUE(reminder_id, date)
    );

    CREATE TABLE IF NOT EXISTS reminder_completions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reminder_id INTEGER NOT NULL REFERENCES reminders(id),
      member_id INTEGER NOT NULL REFERENCES members(id),
      date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(reminder_id, member_id, date)
    );

    CREATE TABLE IF NOT EXISTS agent_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES groups(id),
      ran_at TEXT NOT NULL DEFAULT (datetime('now')),
      summary TEXT,
      prompts_added INTEGER NOT NULL DEFAULT 0
    );
  `);
}

function dropLegacyTables(db: DatabaseSync) {
  db.exec(`
    DROP TABLE IF EXISTS reactions;
    DROP TABLE IF EXISTS reminder_completions;
    DROP TABLE IF EXISTS reminder_events;
    DROP TABLE IF EXISTS messages;
    DROP TABLE IF EXISTS prompt_schedule;
    DROP TABLE IF EXISTS reminders;
    DROP TABLE IF EXISTS prompts;
    DROP TABLE IF EXISTS agent_runs;
    DROP TABLE IF EXISTS members;
    DROP TABLE IF EXISTS groups;
  `);
}

function migrateLegacyDatabase(db: DatabaseSync) {
  const oldMembers = db.prepare("SELECT id, name, emoji, color FROM members").all() as {
    id: number;
    name: string;
    emoji: string;
    color: string;
  }[];
  const oldPrompts = tableExists(db, "prompts")
    ? (db.prepare("SELECT id, text, category, source, rationale, created_at FROM prompts").all() as {
        id: number;
        text: string;
        category: string;
        source: string;
        rationale: string | null;
        created_at: string;
      }[])
    : [];
  const oldMessages = tableExists(db, "messages")
    ? (db.prepare("SELECT * FROM messages").all() as Record<string, unknown>[])
    : [];
  const oldReminders = tableExists(db, "reminders")
    ? (db.prepare("SELECT * FROM reminders").all() as Record<string, unknown>[])
    : [];

  dropLegacyTables(db);
  createSchema(db);

  const joinCode = generateJoinCode();
  const groupId = Number(
    db.prepare("INSERT INTO groups (name, join_code) VALUES (?, ?)").run("My Family", joinCode)
      .lastInsertRowid
  );

  const memberIdMap = new Map<number, number>();
  for (const m of oldMembers) {
    const isAgent = m.name === "Agent Bond" ? 1 : 0;
    const newId = Number(
      db
        .prepare(
          "INSERT INTO members (group_id, name, emoji, color, is_agent) VALUES (?, ?, ?, ?, ?)"
        )
        .run(groupId, m.name, m.emoji, m.color, isAgent).lastInsertRowid
    );
    memberIdMap.set(m.id, newId);
  }
  if (![...memberIdMap.values()].some((_, i) => oldMembers[i]?.name === "Agent Bond")) {
    db.prepare(
      "INSERT INTO members (group_id, name, emoji, color, is_agent) VALUES (?, ?, ?, ?, 1)"
    ).run(groupId, "Agent Bond", "🤝", "#c084fc");
  }

  const promptIdMap = new Map<number, number>();
  for (const p of oldPrompts) {
    const newId = Number(
      db
        .prepare(
          "INSERT INTO prompts (group_id, text, category, source, rationale, created_at) VALUES (?, ?, ?, ?, ?, ?)"
        )
        .run(groupId, p.text, p.category, p.source, p.rationale, p.created_at).lastInsertRowid
    );
    promptIdMap.set(p.id, newId);
  }

  for (const msg of oldMessages) {
    const oldMemberId = msg.member_id as number | null;
    const newMemberId = oldMemberId ? (memberIdMap.get(oldMemberId) ?? null) : null;
    const oldPromptId = msg.prompt_id as number | null;
    db.prepare(
      `INSERT INTO messages (group_id, member_id, kind, content, photo_url, mood, prompt_id, reminder_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      groupId,
      newMemberId,
      String(msg.kind),
      msg.content == null ? null : String(msg.content),
      msg.photo_url == null ? null : String(msg.photo_url),
      msg.mood == null ? null : String(msg.mood),
      oldPromptId ? (promptIdMap.get(oldPromptId) ?? null) : null,
      msg.reminder_id == null ? null : Number(msg.reminder_id),
      String(msg.created_at),
    );
  }

  for (const r of oldReminders) {
    const oldMemberId = r.member_id as number | null;
    db.prepare(
      "INSERT INTO reminders (group_id, title, emoji, time, member_id, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).run(
      groupId,
      String(r.title),
      String(r.emoji),
      String(r.time),
      oldMemberId ? (memberIdMap.get(oldMemberId) ?? null) : null,
      Number(r.active),
      String(r.created_at),
    );
  }
}


const db = new Proxy({} as DatabaseSync, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export default db;

export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
