import db, { todayStr, nowHHMM, generateJoinCode, DEFAULT_PROMPTS } from "./db";
import { AGENT_MEMBER_NAME } from "./constants";

export { AGENT_MEMBER_NAME, PROFILE_EMOJIS, PROFILE_COLORS } from "./constants";
export type Member = {
  id: number;
  group_id: number;
  name: string;
  emoji: string;
  color: string;
  is_agent: number;
};
export type Prompt = {
  id: number;
  text: string;
  category: string;
  source: string;
  rationale?: string | null;
};
export type Reaction = { emoji: string; memberIds: number[] };
export type Message = {
  id: number;
  member_id: number | null;
  kind: string;
  content: string | null;
  photo_url: string | null;
  mood: string | null;
  prompt_id: number | null;
  reminder_id: number | null;
  created_at: string;
  reactions: Reaction[];
};
export type Reminder = {
  id: number;
  title: string;
  emoji: string;
  time: string;
  member_id: number | null;
  active: number;
  completedToday: number[];
};

export type Group = { id: number; name: string; join_code: string; created_at: string };

export function assertMemberInGroup(groupId: number, memberId: number): Member {
  const member = db
    .prepare("SELECT * FROM members WHERE id = ? AND group_id = ?")
    .get(memberId, groupId) as Member | undefined;
  if (!member) throw new Error("Member not found in group");
  return member;
}

export function getGroup(groupId: number): Group | undefined {
  return db.prepare("SELECT * FROM groups WHERE id = ?").get(groupId) as Group | undefined;
}

export function getGroupByJoinCode(code: string): Group | undefined {
  const normalized = code.trim().toUpperCase();
  return db.prepare("SELECT * FROM groups WHERE join_code = ?").get(normalized) as
    | Group
    | undefined;
}

// ---- group lifecycle ----

function seedGroupPrompts(groupId: number) {
  const insert = db.prepare(
    "INSERT INTO prompts (group_id, text, category, source) VALUES (?, ?, ?, 'seed')"
  );
  for (const p of DEFAULT_PROMPTS) insert.run(groupId, p.text, p.category);
}

function ensureAgentMember(groupId: number): number {
  const existing = db
    .prepare("SELECT id FROM members WHERE group_id = ? AND is_agent = 1")
    .get(groupId) as { id: number } | undefined;
  if (existing) return existing.id;
  return Number(
    db
      .prepare(
        "INSERT INTO members (group_id, name, emoji, color, is_agent) VALUES (?, ?, ?, ?, 1)"
      )
      .run(groupId, AGENT_MEMBER_NAME, "🤝", "#c084fc").lastInsertRowid
  );
}

function agentPromptMessage(text: string, category: string): string {
  switch (category) {
    case "photo":
      return `Hey everyone! 📸 For today's check-in: ${text}`;
    case "emotion":
      return `Hey 💛 Checking in on how we're all feeling — ${text}`;
    case "hobby":
      return `Hobby time! 🎨 ${text}`;
    default:
      return `Morning fam ☀️ ${text}`;
  }
}

export function createGroup(input: {
  groupName: string;
  memberName: string;
  emoji: string;
  color: string;
}): { group: Group; member: Member } {
  const groupName = input.groupName.trim();
  const memberName = input.memberName.trim();
  if (!groupName || groupName.length > 64) throw new Error("Invalid group name");
  if (!memberName || memberName.length > 32) throw new Error("Invalid member name");

  const joinCode = generateJoinCode();
  const groupId = Number(
    db.prepare("INSERT INTO groups (name, join_code) VALUES (?, ?)").run(groupName, joinCode)
      .lastInsertRowid
  );

  ensureAgentMember(groupId);
  seedGroupPrompts(groupId);

  const memberId = Number(
    db
      .prepare(
        "INSERT INTO members (group_id, name, emoji, color, is_agent) VALUES (?, ?, ?, ?, 0)"
      )
      .run(groupId, memberName, input.emoji, input.color).lastInsertRowid
  );

  const agentId = ensureAgentMember(groupId);
  db.prepare("INSERT INTO messages (group_id, member_id, kind, content) VALUES (?, ?, 'text', ?)").run(
    groupId,
    agentId,
    `Hey ${memberName}! 👋 Welcome to ${groupName}. I'll drop a daily check-in here each morning — share your answer and react to each other just like a group chat. Invite everyone with code ${joinCode}.`
  );

  return {
    group: getGroup(groupId)!,
    member: db.prepare("SELECT * FROM members WHERE id = ?").get(memberId) as Member,
  };
}

