import { NextRequest, NextResponse } from "next/server";
import { addPrompt, listPrompts, assertMemberInGroup } from "@/lib/store";
import { apiError, parseGroupMember, parseGroupMemberFromSearch } from "@/lib/api";

export async function GET(req: NextRequest) {
  const ctx = parseGroupMemberFromSearch(req.nextUrl.searchParams);
  if (!ctx) return apiError("groupId and memberId required");
  try {
    assertMemberInGroup(ctx.groupId, ctx.memberId);
  } catch {
    return apiError("Invalid session", 401);
  }
  return NextResponse.json({ prompts: listPrompts(ctx.groupId) });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const ctx = parseGroupMember(body);
  if (!ctx) return apiError("groupId and memberId required");
  try {
    assertMemberInGroup(ctx.groupId, ctx.memberId);
  } catch {
    return apiError("Invalid session", 401);
  }

  const id = addPrompt(ctx.groupId, body.text, body.category ?? "hobby", "user");
  return NextResponse.json({ id });
}
