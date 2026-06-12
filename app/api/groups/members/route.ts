import { NextRequest, NextResponse } from "next/server";
import { addMemberToGroup, assertMemberInGroup } from "@/lib/store";
import { PROFILE_COLORS, PROFILE_EMOJIS } from "@/lib/constants";
import { apiError, parseGroupMember } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ctx = parseGroupMember(body);
    if (!ctx) return apiError("groupId and memberId required");
    assertMemberInGroup(ctx.groupId, ctx.memberId);

    const member = addMemberToGroup(ctx.groupId, ctx.memberId, {
      memberName: body.memberName,
      emoji: body.emoji || PROFILE_EMOJIS[0],
      color: body.color || PROFILE_COLORS[0],
    });
    return NextResponse.json({ member });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : "Could not add member");
  }
}
