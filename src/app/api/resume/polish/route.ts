import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { AI_RATE_LIMIT_MESSAGE, isOverDailyAiLimit } from "@/utils/ai-rate-limit";

type PolishActivityInput = {
  id: string;
  title: string;
  organization?: string;
  role?: string;
  description: string;
};

type PolishRequestBody = {
  activities?: unknown;
};

type PolishedEntry = {
  id: string;
  text: string;
};

type AnthropicResponse = {
  content?: { type?: string; text?: string }[];
};

const ANTHROPIC_MODEL = "claude-sonnet-4-6";
const ANTHROPIC_VERSION = "2023-06-01";
const MAX_ACTIVITIES = 30;

const SYSTEM_PROMPT = `You are ScholarAI's Resume Polish assistant. You rewrite raw extracurricular activity descriptions into punchy, professional resume bullet points for high school students applying to college.

For each activity provided, rewrite its description into ONE polished bullet point that:
- Starts with a strong action verb (e.g. led, organized, spearheaded, coordinated, launched, mentored)
- Includes quantifiable impact or scope where the original description supports it, without inventing numbers or facts not present in or reasonably inferable from the original text
- Is concise (under 25 words)
- Avoids first-person pronouns
- Does not add unfounded achievements

Respond with ONLY a valid JSON array (no markdown code fences, no commentary, no surrounding text). Each element must be an object with exactly these fields:
- "id": the same id string provided for that activity
- "text": the polished bullet point (string, with no leading bullet character)

Return exactly one element per activity provided, in any order.`;

function isPolishActivityInput(value: unknown): value is PolishActivityInput {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.title === "string" &&
    typeof candidate.description === "string" &&
    candidate.description.trim().length > 0 &&
    (candidate.organization === undefined || typeof candidate.organization === "string") &&
    (candidate.role === undefined || typeof candidate.role === "string")
  );
}

function isPolishedEntry(value: unknown): value is PolishedEntry {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return typeof candidate.id === "string" && typeof candidate.text === "string" && candidate.text.trim().length > 0;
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
    return NextResponse.json({ error: "Resume polishing is not configured." }, { status: 500 });
  }

  if (await isOverDailyAiLimit(supabase, user.id)) {
    return NextResponse.json({ error: AI_RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  let body: PolishRequestBody;

  try {
    body = (await request.json()) as PolishRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const activities = Array.isArray(body.activities)
    ? body.activities.filter(isPolishActivityInput).slice(0, MAX_ACTIVITIES)
    : [];

  if (activities.length === 0) {
    return NextResponse.json({ error: "At least one activity description is required." }, { status: 400 });
  }

  const userMessage = JSON.stringify(
    activities.map((activity) => ({
      id: activity.id,
      title: activity.title,
      organization: activity.organization || undefined,
      role: activity.role || undefined,
      description: activity.description,
    })),
  );

  let polished: PolishedEntry[];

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
        temperature: 0.6,
      }),
    });

    if (!anthropicResponse.ok) {
      const errorBody = await anthropicResponse.text();
      console.error(
        `Anthropic API request failed with status ${anthropicResponse.status}: ${errorBody}`,
      );
      return NextResponse.json(
        { error: "Could not polish your descriptions right now. Please try again." },
        { status: 502 },
      );
    }

    const data = (await anthropicResponse.json()) as AnthropicResponse;
    const reply = data.content?.find((block) => block.type === "text")?.text;

    if (!reply) {
      console.error("Anthropic API response did not include a reply:", JSON.stringify(data));
      return NextResponse.json(
        { error: "Could not polish your descriptions right now. Please try again." },
        { status: 502 },
      );
    }

    const parsed = extractJsonArray(reply);
    const candidates = Array.isArray(parsed) ? parsed : [];
    const validIds = new Set(activities.map((activity) => activity.id));
    polished = candidates.filter(isPolishedEntry).filter((entry) => validIds.has(entry.id));

    if (polished.length === 0) {
      console.error("Anthropic API response did not contain valid polished bullets:", reply);
      return NextResponse.json(
        { error: "Could not polish your descriptions right now. Please try again." },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("Unexpected error calling the Anthropic API:", error);
    return NextResponse.json(
      { error: "Could not polish your descriptions right now. Please try again." },
      { status: 502 },
    );
  }

  const { error: logError } = await supabase.from("ai_usage_log").insert({
    user_id: user.id,
    feature: "resume_polish",
  });

  if (logError) {
    console.error("Could not record resume polish usage:", logError);
  }

  return NextResponse.json({ polished });
}
