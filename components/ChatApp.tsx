"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AppState, Member, Message, Session } from "@/lib/types";
import { loadSession, saveSession, clearSession } from "@/lib/types";
import { mergeMessages, lastMessageId } from "@/lib/messages";
import Onboarding from "./Onboarding";
import PromptCard from "./PromptCard";
import MessageBubble from "./MessageBubble";
import Composer from "./Composer";
import SettingsPanel from "./SettingsPanel";
import LoadingScreen from "./LoadingScreen";

function authQuery(session: Session, extra: Record<string, string> = {}) {
  return new URLSearchParams({
    groupId: String(session.groupId),
    memberId: String(session.memberId),
    ...extra,
    _: String(Date.now()),
  });
}

export default function ChatApp() {
  const [mounted, setMounted] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [state, setState] = useState<AppState | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [answeringPrompt, setAnsweringPrompt] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastIdRef = useRef(0);
  const pollCountRef = useRef(0);

  useEffect(() => {
    setSession(loadSession());
    setMounted(true);
  }, []);

  const me = state?.members.find((m) => m.id === session?.memberId) ?? null;
  const humanMembers = state?.members.filter((m) => !m.is_agent) ?? [];

  const applyMessages = useCallback((next: Message[]) => {
    setMessages(next);
    lastIdRef.current = lastMessageId(next);
  }, []);

  const fullSync = useCallback(async () => {
    if (!session) return;
    try {
      const res = await fetch(`/api/state?${authQuery(session, { since: "0" })}`, {
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 404) {
        clearSession();
        setSession(null);
        setState(null);
        applyMessages([]);
        return;
      }
      if (!res.ok) return;
      const data: AppState = await res.json();
      setState(data);
      applyMessages(data.messages);
    } catch {
      /* retry on next poll */
    }
  }, [session, applyMessages]);

  const pollNewMessages = useCallback(async () => {
    if (!session) return;
    try {
      const since = lastIdRef.current;
      const res = await fetch(
        `/api/messages?${authQuery(session, { since: String(since) })}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = (await res.json()) as { messages: Message[] };
      if (data.messages.length > 0) {
        setMessages((prev) => {
          const merged = mergeMessages(prev, data.messages);
          lastIdRef.current = lastMessageId(merged);
          return merged;
        });
      }
    } catch {
      /* retry */
    }
  }, [session]);

  const sync = useCallback(async () => {
    pollCountRef.current += 1;
    // Full sync every 6 polls (~6s) for prompt bar, reactions, members
    if (pollCountRef.current === 1 || pollCountRef.current % 6 === 0) {
      await fullSync();
    } else {
      await pollNewMessages();
    }
  }, [fullSync, pollNewMessages]);

  useEffect(() => {
    if (!session) return;
    pollCountRef.current = 0;
    fullSync();
    const interval = setInterval(sync, 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") fullSync();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", fullSync);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", fullSync);
    };
  }, [session, fullSync, sync]);

  const prevCount = useRef(0);
  useEffect(() => {
    if (messages.length !== prevCount.current) {
      prevCount.current = messages.length;
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  if (!mounted) return <LoadingScreen />;

  if (!session) {
    return (
      <Onboarding
        onComplete={(s) => {
          setSession(s);
          saveSession(s);
        }}
      />
    );
  }

  if (!state || !me) return <LoadingScreen />;

  const memberById = new Map(state.members.map((m) => [m.id, m]));

  const copyJoinCode = async () => {
    await navigator.clipboard.writeText(state.group.join_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="h-[100dvh] flex flex-col max-w-2xl mx-auto bg-[#fdfaf5] shadow-2xl shadow-amber-900/5 safe-x">
      <header className="px-2 sm:px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] border-b border-amber-100 bg-white/80 backdrop-blur flex items-center gap-2.5 sm:gap-3 z-10">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-rose-400 flex items-center justify-center text-xl shadow-md shadow-amber-200">
          🤝
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-black text-lg leading-tight tracking-tight truncate">
            {state.group.name}
          </h1>
          <button
            type="button"
            onClick={copyJoinCode}
            className="text-xs text-stone-500 font-bold truncate hover:text-amber-700 text-left"
            title="Tap to copy invite code"
          >
            Code: {state.group.join_code}
            {copiedCode ? " · copied!" : " · tap to copy"}
          </button>
        </div>
        <div className="flex -space-x-2 shrink-0 max-[380px]:hidden">
          {humanMembers.map((m) => (
            <div
              key={m.id}
              title={m.name}
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm ring-2 ring-white"
              style={{ backgroundColor: m.color + "33" }}
            >
              {m.emoji}
            </div>
          ))}
        </div>
        <button
          onClick={() => setSettingsOpen(true)}
          className="w-9 h-9 rounded-xl hover:bg-amber-50 flex items-center justify-center text-lg transition-colors"
          title="Settings"
        >
          ⚙️
        </button>
      </header>

      {humanMembers.length < 2 && (
        <div className="mx-2 sm:mx-4 mt-2 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 leading-relaxed">
          You&apos;re the only one here — share code{" "}
          <button type="button" onClick={copyJoinCode} className="font-black underline">
            {state.group.join_code}
          </button>{" "}
          so others can join this same group.
        </div>
      )}

      <PromptCard
        prompt={state.todaysPrompt}
        completions={state.promptCompletions}
        members={humanMembers}
        me={me}
        onAnswer={() => setAnsweringPrompt(true)}
      />

      <main className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-4 overscroll-contain">
        {messages.map((msg, i) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            member={msg.member_id ? memberById.get(msg.member_id) : undefined}
            me={me}
            prevSameSender={
              i > 0 &&
              messages[i - 1].member_id === msg.member_id &&
              messages[i - 1].kind !== "system"
            }
            reminders={state.reminders}
            onReact={async (emoji) => {
              await fetch("/api/reactions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  groupId: session.groupId,
                  memberId: me.id,
                  messageId: msg.id,
                  emoji,
                }),
              });
              fullSync();
            }}
            onCompleteReminder={async (reminderId) => {
              await fetch("/api/reminders/complete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  groupId: session.groupId,
                  memberId: me.id,
                  reminderId,
                }),
              });
              fullSync();
            }}
          />
        ))}
        <div ref={bottomRef} />
      </main>

      <Composer
        me={me}
        groupId={session.groupId}
        prompt={state.todaysPrompt}
        answeringPrompt={answeringPrompt}
        setAnsweringPrompt={setAnsweringPrompt}
        onSent={fullSync}
      />

      {settingsOpen && (
        <SettingsPanel
          group={state.group}
          groupId={session.groupId}
          memberId={me.id}
          members={state.members}
          humanMembers={humanMembers}
          reminders={state.reminders}
          onClose={() => setSettingsOpen(false)}
          onChanged={fullSync}
          onSwitchMember={(memberId) => {
            const next = { groupId: session.groupId, memberId };
            saveSession(next);
            setSession(next);
            setSettingsOpen(false);
          }}
          onLeaveGroup={() => {
            clearSession();
            setSession(null);
            setState(null);
            setSettingsOpen(false);
          }}
        />
      )}
    </div>
  );
}