export function joinGroup(input: {
  joinCode: string;
  memberName: string;
  emoji: string;
  color: string;
}): { group: Group; member: Member } {
  const group = getGroupByJoinCode(input.joinCode);
  if (!group) throw new Error("Invalid join code");

  const memberName = input.memberName.trim();
  if (!memberName || memberName.length > 32) throw new Error("Invalid member name");

  const memberId = Number(
    db
      .prepare(
        "INSERT INTO members (group_id, name, emoji, color, is_agent) VALUES (?, ?, ?, ?, 0)"
      )
      .run(group.id, memberName, input.emoji, input.color).lastInsertRowid
  );

  const agentId = ensureAgentMember(group.id);
  db.prepare("INSERT INTO messages (group_id, member_id, kind, content) VALUES (?, ?, 'text', ?)").run(
    group.id,
    agentId,
    `${memberName} joined the group! 👋`
  );

  return {
    group,
    member: db.prepare("SELECT * FROM members WHERE id = ?").get(memberId) as Member,
  };
}

export function addMemberToGroup(
  groupId: number,
  requesterMemberId: number,
  input: { memberName: string; emoji: string; color: string }
): Member {
  assertMemberInGroup(groupId, requesterMemberId);
  const memberName = input.memberName.trim();
  if (!memberName || memberName.length > 32) throw new Error("Invalid member name");

  const memberId = Number(
    db
      .prepare(
        "INSERT INTO members (group_id, name, emoji, color, is_agent) VALUES (?, ?, ?, ?, 0)"
      )
      .run(groupId, memberName, input.emoji, input.color).lastInsertRowid
  );

  const agentId = ensureAgentMember(groupId);
  db.prepare("INSERT INTO messages (group_id, member_id, kind, content) VALUES (?, ?, 'text', ?)").run(
    groupId,
    agentId,
    `${memberName} joined the group! 👋`
  );

  return db.prepare("SELECT * FROM members WHERE id = ?").get(memberId) as Member;
}

export function getAgentMemberId(groupId: number): number {
  return ensureAgentMember(groupId);
}

export function getMembers(groupId: number): Member[] {
  return db
    .prepare("SELECT * FROM members WHERE group_id = ? ORDER BY is_agent ASC, id ASC")
    .all(groupId) as Member[];
}

export function getHumanMembers(groupId: number): Member[] {
  return db
    .prepare("SELECT * FROM members WHERE group_id = ? AND is_agent = 0 ORDER BY id")
    .all(groupId) as Member[];
}

export function ensureTodaysPrompt(groupId: number): Prompt {
  const today = todayStr();
  const scheduled = db
    .prepare(
      `SELECT p.* FROM prompt_schedule s JOIN prompts p ON p.id = s.prompt_id
       WHERE s.group_id = ? AND s.date = ?`
    )
    .get(groupId, today) as Prompt | undefined;
  if (scheduled) return scheduled;

  let next = db
    .prepare(
      `SELECT * FROM prompts WHERE group_id = ? AND id NOT IN (SELECT prompt_id FROM prompt_schedule WHERE group_id = ?)
       ORDER BY id DESC LIMIT 1`
    )
    .get(groupId, groupId) as Prompt | undefined;

  if (!next) {
    next = db
      .prepare(
        `SELECT p.* FROM prompts p
         JOIN prompt_schedule s ON s.prompt_id = p.id AND s.group_id = ?
         WHERE p.group_id = ?
         GROUP BY p.id ORDER BY MAX(s.date) ASC LIMIT 1`
      )
      .get(groupId, groupId) as Prompt;
  }

  db.prepare("INSERT INTO prompt_schedule (group_id, prompt_id, date) VALUES (?, ?, ?)").run(
    groupId,
    next.id,
    today
  );
  db.prepare("INSERT INTO messages (group_id, member_id, kind, content) VALUES (?, ?, 'text', ?)").run(
    groupId,
    getAgentMemberId(groupId),
    agentPromptMessage(next.text, next.category)
  );
  return next;
}

export function tickReminders(groupId: number) {
  const today = todayStr();
  const now = nowHHMM();
  const due = db
    .prepare(
      `SELECT r.* FROM reminders r
       WHERE r.group_id = ? AND r.active = 1 AND r.time <= ?
         AND r.id NOT IN (SELECT reminder_id FROM reminder_events WHERE date = ?)`
    )
    .all(groupId, now, today) as {
    id: number;
    title: string;
    emoji: string;
    member_id: number | null;
  }[];

  for (const r of due) {
    const who = r.member_id
      ? (db.prepare("SELECT name FROM members WHERE id = ?").get(r.member_id) as { name: string })
          .name
      : "everyone";
    const info = db
      .prepare(
        "INSERT INTO messages (group_id, member_id, kind, content, reminder_id) VALUES (?, NULL, 'system', ?, ?)"
      )
      .run(groupId, `${r.emoji} Reminder for ${who}: ${r.title}`, r.id);
    db.prepare("INSERT INTO reminder_events (reminder_id, date, message_id) VALUES (?, ?, ?)").run(
      r.id,
      today,
      info.lastInsertRowid
    );
  }
}

