import type { Message } from "@/lib/types";

/** Merge by id so incremental polls append without losing history. */
export function mergeMessages(existing: Message[], incoming: Message[]): Message[] {
  if (incoming.length === 0) return existing;
  const byId = new Map(existing.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return Array.from(byId.values()).sort((a, b) => a.id - b.id);
}

export function lastMessageId(messages: Message[]): number {
  return messages.length ? messages[messages.length - 1].id : 0;
}
