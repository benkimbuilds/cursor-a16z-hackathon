import { NextRequest } from "next/server";
import {
  ensureTodaysPrompt,
  getMembers,
  getMessages,
  getPromptCompletions,
  getReminders,
  tickReminders,
  assertMemberInGroup,
  getGroup,
} from "@/lib/store";
import { apiError, parseGroupMemberFromSearch, jsonResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ctx = parseGroupMemberFromSearch(req.nextUrl.searchParams);
  if (!ctx) return apiError("groupId and memberId required");

  try {
    assertMemberInGroup(ctx.groupId, ctx.memberId);
  } catch {
    return apiError("Invalid session", 401);
  }

  const group = getGroup(ctx.groupId);
  if (!group) return apiError("Group not found", 404);

  tickReminders(ctx.groupId);
  const prompt = ensureTodaysPrompt(ctx.groupId);
  const sinceId = Number(req.nextUrl.searchParams.get("since") ?? 0);

  return jsonResponse({
    group: { id: group.id, name: group.name, join_code: group.join_code },
    members: getMembers(ctx.groupId),
    messages: getMessages(ctx.groupId, sinceId),
    todaysPrompt: prompt,
    promptCompletions: getPromptCompletions(ctx.groupId, prompt.id),
    reminders: getReminders(ctx.groupId),
  });
}
