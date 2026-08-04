import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { AI_RATE_LIMIT_MESSAGE, isOverDailyAiLimit } from "@/utils/ai-rate-limit";

type Role = "user" | "assistant";

type HistoryEntry = {
  role: Role;
  content: string;
};

type MentorRequestBody = {
  message?: unknown;
  history?: unknown;
};

type AnthropicResponse = {
  content?: { type?: string; text?: string }[];
};

const ANTHROPIC_MODEL = "claude-sonnet-4-6";
const ANTHROPIC_VERSION = "2023-06-01";

const SYSTEM_PROMPT = `You are ScholarAI's AI Mentor — a friendly, knowledgeable guide for high school students.
You help with project ideas, study plans, extracurricular advice, application questions (colleges, scholarships, summer programs), and general academic planning.
Keep responses concise, warm, and encouraging, using language appropriate for a teenage audience. Prefer short paragraphs or bullet points over long walls of text.`;

function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as { role?: unknown; content?: unknown };

  return (
    (candidate.role === "user" || candidate.role === "assistant") &&
    typeof candidate.content === "string"
  );
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: "Mentor is not configured." }, { status: 500 });
  }

  if (await isOverDailyAiLimit(supabase, user.id)) {
    return NextResponse.json({ error: AI_RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  let body: MentorRequestBody;

  try {
    body = (await request.json()) as MentorRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!message) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }

  const history = Array.isArray(body.history) ? body.history.filter(isHistoryEntry) : [];
  const recentHistory = history.slice(-20);

  const messages = [
    ...recentHistory.map((entry) => ({
      role: entry.role,
      content: entry.content,
    })),
    { role: "user", content: message },
  ];

  try {
    const anthropicResponse = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        system: SYSTEM_PROMPT,
        messages,
        max_tokens: 512,
        temperature: 0.7,
      }),
    });

    if (!anthropicResponse.ok) {
      const errorBody = await anthropicResponse.text();
      console.error(
        `Anthropic API request failed with status ${anthropicResponse.status}: ${errorBody}`,
      );
      return NextResponse.json({ error: "The mentor is unavailable right now." }, { status: 502 });
    }

    const data = (await anthropicResponse.json()) as AnthropicResponse;
    const reply = data.content?.find((block) => block.type === "text")?.text;

    if (!reply) {
      console.error("Anthropic API response did not include a reply:", JSON.stringify(data));
      return NextResponse.json(
        { error: "The mentor didn't have a response. Please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json({ reply: reply.trim() });
  } catch (error) {
    console.error("Unexpected error calling the Anthropic API:", error);
    return NextResponse.json({ error: "The mentor is unavailable right now." }, { status: 502 });
  }
}
