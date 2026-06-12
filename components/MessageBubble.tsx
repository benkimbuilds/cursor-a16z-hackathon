"use client";

import { useEffect, useRef, useState } from "react";
import type { Member, Message, Reminder } from "@/lib/types";

const QUICK_REACTIONS = ["❤️", "😂", "👍", "🥹", "🎉"];

function formatTime(createdAt: string) {
  return new Date(createdAt.replace(" ", "T") + "Z").toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function MessageBubble({
  message,
  member,
  me,
  prevSameSender,
  reminders,
  onReact,
  onCompleteReminder,
}: {
  message: Message;
  member?: Member;
  me: Member;
  prevSameSender: boolean;
  reminders: Reminder[];
  onReact: (emoji: string) => void;
  onCompleteReminder: (reminderId: number) => void;
}) {
  const [showPicker, setShowPicker] = useState(false);
  const [time, setTime] = useState("");
  const bubbleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTime(formatTime(message.created_at));
  }, [message.created_at]);

  useEffect(() => {
    if (!showPicker) return;
    const close = (e: MouseEvent | TouchEvent) => {
      if (bubbleRef.current && !bubbleRef.current.contains(e.target as Node)) {
        setShowPicker(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
    };
  }, [showPicker]);

  // ---- system messages (reminders, completions) ----
  if (message.kind === "system") {
    const reminder = message.reminder_id
      ? reminders.find((r) => r.id === message.reminder_id)
      : undefined;
    const isReminderPing = !message.content?.startsWith("✅");
    const forMe = reminder && (reminder.member_id === null || reminder.member_id === me.id);
    const iCompleted = reminder?.completedToday.includes(me.id);
    const showDone = reminder && isReminderPing && forMe && !iCompleted;

    return (
      <div className="flex justify-center msg-enter px-1">
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-stone-500 bg-stone-100/80 border border-stone-200/60 px-4 py-2 rounded-2xl max-w-[95%]">
          <span className="text-center">{message.content}</span>
          {showDone && (
            <button
              type="button"
              onClick={() => onCompleteReminder(reminder.id)}
              className="px-3 py-1.5 rounded-full bg-emerald-500 text-white font-extrabold active:bg-emerald-600 transition-colors touch-manipulation"
            >
              Mark done ✓
            </button>
          )}
        </div>
      </div>
    );
  }

  const isMe = message.member_id === me.id;

  return (
    <div className={`flex gap-2.5 msg-enter px-0.5 ${isMe ? "flex-row-reverse" : ""}`}>
      {!isMe && (
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 self-end ${
            prevSameSender ? "invisible" : ""
          }`}
          style={{ backgroundColor: (member?.color ?? "#ccc") + "44" }}
        >
          {member?.emoji}
        </div>
      )}
      <div className={`max-w-[82%] sm:max-w-[75%] flex flex-col ${isMe ? "items-end" : "items-start"}`}>
        {!prevSameSender && !isMe && (
          <span className="text-[11px] font-extrabold text-stone-400 ml-2 mb-0.5">
            {member?.name}
          </span>
        )}
        <div ref={bubbleRef} className="relative group max-w-full">
          <div
            className={`relative px-4 py-2.5 rounded-2xl text-[15px] font-semibold leading-snug shadow-sm ${
              isMe
                ? "bg-gradient-to-br from-amber-500 to-orange-500 text-white rounded-br-md"
                : "bg-white border border-stone-200/80 rounded-bl-md"
            }`}
          >
            {message.prompt_id && (
              <div
                className={`text-[10px] font-extrabold mb-0.5 ${isMe ? "text-amber-100" : "text-amber-600"}`}
              >
                📌 prompt check-in
              </div>
            )}
            {message.mood && <span className="text-2xl mr-1.5 align-middle">{message.mood}</span>}
            {message.photo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={message.photo_url}
                alt="shared photo"
                className="rounded-xl max-h-64 my-1 object-cover w-full"
              />
            )}
            {message.content && <span className="break-words">{message.content}</span>}

            <button
              type="button"
              aria-label="React to message"
              onClick={() => setShowPicker((v) => !v)}
              className={`absolute -bottom-2 ${isMe ? "-left-2" : "-right-2"} flex items-center justify-center w-8 h-8 rounded-full bg-white border border-stone-200 shadow-md text-sm touch-manipulation active:scale-95 transition-transform
                sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100
                ${showPicker ? "opacity-100 ring-2 ring-amber-300" : "opacity-100"}`}
            >
              😀
            </button>
          </div>

          {showPicker && (
            <div
              className={`absolute z-30 flex gap-1.5 bg-white border border-stone-200 rounded-2xl px-3 py-2 shadow-lg touch-manipulation
                ${isMe ? "right-0" : "left-0"} top-full mt-2`}
            >
              {QUICK_REACTIONS.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => {
                    onReact(e);
                    setShowPicker(false);
                  }}
                  className="text-2xl p-1 active:scale-110 transition-transform touch-manipulation"
                >
                  {e}
                </button>
              ))}
            </div>
          )}
        </div>

        {message.reactions.length > 0 && (
          <div className={`flex flex-wrap gap-1.5 mt-1.5 ${isMe ? "mr-1 justify-end" : "ml-1"}`}>
            {message.reactions.map((r) => (
              <button
                key={r.emoji}
                type="button"
                onClick={() => onReact(r.emoji)}
                className={`text-xs px-2 py-1 rounded-full border font-bold flex items-center gap-0.5 transition-colors touch-manipulation active:scale-95 ${
                  r.memberIds.includes(me.id)
                    ? "bg-amber-100 border-amber-300"
                    : "bg-white border-stone-200 active:border-amber-300"
                }`}
              >
                <span>{r.emoji}</span>
                <span className="text-stone-500">{r.memberIds.length}</span>
              </button>
            ))}
          </div>
        )}
        <span className="text-[10px] text-stone-300 font-bold mt-1 mx-1">{time}</span>
      </div>
    </div>
  );
}
