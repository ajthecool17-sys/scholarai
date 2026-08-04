"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import AiUsageIndicator from "@/components/AiUsageIndicator";
import { notifyAiUsageChanged } from "@/utils/ai-usage-events";

type Role = "user" | "assistant";

type MentorMessage = {
  id: string;
  user_id: string;
  role: Role;
  content: string;
  created_at: string;
};

type MentorChatProps = {
  userId: string;
};

const WELCOME_MESSAGE =
  "Hi, I'm your ScholarAI Mentor! I'm here to help with project ideas, study plans, extracurricular advice, and application questions. What's on your mind today?";

function MessageBubble({ message }: { message: MentorMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
          isUser
            ? "rounded-br-sm bg-indigo-600 text-white"
            : "rounded-bl-sm bg-slate-100 text-slate-900"
        }`}
      >
        {message.content}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-3">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
      </div>
    </div>
  );
}

export default function MentorChat({ userId }: MentorChatProps) {
  const [messages, setMessages] = useState<MentorMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchMessages = async () => {
      setIsLoading(true);
      setLoadError(null);

      const supabase = createClient();
      const { data, error } = await supabase
        .from("mentor_messages")
        .select("id, user_id, role, content, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: true });

      if (error) {
        setLoadError("Could not load your conversation. Please refresh and try again.");
      } else {
        setMessages((data as MentorMessage[]) ?? []);
      }

      setIsLoading(false);
    };

    void fetchMessages();
  }, [userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSendError(null);

    const normalizedMessage = input.trim();

    if (!normalizedMessage || isSending) {
      return;
    }

    const supabase = createClient();
    const tempId = `temp-${Date.now()}`;
    const optimisticUserMessage: MentorMessage = {
      id: tempId,
      user_id: userId,
      role: "user",
      content: normalizedMessage,
      created_at: new Date().toISOString(),
    };

    const historyForRequest = messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    setMessages((previous) => [...previous, optimisticUserMessage]);
    setInput("");
    setIsSending(true);

    try {
      const { data: insertedUserMessage, error: insertError } = await supabase
        .from("mentor_messages")
        .insert({ user_id: userId, role: "user", content: normalizedMessage })
        .select("id, user_id, role, content, created_at")
        .single();

      if (insertError || !insertedUserMessage) {
        setMessages((previous) => previous.filter((message) => message.id !== tempId));
        setSendError("Could not send your message. Please try again.");
        return;
      }

      setMessages((previous) =>
        previous.map((message) =>
          message.id === tempId ? (insertedUserMessage as MentorMessage) : message,
        ),
      );

      const response = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: normalizedMessage, history: historyForRequest }),
      });

      if (!response.ok) {
        const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
        setSendError(errorBody?.error ?? "The mentor couldn't respond right now. Please try again.");
        return;
      }

      const { reply } = (await response.json()) as { reply: string };

      const { data: insertedAssistantMessage, error: assistantInsertError } = await supabase
        .from("mentor_messages")
        .insert({ user_id: userId, role: "assistant", content: reply })
        .select("id, user_id, role, content, created_at")
        .single();

      if (assistantInsertError || !insertedAssistantMessage) {
        setSendError("Could not save the mentor's reply. Please try again.");
        return;
      }

      setMessages((previous) => [...previous, insertedAssistantMessage as MentorMessage]);
      notifyAiUsageChanged();
    } catch {
      setSendError("Something went wrong. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-6 text-sm font-medium text-slate-600">
        Loading your conversation...
      </div>
    );
  }

  return (
    <div className="mt-6">
      <AiUsageIndicator className="mb-4" />
      <div className="flex flex-col rounded-2xl border border-slate-200 bg-white">
      <div className="flex h-[65vh] max-h-[520px] min-h-[320px] flex-col gap-3 overflow-y-auto p-5 sm:h-96 sm:max-h-none">
        {loadError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>
        ) : null}

        {messages.length === 0 ? (
          <div className="flex justify-start">
            <div className="max-w-[80%] rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-2.5 text-sm leading-relaxed text-slate-900">
              {WELCOME_MESSAGE}
            </div>
          </div>
        ) : (
          messages.map((message) => <MessageBubble key={message.id} message={message} />)
        )}

        {isSending ? <TypingIndicator /> : null}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-slate-200 p-4">
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask your mentor anything..."
          className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 hover:shadow-indigo-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Send
        </button>
      </form>

      {sendError ? (
        <p className="border-t border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{sendError}</p>
      ) : null}
      </div>
    </div>
  );
}
