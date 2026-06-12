"use client";

import { PROFILE_COLORS, PROFILE_EMOJIS } from "@/lib/constants";

export default function ProfileForm({
  nameLabel,
  nameValue,
  onNameChange,
  emoji,
  onEmojiChange,
  color,
  onColorChange,
  submitLabel,
  onSubmit,
  loading,
  error,
}: {
  nameLabel: string;
  nameValue: string;
  onNameChange: (v: string) => void;
  emoji: string;
  onEmojiChange: (v: string) => void;
  color: string;
  onColorChange: (v: string) => void;
  submitLabel: string;
  onSubmit: () => void;
  loading?: boolean;
  error?: string | null;
}) {
  return (
    <div className="space-y-5">
      <div>
        <label className="text-xs font-extrabold text-stone-400 uppercase tracking-widest">
          {nameLabel}
        </label>
        <input
          value={nameValue}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="Your name"
          maxLength={32}
          className="mt-2 w-full h-12 px-4 rounded-2xl bg-white border border-stone-200 font-bold text-lg outline-none focus:ring-2 ring-amber-300"
          autoFocus
        />
      </div>

      <div>
        <label className="text-xs font-extrabold text-stone-400 uppercase tracking-widest">
          Pick an avatar
        </label>
        <div className="mt-2 grid grid-cols-8 gap-2">
          {PROFILE_EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => onEmojiChange(e)}
              className={`h-10 rounded-xl text-xl transition-all ${
                emoji === e ? "bg-amber-100 ring-2 ring-amber-400 scale-110" : "bg-white hover:bg-stone-50"
              }`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs font-extrabold text-stone-400 uppercase tracking-widest">
          Your color
        </label>
        <div className="mt-2 flex gap-2 flex-wrap">
          {PROFILE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onColorChange(c)}
              className={`w-9 h-9 rounded-full transition-all ${color === c ? "ring-2 ring-offset-2 ring-stone-400 scale-110" : ""}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>

      {/* preview */}
      <div className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-stone-100">
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center text-3xl"
          style={{ backgroundColor: color + "44" }}
        >
          {emoji}
        </div>
        <div>
          <p className="font-black text-lg">{nameValue.trim() || "Your name"}</p>
          <p className="text-xs font-semibold text-stone-400">This is how you&apos;ll appear in chat</p>
        </div>
      </div>

      {error && (
        <p className="text-sm font-bold text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">{error}</p>
      )}

      <button
        type="button"
        onClick={onSubmit}
        disabled={loading || !nameValue.trim()}
        className="w-full h-12 rounded-2xl bg-stone-900 text-white font-extrabold disabled:opacity-40 hover:bg-stone-700 transition-colors"
      >
        {loading ? "Setting up…" : submitLabel}
      </button>
    </div>
  );
}
