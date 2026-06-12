import { NextRequest, NextResponse } from "next/server";
import { toggleReaction, assertMemberInGroup } from "@/lib/store";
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

  toggleReaction(ctx.groupId, body.messageId, ctx.memberId, body.emoji);
  return NextResponse.json({ ok: true });
}
