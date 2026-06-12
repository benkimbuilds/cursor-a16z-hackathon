import { NextResponse } from "next/server";

const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

export function jsonResponse(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: NO_CACHE });
}

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: NO_CACHE });
}

export function parseGroupMember(body: { groupId?: unknown; memberId?: unknown }) {
  const groupId = Number(body.groupId);
  const memberId = Number(body.memberId);
  if (!groupId || !memberId) return null;
  return { groupId, memberId };
}

export function parseGroupMemberFromSearch(params: URLSearchParams) {
  const groupId = Number(params.get("groupId"));
  const memberId = Number(params.get("memberId"));
  if (!groupId || !memberId) return null;
  return { groupId, memberId };
}