export function getMessages(groupId: number, sinceId = 0): Message[] {
  const rows = db
    .prepare(
      "SELECT * FROM messages WHERE group_id = ? AND id > ? ORDER BY id ASC LIMIT 500"
    )
    .all(groupId, sinceId) as Omit<Message, "reactions">[];
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const reactionRows = db
    .prepare(
      `SELECT message_id, emoji, member_id FROM reactions WHERE message_id IN (${ids.map(() => "?").join(",")})`
    )
    .all(...ids) as { message_id: number; emoji: string; member_id: number }[];
  const byMessage = new Map<number, Map<string, number[]>>();
  for (const r of reactionRows) {
    if (!byMessage.has(r.message_id)) byMessage.set(r.message_id, new Map());
    const m = byMessage.get(r.message_id)!;
    if (!m.has(r.emoji)) m.set(r.emoji, []);
    m.get(r.emoji)!.push(r.member_id);
  }
  return rows.map((row) => ({
    ...row,
    reactions: [...(byMessage.get(row.id) ?? new Map())].map(([emoji, memberIds]) => ({
      emoji,
      memberIds,
    })),
  }));
}

export function getPromptCompletions(groupId: number, promptId: number): number[] {
  const today = todayStr();
  const rows = db
    .prepare(
      `SELECT DISTINCT m.member_id FROM messages m
       JOIN members mem ON mem.id = m.member_id AND mem.is_agent = 0
       WHERE m.group_id = ? AND m.prompt_id = ? AND m.member_id IS NOT NULL
         AND date(m.created_at, 'localtime') = ?`
    )
    .all(groupId, promptId, today) as { member_id: number }[];
  return rows.map((r) => r.member_id);
}

export function getReminders(groupId: number): Reminder[] {
  const today = todayStr();
  const reminders = db
    .prepare("SELECT * FROM reminders WHERE group_id = ? AND active = 1 ORDER BY time")
    .all(groupId) as Omit<Reminder, "completedToday">[];
  return reminders.map((r) => ({
    ...r,
    completedToday: (
      db
        .prepare("SELECT member_id FROM reminder_completions WHERE reminder_id = ? AND date = ?")
        .all(r.id, today) as { member_id: number }[]
    ).map((c) => c.member_id),
  }));
}

