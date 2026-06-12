import { NextRequest, NextResponse } from "next/server";
import { completeReminder, assertMemberInGroup } from "@/lib/store";
import { apiError, parseGroupMember } from "@/lib/api";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const ctx = parseGroupMember(body);
  if (!ctx) return apiError("groupId and memberId required");
  try {
    assertMemberInGroup(ctx.groupId, ctx.memberId);
  } catch {
    return apiError("Invalid session", 401);
  }

  completeReminder(ctx.groupId, body.reminderId, ctx.memberId);
  return NextResponse.json({ ok: true });
}
