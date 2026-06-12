"use client";

import { useEffect, useRef, useState } from "react";
import type { Member, Prompt } from "@/lib/types";

const MOODS = ["😄", "🙂", "😌", "😐", "😔", "😤", "😴", "🤩"];

export default function Composer({
  me,
  groupId,
  prompt,
  answeringPrompt,
  setAnsweringPrompt,
  onSent,
}: {
  me: Member;
  groupId: number;
  prompt: Prompt;
  answeringPrompt: boolean;
  setAnsweringPrompt: (v: boolean) => void;
  onSent: () => void;
}) {
  const [text, setText] = useState("");
  const [mood, setMood] = useState<string | null>(null);
  const [showMoods, setShowMoods] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (answeringPrompt) {
      inputRef.current?.focus();
      if (prompt.category === "emotion") setShowMoods(true);
      if (prompt.category === "photo") fileRef.current?.click();
    }
  }, [answeringPrompt, prompt.category]);

  const pickPhoto = (f: File | null) => {
    setPhoto(f);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(f ? URL.createObjectURL(f) : null);
  };

  const send = async () => {
    if (sending || (!text.trim() && !mood && !photo)) return;
    setSending(true);
    const promptId = answeringPrompt ? prompt.id : undefined;
    try {
      if (photo) {
        const form = new FormData();
        form.append("photo", photo);
        form.append("groupId", String(groupId));
        form.append("memberId", String(me.id));
        if (text.trim()) form.append("content", text.trim());
        if (promptId) form.append("promptId", String(promptId));
        await fetch("/api/messages", { method: "POST", body: form });
      } else {
        await fetch("/api/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            groupId,
            memberId: me.id,
            kind: mood ? "mood" : "text",
            content: text.trim() || undefined,
            mood: mood ?? undefined,
            promptId,
          }),
        });
      }
      setText("");
      setMood(null);
      pickPhoto(null);
      setShowMoods(false);
      setAnsweringPrompt(false);
      onSent();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="border-t border-amber-100 bg-white/90 backdrop-blur px-2 sm:px-4 pt-2 safe-bottom pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {/* prompt chip */}
      {answeringPrompt && (
        <div className="flex items-center gap-2 mb-2 text-xs font-bold">
          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 truncate">
            📌 Answering: {prompt.text}
          </span>
          <button
            onClick={() => setAnsweringPrompt(false)}
            className="text-stone-400 hover:text-stone-600 shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* photo preview */}
      {photoPreview && (
        <div className="relative inline-block mb-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoPreview} alt="preview" className="h-20 rounded-xl object-cover" />
          <button
            onClick={() => pickPhoto(null)}
            className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-stone-800 text-white text-[10px] font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* mood row */}
      {showMoods && (
        <div className="flex gap-1.5 mb-2 px-1">
          {MOODS.map((m) => (
            <button
              key={m}
              onClick={() => setMood(mood === m ? null : m)}
              className={`text-2xl p-1 rounded-xl transition-all ${
                mood === m ? "bg-amber-100 scale-110" : "hover:bg-stone-100"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          title="Attach a photo"
          className="w-10 h-10 rounded-full bg-stone-100 active:bg-amber-100 flex items-center justify-center text-lg transition-colors shrink-0 touch-manipulation"
        >
          📷
        </button>
        <button
          type="button"
          onClick={() => setShowMoods((v) => !v)}
          title="Mood check-in"
          className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-colors shrink-0 touch-manipulation ${
            showMoods || mood ? "bg-amber-100" : "bg-stone-100 active:bg-amber-100"
          }`}
        >
          {mood ?? "💛"}
        </button>
        <button
          type="button"
          onClick={() => setAnsweringPrompt(!answeringPrompt)}
          title="Count this message toward today's prompt"
          className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-colors shrink-0 touch-manipulation ${
            answeringPrompt ? "bg-amber-100" : "bg-stone-100 active:bg-amber-100"
          }`}
        >
          📌
        </button>
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder={`Message as ${me.name}…`}
          className="flex-1 min-w-0 h-11 px-4 rounded-full bg-stone-100 focus:bg-white border border-transparent focus:border-amber-300 outline-none text-[15px] font-semibold transition-colors"
        />
        <button
          type="button"
          onClick={send}
          disabled={sending || (!text.trim() && !mood && !photo)}
          className="h-11 px-4 sm:px-5 rounded-full bg-stone-900 text-white font-extrabold text-sm disabled:opacity-30 active:bg-stone-700 transition-all shrink-0 touch-manipulation"
        >
          Send
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => pickPhoto(e.target.files?.[0] ?? null)}
        />
      </div>
    </div>
  );
}