export function postMessage(input: {
  groupId: number;
  memberId: number;
  kind: string;
  content?: string;
  photoUrl?: string;
  mood?: string;
  promptId?: number;
}) {
  assertMemberInGroup(input.groupId, input.memberId);
  const info = db
    .prepare(
      `INSERT INTO messages (group_id, member_id, kind, content, photo_url, mood, prompt_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.groupId,
      input.memberId,
      input.kind,
      input.content ?? null,
      input.photoUrl ?? null,
      input.mood ?? null,
      input.promptId ?? null
    );
  return info.lastInsertRowid;
}

export function toggleReaction(groupId: number, messageId: number, memberId: number, emoji: string) {
  assertMemberInGroup(groupId, memberId);
  const msg = db
    .prepare("SELECT id FROM messages WHERE id = ? AND group_id = ?")
    .get(messageId, groupId);
  if (!msg) throw new Error("Message not found");

  const existing = db
    .prepare("SELECT id FROM reactions WHERE message_id = ? AND member_id = ? AND emoji = ?")
    .get(messageId, memberId, emoji) as { id: number } | undefined;
  if (existing) {
    db.prepare("DELETE FROM reactions WHERE id = ?").run(existing.id);
  } else {
    db.prepare("INSERT INTO reactions (message_id, member_id, emoji) VALUES (?, ?, ?)").run(
      messageId,
      memberId,
      emoji
    );
  }
}

export function completeReminder(groupId: number, reminderId: number, memberId: number) {
  assertMemberInGroup(groupId, memberId);
  const today = todayStr();
  try {
    db.prepare(
      "INSERT INTO reminder_completions (reminder_id, member_id, date) VALUES (?, ?, ?)"
    ).run(reminderId, memberId, today);
  } catch {
    return;
  }
  const reminder = db
    .prepare("SELECT * FROM reminders WHERE id = ? AND group_id = ?")
    .get(reminderId, groupId) as { title: string; emoji: string } | undefined;
  if (!reminder) return;
  const member = db.prepare("SELECT name FROM members WHERE id = ?").get(memberId) as {
    name: string;
  };
  db.prepare(
    "INSERT INTO messages (group_id, member_id, kind, content, reminder_id) VALUES (?, NULL, 'system', ?, ?)"
  ).run(groupId, `✅ ${member.name} completed: ${reminder.emoji} ${reminder.title}`, reminderId);
}

export function getEngagementReport(groupId: number) {
  const humans = getHumanMembers(groupId);
  const promptStats = db
    .prepare(
      `SELECT p.id, p.text, p.category, p.source, s.date,
        (SELECT COUNT(DISTINCT m.member_id) FROM messages m
          JOIN members mem ON mem.id = m.member_id AND mem.is_agent = 0
          WHERE m.prompt_id = p.id AND m.group_id = ?) AS responders,
        (SELECT COUNT(*) FROM messages m
          JOIN members mem ON mem.id = m.member_id AND mem.is_agent = 0
          WHERE m.prompt_id = p.id AND m.group_id = ?) AS responses,
        (SELECT COALESCE(AVG(LENGTH(m.content)), 0) FROM messages m
          JOIN members mem ON mem.id = m.member_id AND mem.is_agent = 0
          WHERE m.prompt_id = p.id AND m.group_id = ? AND m.content IS NOT NULL) AS avg_response_length,
        (SELECT COUNT(*) FROM reactions rx JOIN messages m ON m.id = rx.message_id
          WHERE m.prompt_id = p.id AND m.group_id = ?) AS reactions
       FROM prompts p JOIN prompt_schedule s ON s.prompt_id = p.id AND s.group_id = ?
       WHERE p.group_id = ?
       ORDER BY s.date ASC`
    )
    .all(groupId, groupId, groupId, groupId, groupId, groupId) as {
    id: number;
    text: string;
    category: string;
    source: string;
    date: string;
    responders: number;
    responses: number;
    avg_response_length: number;
    reactions: number;
  }[];

  const memberActivity = db
    .prepare(
      `SELECT mem.id, mem.name,
        (SELECT COUNT(*) FROM messages m WHERE m.member_id = mem.id) AS messages_sent,
        (SELECT COUNT(*) FROM reactions r WHERE r.member_id = mem.id) AS reactions_given,
        (SELECT MAX(m.created_at) FROM messages m WHERE m.member_id = mem.id) AS last_active
       FROM members mem WHERE mem.group_id = ? AND mem.is_agent = 0`
    )
    .all(groupId);

  const familySize = humans.length;
  const group = getGroup(groupId);
  return {
    group_id: groupId,
    group_name: group?.name,
    generated_at: new Date().toISOString(),
    family_size: familySize,
    prompts: promptStats.map((p) => ({
      ...p,
      completion_rate: familySize ? +(p.responders / familySize).toFixed(2) : 0,
      engagement_score: +(
        p.responders * 2 +
        p.responses +
        p.reactions +
        Math.min(p.avg_response_length / 40, 3)
      ).toFixed(2),
    })),
    member_activity: memberActivity,
    unused_prompts: db
      .prepare(
        `SELECT id, text, category, source FROM prompts
         WHERE group_id = ? AND id NOT IN (SELECT prompt_id FROM prompt_schedule WHERE group_id = ?)`
      )
      .all(groupId, groupId),
  };
}

export function addPrompt(
  groupId: number,
  text: string,
  category: string,
  source: string,
  rationale?: string
) {
  return db
    .prepare(
      "INSERT INTO prompts (group_id, text, category, source, rationale) VALUES (?, ?, ?, ?, ?)"
    )
    .run(groupId, text, category, source, rationale ?? null).lastInsertRowid;
}

export function listPrompts(groupId: number) {
  return db
    .prepare("SELECT * FROM prompts WHERE group_id = ? ORDER BY id DESC")
    .all(groupId);
}

export function addReminder(
  groupId: number,
  input: { title: string; emoji?: string; time: string; memberId?: number | null }
) {
  if (input.memberId) assertMemberInGroup(groupId, input.memberId);
  return db
    .prepare(
      "INSERT INTO reminders (group_id, title, emoji, time, member_id) VALUES (?, ?, ?, ?, ?)"
    )
    .run(groupId, input.title, input.emoji ?? "⏰", input.time, input.memberId ?? null)
    .lastInsertRowid;
}

export function deleteReminder(groupId: number, id: number) {
  db.prepare("UPDATE reminders SET active = 0 WHERE id = ? AND group_id = ?").run(id, groupId);
}

export function postAgentMessage(groupId: number, content: string) {
  db.prepare("INSERT INTO messages (group_id, member_id, kind, content) VALUES (?, ?, 'text', ?)").run(
    groupId,
    getAgentMemberId(groupId),
    content
  );
}

export function recordAgentRun(groupId: number, summary: string, promptsAdded: number) {
  db.prepare("INSERT INTO agent_runs (group_id, summary, prompts_added) VALUES (?, ?, ?)").run(
    groupId,
    summary,
    promptsAdded
  );
}

export function getAllGroupIds(): number[] {
  return (db.prepare("SELECT id FROM groups ORDER BY id").all() as { id: number }[]).map(
    (g) => g.id
  );
}
