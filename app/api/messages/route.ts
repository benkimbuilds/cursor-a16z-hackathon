import { NextRequest } from "next/server";
import { postMessage, getMessages, assertMemberInGroup } from "@/lib/store";
import { apiError, parseGroupMember, parseGroupMemberFromSearch, jsonResponse } from "@/lib/api";
import { getUploadsDir } from "@/lib/paths";
import path from "path";
import fs from "fs/promises";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ctx = parseGroupMemberFromSearch(req.nextUrl.searchParams);
  if (!ctx) return apiError("groupId and memberId required");
  try {
    assertMemberInGroup(ctx.groupId, ctx.memberId);
  } catch {
    return apiError("Invalid session", 401);
  }
  const sinceId = Number(req.nextUrl.searchParams.get("since") ?? 0);
  return jsonResponse({ messages: getMessages(ctx.groupId, sinceId) });
}

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const groupId = Number(form.get("groupId"));
    const memberId = Number(form.get("memberId"));
    if (!groupId || !memberId) return apiError("groupId and memberId required");
    try {
      assertMemberInGroup(groupId, memberId);
    } catch {
      return apiError("Invalid session", 401);
    }

    const file = form.get("photo") as File | null;
    const content = (form.get("content") as string) || undefined;
    const promptId = form.get("promptId") ? Number(form.get("promptId")) : undefined;

    let photoUrl: string | undefined;
    if (file && file.size > 0) {
      const uploadsDir = getUploadsDir();
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      await fs.writeFile(path.join(uploadsDir, filename), Buffer.from(await file.arrayBuffer()));
      photoUrl = `/api/uploads/${filename}`;
    }

    const id = postMessage({ groupId, memberId, kind: "photo", content, photoUrl, promptId });
    return jsonResponse({ id });
  }

  const body = await req.json();
  const ctx = parseGroupMember(body);
  if (!ctx) return apiError("groupId and memberId required");
  try {
    assertMemberInGroup(ctx.groupId, ctx.memberId);
  } catch {
    return apiError("Invalid session", 401);
  }

  const id = postMessage({
    groupId: ctx.groupId,
    memberId: ctx.memberId,
    kind: body.kind ?? "text",
    content: body.content,
    mood: body.mood,
    promptId: body.promptId,
  });
  return jsonResponse({ id });
}
