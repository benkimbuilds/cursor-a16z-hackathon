"use client";

import { useState } from "react";
import type { Group, Member, Session } from "@/lib/types";
import { saveSession } from "@/lib/types";
import { PROFILE_COLORS, PROFILE_EMOJIS } from "@/lib/constants";
import ProfileForm from "./ProfileForm";

type Step =
  | { kind: "home" }
  | { kind: "create-group" }
  | { kind: "create-profile"; groupName: string }
  | { kind: "join-code" }
  | { kind: "join-profile"; joinCode: string };

export default function Onboarding({ onComplete }: { onComplete: (session: Session) => void }) {
  const [step, setStep] = useState<Step>({ kind: "home" });
  const [groupName, setGroupName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [memberName, setMemberName] = useState("");
  const [emoji, setEmoji] = useState(PROFILE_EMOJIS[0]);
  const [color, setColor] = useState(PROFILE_COLORS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdGroup, setCreatedGroup] = useState<Group | null>(null);

  const finish = (group: Group, member: Member) => {
    const session = { groupId: group.id, memberId: member.id };
    saveSession(session);
    onComplete(session);
  };

  const createGroupFlow = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupName, memberName, emoji, color }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create group");
      setCreatedGroup(data.group);
      finish(data.group, data.member);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setLoading(false);
    }
  };

  const joinGroupFlow = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/groups/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinCode, memberName, emoji, color }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to join group");
      finish(data.group, data.member);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center px-5 safe-x safe-bottom py-8 bg-gradient-to-b from-[#fdfaf5] to-amber-50">
      <div className="w-full max-w-md">
        {step.kind === "home" && (
          <>
            <div className="text-center mb-10">
              <div className="text-6xl mb-4">🤝</div>
              <h1 className="text-4xl font-black tracking-tight">Agent Bond</h1>
              <p className="text-stone-500 mt-2 font-semibold max-w-xs mx-auto">
                Daily check-ins for your family, friend group, or team.
              </p>
            </div>
            <div className="space-y-3">
              <button
                onClick={() => setStep({ kind: "create-group" })}
                className="w-full p-5 rounded-3xl bg-white border border-amber-100 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all text-left"
              >
                <p className="font-black text-lg">Create a group</p>
                <p className="text-sm text-stone-500 font-semibold mt-1">
                  Start fresh and invite others with a join code
                </p>
              </button>
              <button
                onClick={() => setStep({ kind: "join-code" })}
                className="w-full p-5 rounded-3xl bg-white border border-amber-100 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all text-left"
              >
                <p className="font-black text-lg">Join a group</p>
                <p className="text-sm text-stone-500 font-semibold mt-1">
                  Enter a code from someone who already created the group
                </p>
              </button>
            </div>
          </>
        )}

        {step.kind === "create-group" && (
          <>
            <button
              onClick={() => setStep({ kind: "home" })}
              className="text-sm font-bold text-stone-400 hover:text-stone-600 mb-6"
            >
              ← Back
            </button>
            <h2 className="text-2xl font-black mb-1">Create your group</h2>
            <p className="text-stone-500 font-semibold text-sm mb-6">
              Give your family or group a name. You&apos;ll get a code to share.
            </p>
            <input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="e.g. The Chen Family"
              maxLength={64}
              className="w-full h-12 px-4 rounded-2xl bg-white border border-stone-200 font-bold text-lg outline-none focus:ring-2 ring-amber-300 mb-4"
              autoFocus
            />
            <button
              onClick={() => {
                if (!groupName.trim()) return;
                setStep({ kind: "create-profile", groupName: groupName.trim() });
              }}
              disabled={!groupName.trim()}
              className="w-full h-12 rounded-2xl bg-stone-900 text-white font-extrabold disabled:opacity-40"
            >
              Continue →
            </button>
          </>
        )}

        {step.kind === "create-profile" && (
          <>
            <button
              onClick={() => setStep({ kind: "create-group" })}
              className="text-sm font-bold text-stone-400 hover:text-stone-600 mb-6"
            >
              ← Back
            </button>
            <h2 className="text-2xl font-black mb-1">Set up your profile</h2>
            <p className="text-stone-500 font-semibold text-sm mb-6">
              Creating <span className="text-stone-800">{step.groupName}</span>
            </p>
            <ProfileForm
              nameLabel="Your name"
              nameValue={memberName}
              onNameChange={setMemberName}
              emoji={emoji}
              onEmojiChange={setEmoji}
              color={color}
              onColorChange={setColor}
              submitLabel="Create group & enter chat"
              onSubmit={createGroupFlow}
              loading={loading}
              error={error}
            />
            {createdGroup && (
              <p className="mt-4 text-center text-sm font-bold text-emerald-600">
                Group code: {createdGroup.join_code}
              </p>
            )}
          </>
        )}

        {step.kind === "join-code" && (
          <>
            <button
              onClick={() => setStep({ kind: "home" })}
              className="text-sm font-bold text-stone-400 hover:text-stone-600 mb-6"
            >
              ← Back
            </button>
            <h2 className="text-2xl font-black mb-1">Join a group</h2>
            <p className="text-stone-500 font-semibold text-sm mb-6">
              Enter the 6-character code shared by your group admin.
            </p>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
              placeholder="ABC123"
              className="w-full h-14 px-4 rounded-2xl bg-white border border-stone-200 font-black text-2xl tracking-[0.3em] text-center outline-none focus:ring-2 ring-amber-300 mb-4 uppercase"
              autoFocus
            />
            <button
              onClick={() => {
                if (joinCode.length < 6) return;
                setStep({ kind: "join-profile", joinCode });
              }}
              disabled={joinCode.length < 6}
              className="w-full h-12 rounded-2xl bg-stone-900 text-white font-extrabold disabled:opacity-40"
            >
              Continue →
            </button>
          </>
        )}

        {step.kind === "join-profile" && (
          <>
            <button
              onClick={() => setStep({ kind: "join-code" })}
              className="text-sm font-bold text-stone-400 hover:text-stone-600 mb-6"
            >
              ← Back
            </button>
            <h2 className="text-2xl font-black mb-1">Set up your profile</h2>
            <p className="text-stone-500 font-semibold text-sm mb-6">
              Joining with code <span className="font-black text-stone-800">{step.joinCode}</span>
            </p>
            <ProfileForm
              nameLabel="Your name"
              nameValue={memberName}
              onNameChange={setMemberName}
              emoji={emoji}
              onEmojiChange={setEmoji}
              color={color}
              onColorChange={setColor}
              submitLabel="Join group & enter chat"
              onSubmit={joinGroupFlow}
              loading={loading}
              error={error}
            />
          </>
        )}
      </div>
    </div>
  );
}
