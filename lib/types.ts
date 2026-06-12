export type Group = { id: number; name: string; join_code: string };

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

export type Session = {
  groupId: number;
  memberId: number;
};

export type AppState = {
  group: Group;
  members: Member[];
  messages: Message[];
  todaysPrompt: Prompt;
  promptCompletions: number[];
  reminders: Reminder[];
};

export const SESSION_KEY = "agentbond.session";

export function loadSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (typeof s.groupId === "number" && typeof s.memberId === "number") return s;
  } catch {
    /* ignore */
  }
  return null;
}

export function saveSession(session: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}
