"use client";

import type { Member, Prompt } from "@/lib/types";

const CATEGORY_META: Record<string, { label: string; chip: string }> = {
  photo: { label: "📸 Photo", chip: "bg-sky-100 text-sky-700" },
  question: { label: "💬 Question", chip: "bg-amber-100 text-amber-700" },
  emotion: { label: "💛 Emotional check-in", chip: "bg-rose-100 text-rose-700" },
  hobby: { label: "🎨 Hobby", chip: "bg-emerald-100 text-emerald-700" },
};

export default function PromptCard({
  prompt,
  completions,
  members,
  me,
  onAnswer,
}: {
  prompt: Prompt;
  completions: number[];
  members: Member[];
  me: Member;
  onAnswer: () => void;
}) {
  const meta = CATEGORY_META[prompt.category] ?? CATEGORY_META.question;
  const iDid = completions.includes(me.id);
  const pct = members.length ? Math.round((completions.length / members.length) * 100) : 0;

  return (
    <div className="mx-2 sm:mx-4 mt-3 rounded-2xl border border-amber-200/70 bg-gradient-to-br from-white to-amber-50 shadow-sm px-4 py-3.5">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${meta.chip}`}>
          {meta.label}
        </span>
        <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
          Today&apos;s check-in
        </span>
        {prompt.source === "agent" && (
          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">
            ✨ by Agent Bond
          </span>
        )}
      </div>
      <p className="font-bold text-[15px] leading-snug">{prompt.text}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-3">
        <div className="flex -space-x-1.5">
          {members.map((m) => {
            const done = completions.includes(m.id);
            return (
              <div
                key={m.id}
                title={`${m.name}${done ? " ✓" : ""}`}
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ring-2 ring-white transition-all ${
                  done ? "" : "grayscale opacity-35"
                }`}
                style={{ backgroundColor: m.color + "44" }}
              >
                {done ? m.emoji : m.emoji}
              </div>
            );
          })}
        </div>
        <div className="flex-1">
          <div className="h-1.5 rounded-full bg-amber-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-400 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <span className="text-xs font-extrabold text-stone-500 whitespace-nowrap">
          {completions.length}/{members.length} done
        </span>
        {!iDid && (
          <button
            onClick={onAnswer}
            className="text-xs font-extrabold px-3 py-1.5 rounded-full bg-stone-900 text-white hover:bg-stone-700 transition-colors whitespace-nowrap"
          >
            Check in →
          </button>
        )}
        {iDid && <span className="text-xs font-extrabold text-emerald-600">✓ You did it</span>}
      </div>
    </div>
  );
}
