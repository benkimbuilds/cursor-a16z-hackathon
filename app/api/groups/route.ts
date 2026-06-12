import { NextRequest, NextResponse } from "next/server";
import { PROFILE_COLORS, PROFILE_EMOJIS } from "@/lib/constants";
import { createGroup } from "@/lib/store";
import { apiError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { group, member } = createGroup({
      groupName: body.groupName,
      memberName: body.memberName,
      emoji: body.emoji || PROFILE_EMOJIS[0],
      color: body.color || PROFILE_COLORS[0],
    });
    return NextResponse.json({
      group: { id: group.id, name: group.name, join_code: group.join_code },
      member: {
        id: member.id,
        group_id: member.group_id,
        name: member.name,
        emoji: member.emoji,
        color: member.color,
        is_agent: member.is_agent,
      },
    });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : "Could not create group");
  }
}
