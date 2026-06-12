import { NextRequest, NextResponse } from "next/server";
import { getEngagementReport, assertMemberInGroup } from "@/lib/store";
import { apiError, parseGroupMemberFromSearch } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ctx = parseGroupMemberFromSearch(req.nextUrl.searchParams);
  if (!ctx) return apiError("groupId and memberId required");
  try {
    assertMemberInGroup(ctx.groupId, ctx.memberId);
  } catch {
    return apiError("Invalid session", 401);
  }
  return NextResponse.json(getEngagementReport(ctx.groupId));
}
