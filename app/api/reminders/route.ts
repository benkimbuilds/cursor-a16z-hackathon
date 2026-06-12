import { NextRequest, NextResponse } from "next/server";
import { addReminder, deleteReminder, getReminders, assertMemberInGroup } from "@/lib/store";
import { apiError, parseGroupMember, parseGroupMemberFromSearch } from "@/lib/api";

export async function GET(req: NextRequest) {
  const ctx = parseGroupMemberFromSearch(req.nextUrl.searchParams);
  if (!ctx) return apiError("groupId and memberId required");
  try {
    assertMemberInGroup(ctx.groupId, ctx.memberId);
  } catch {
    return apiError("Invalid session", 401);
  }
  return NextResponse.json({ reminders: getReminders(ctx.groupId) });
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

  const id = addReminder(ctx.groupId, {
    title: body.title,
    emoji: body.emoji,
    time: body.time,
    memberId: body.memberId ?? null,
  });
  return NextResponse.json({ id });
}

export async function DELETE(req: NextRequest) {
  const body = await req.json();
  const ctx = parseGroupMember(body);
  if (!ctx) return apiError("groupId and memberId required");
  try {
    assertMemberInGroup(ctx.groupId, ctx.memberId);
  } catch {
    return apiError("Invalid session", 401);
  }

  deleteReminder(ctx.groupId, body.id);
  return NextResponse.json({ ok: true });
}
