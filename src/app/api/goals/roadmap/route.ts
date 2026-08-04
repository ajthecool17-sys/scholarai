import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { AI_RATE_LIMIT_MESSAGE, isOverDailyAiLimit } from "@/utils/ai-rate-limit";

type Step = {
  title: string;
  description: string;
  suggestedTimeframe: string;
};

type GoalRequestBody = {
  title?: unknown;
  targetDate?: unknown;
};

type AnthropicResponse = {
  content?: { type?: string; text?: string }[];
};

const ANTHROPIC_MODEL = "claude-sonnet-4-6";
const ANTHROPIC_VERSION = "2023-06-01";
const TARGET_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const SYSTEM_PROMPT = `You are ScholarAI's Goal Roadmap assistant. You help high school students break down a goal into a clear, actionable, step-by-step roadmap.

Given a student's goal (and an optional target date), respond with ONLY a valid JSON array (no markdown code fences, no commentary, no surrounding text) of 4 to 8 steps that guide the student from where they are now to achieving the goal. Each element must be an object with exactly these fields:
- "title": a short, specific step name (string)
- "description": a 1-2 sentence explanation of what to do and why it matters (string)
- "suggestedTimeframe": a short relative timeframe for this step (e.g. "This week", "Within 1 month", "2-3 months before your target date") — if a target date is given, pace the steps so the final step lands at or before that date

Order the steps chronologically. Keep the tone encouraging and appropriate for a teenage audience.`;

function isStep(value: unknown): value is Step {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.title === "string" &&
    typeof candidate.description === "string" &&
    typeof candidate.suggestedTimeframe === "string"
  );
}

function extractJsonArray(text: string): unknown {
  const trimmed = text.trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\[[\s\S]*\]/);

    if (!match) {
      throw new Error("No JSON array found in response.");
    }

    return JSON.parse(match[0]);
  }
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
    return NextResponse.json({ error: "Goal Roadmap is not configured." }, { status: 500 });
  }

  if (await isOverDailyAiLimit(supabase, user.id)) {
    return NextResponse.json({ error: AI_RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  let body: GoalRequestBody;

  try {
    body = (await request.json()) as GoalRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const rawTargetDate = typeof body.targetDate === "string" ? body.targetDate.trim() : "";
  const targetDate = TARGET_DATE_PATTERN.test(rawTargetDate) ? rawTargetDate : null;

  if (!title) {
    return NextResponse.json({ error: "A goal title is required." }, { status: 400 });
  }

  const userMessage = `Goal: ${title}\nTarget date: ${targetDate ?? "Not specified"}`;

  let steps: Step[];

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
        messages: [{ role: "user", content: userMessage }],
        max_tokens: 1500,
        temperature: 0.7,
      }),
    });

    if (!anthropicResponse.ok) {
      const errorBody = await anthropicResponse.text();
      console.error(
        `Anthropic API request failed with status ${anthropicResponse.status}: ${errorBody}`,
      );
      return NextResponse.json(
        { error: "Could not generate a roadmap right now. Please try again." },
        { status: 502 },
      );
    }

    const data = (await anthropicResponse.json()) as AnthropicResponse;
    const reply = data.content?.find((block) => block.type === "text")?.text;

    if (!reply) {
      console.error("Anthropic API response did not include a reply:", JSON.stringify(data));
      return NextResponse.json(
        { error: "Could not generate a roadmap right now. Please try again." },
        { status: 502 },
      );
    }

    const parsed = extractJsonArray(reply);
    const candidates = Array.isArray(parsed) ? parsed : [];
    steps = candidates.filter(isStep);

    if (steps.length === 0) {
      console.error("Anthropic API response did not contain valid steps:", reply);
      return NextResponse.json(
        { error: "Could not generate a roadmap right now. Please try again." },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("Unexpected error calling the Anthropic API:", error);
    return NextResponse.json(
      { error: "Could not generate a roadmap right now. Please try again." },
      { status: 502 },
    );
  }

  const stepsWithCompletion = steps.map((step) => ({ ...step, completed: false }));

  const { data: goal, error: insertError } = await supabase
    .from("goals")
    .insert({
      user_id: user.id,
      title,
      target_date: targetDate,
      steps: stepsWithCompletion,
    })
    .select("id, user_id, title, target_date, steps, created_at")
    .single();

  if (insertError || !goal) {
    console.error("Could not save goal roadmap:", insertError);
    return NextResponse.json({ error: "Could not save your roadmap. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ goal });
}
