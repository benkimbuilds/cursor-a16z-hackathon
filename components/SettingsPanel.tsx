"use client";

import { useEffect, useState } from "react";
import type { Group, Member, Prompt, Reminder } from "@/lib/types";
import { PROFILE_COLORS, PROFILE_EMOJIS } from "@/lib/constants";
import ProfileForm from "./ProfileForm";

export default function SettingsPanel({
  group,
  groupId,
  memberId,
  members,
  humanMembers,
  reminders,
  onClose,
  onChanged,
  onSwitchMember,
  onLeaveGroup,
}: {
  group: Group;
  groupId: number;
  memberId: number;
  members: Member[];
  humanMembers: Member[];
  reminders: Reminder[];
  onClose: () => void;
  onChanged: () => void;
  onSwitchMember: (memberId: number) => void;
  onLeaveGroup: () => void;
}) {
  const [tab, setTab] = useState<"group" | "reminders" | "prompts">("group");
  const [copied, setCopied] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmoji, setNewEmoji] = useState(PROFILE_EMOJIS[0]);
  const [newColor, setNewColor] = useState(PROFILE_COLORS[0]);
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const [rTitle, setRTitle] = useState("");
  const [rEmoji, setREmoji] = useState("⏰");
  const [rTime, setRTime] = useState("09:00");
  const [rMember, setRMember] = useState<string>("");

  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [pText, setPText] = useState("");
  const [pCategory, setPCategory] = useState("hobby");

  const auth = { groupId, memberId };
  const qs = `groupId=${groupId}&memberId=${memberId}`;

  useEffect(() => {
    fetch(`/api/prompts?${qs}`)
      .then((r) => r.json())
      .then((d) => setPrompts(d.prompts ?? []));
  }, [groupId, memberId, qs]);

  const copyCode = async () => {
    await navigator.clipboard.writeText(group.join_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const addReminder = async () => {
    if (!rTitle.trim()) return;
    await fetch("/api/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...auth,
        title: rTitle.trim(),
        emoji: rEmoji,
        time: rTime,
        memberId: rMember ? Number(rMember) : null,
      }),
    });
    setRTitle("");
    onChanged();
  };

  const removeReminder = async (id: number) => {
    await fetch("/api/reminders", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...auth, id }),
    });
    onChanged();
  };

  const addPrompt = async () => {
    if (!pText.trim()) return;
    await fetch("/api/prompts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...auth, text: pText.trim(), category: pCategory }),
    });
    setPText("");
    const d = await (await fetch(`/api/prompts?${qs}`)).json();
    setPrompts(d.prompts ?? []);
  };

  const addMember = async () => {
    setAdding(true);
    setAddError(null);
    try {
      const res = await fetch("/api/groups/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...auth,
          memberName: newName,
          emoji: newEmoji,
          color: newColor,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      onSwitchMember(data.member.id);
      onChanged();
    } catch (e) {
      setAddError(e instanceof Error ? e.message : "Failed");
      setAdding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="font-black text-lg">Settings</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-stone-100 font-bold text-stone-500"
          >
            ✕
          </button>
        </div>

        <div className="flex gap-2 px-5 pb-3 flex-wrap">
          {(
            [
              ["group", "👥 Group"],
              ["reminders", "⏰ Reminders"],
              ["prompts", "💬 Prompts"],
            ] as const
          ).map(([t, label]) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-extrabold transition-colors ${
                tab === t ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-500 hover:bg-stone-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto px-5 pb-6 space-y-3">
          {tab === "group" && !showAddMember && (
            <>
              <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
                <p className="text-xs font-extrabold text-stone-400 uppercase tracking-wider mb-1">
                  Invite code
                </p>
                <p className="text-sm text-stone-600 font-semibold mb-3">
                  Share this code so others can join <span className="font-black">{group.name}</span>
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-center text-2xl font-black tracking-[0.25em] bg-white rounded-xl py-3 border border-stone-200">
                    {group.join_code}
                  </code>
                  <button
                    onClick={copyCode}
                    className="h-12 px-4 rounded-xl bg-stone-900 text-white font-extrabold text-sm hover:bg-stone-700"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-extrabold text-stone-400 uppercase tracking-wider mb-2">
                  Switch profile on this device
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {humanMembers.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => onSwitchMember(m.id)}
                      className={`flex items-center gap-2 p-3 rounded-2xl border transition-all ${
                        m.id === memberId
                          ? "border-amber-400 bg-amber-50 ring-2 ring-amber-200"
                          : "border-stone-100 bg-stone-50 hover:border-amber-200"
                      }`}
                    >
                      <span
                        className="w-9 h-9 rounded-full flex items-center justify-center text-lg"
                        style={{ backgroundColor: m.color + "44" }}
                      >
                        {m.emoji}
                      </span>
                      <span className="font-bold text-sm truncate">{m.name}</span>
                      {m.id === memberId && (
                        <span className="ml-auto text-[10px] font-extrabold text-amber-600">YOU</span>
                      )}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setShowAddMember(true)}
                  className="mt-2 w-full h-11 rounded-2xl border border-dashed border-stone-300 text-sm font-extrabold text-stone-500 hover:border-amber-400 hover:text-amber-700"
                >
                  + Add someone on this device
                </button>
              </div>

              <button
                onClick={onLeaveGroup}
                className="w-full h-11 rounded-2xl text-sm font-extrabold text-rose-500 hover:bg-rose-50"
              >
                Leave group on this device
              </button>
            </>
          )}

          {tab === "group" && showAddMember && (
            <>
              <button
                onClick={() => setShowAddMember(false)}
                className="text-sm font-bold text-stone-400 hover:text-stone-600"
              >
                ← Back
              </button>
              <ProfileForm
                nameLabel="Their name"
                nameValue={newName}
                onNameChange={setNewName}
                emoji={newEmoji}
                onEmojiChange={setNewEmoji}
                color={newColor}
                onColorChange={setNewColor}
                submitLabel="Add & switch to them"
                onSubmit={addMember}
                loading={adding}
                error={addError}
              />
            </>
          )}

          {tab === "reminders" && (
            <>
              <div className="rounded-2xl border border-stone-200 p-3 space-y-2">
                <p className="text-xs font-extrabold text-stone-400 uppercase tracking-wider">
                  New reminder
                </p>
                <div className="flex gap-2">
                  <input
                    value={rEmoji}
                    onChange={(e) => setREmoji(e.target.value)}
                    className="w-12 h-10 text-center rounded-xl bg-stone-100 font-semibold outline-none focus:ring-2 ring-amber-300"
                  />
                  <input
                    value={rTitle}
                    onChange={(e) => setRTitle(e.target.value)}
                    placeholder="e.g. Take your medicine"
                    className="flex-1 h-10 px-3 rounded-xl bg-stone-100 font-semibold outline-none focus:ring-2 ring-amber-300"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="time"
                    value={rTime}
                    onChange={(e) => setRTime(e.target.value)}
                    className="h-10 px-3 rounded-xl bg-stone-100 font-semibold outline-none focus:ring-2 ring-amber-300"
                  />
                  <select
                    value={rMember}
                    onChange={(e) => setRMember(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-xl bg-stone-100 font-semibold outline-none focus:ring-2 ring-amber-300"
                  >
                    <option value="">👥 Whole group</option>
                    {humanMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.emoji} {m.name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={addReminder}
                    className="h-10 px-4 rounded-xl bg-stone-900 text-white font-extrabold text-sm hover:bg-stone-700"
                  >
                    Add
                  </button>
                </div>
              </div>

              {reminders.map((r) => {
                const who = r.member_id
                  ? humanMembers.find((m) => m.id === r.member_id)?.name
                  : "Whole group";
                return (
                  <div
                    key={r.id}
                    className="flex items-center gap-3 rounded-2xl border border-stone-100 bg-stone-50 px-3 py-2.5"
                  >
                    <span className="text-xl">{r.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm truncate">{r.title}</p>
                      <p className="text-xs text-stone-400 font-semibold">
                        {r.time} · {who} · {r.completedToday.length} done today
                      </p>
                    </div>
                    <button
                      onClick={() => removeReminder(r.id)}
                      className="text-xs font-extrabold text-rose-400 hover:text-rose-600"
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </>
          )}

          {tab === "prompts" && (
            <>
              <div className="rounded-2xl border border-stone-200 p-3 space-y-2">
                <p className="text-xs font-extrabold text-stone-400 uppercase tracking-wider">
                  New prompt (joins the rotation)
                </p>
                <input
                  value={pText}
                  onChange={(e) => setPText(e.target.value)}
                  placeholder="e.g. Show us your latest project!"
                  className="w-full h-10 px-3 rounded-xl bg-stone-100 font-semibold outline-none focus:ring-2 ring-amber-300"
                />
                <div className="flex gap-2">
                  <select
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-xl bg-stone-100 font-semibold outline-none focus:ring-2 ring-amber-300"
                  >
                    <option value="hobby">🎨 Hobby check-in</option>
                    <option value="question">💬 Question</option>
                    <option value="photo">📸 Photo</option>
                    <option value="emotion">💛 Emotional check-in</option>
                  </select>
                  <button
                    onClick={addPrompt}
                    className="h-10 px-4 rounded-xl bg-stone-900 text-white font-extrabold text-sm hover:bg-stone-700"
                  >
                    Add
                  </button>
                </div>
              </div>

              {prompts.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-stone-100 bg-stone-50 px-3 py-2.5"
                >
                  <p className="font-bold text-sm">{p.text}</p>
                  <p className="text-xs text-stone-400 font-semibold mt-0.5">
                    {p.category}
                    {p.source === "agent" && (
                      <span className="ml-2 text-violet-600 font-extrabold">· Agent Bond</span>
                    )}
                    {p.source === "user" && <span className="ml-2">· added by group</span>}
                  </p>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
