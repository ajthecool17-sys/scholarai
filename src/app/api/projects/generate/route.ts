import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { AI_RATE_LIMIT_MESSAGE, isOverDailyAiLimit } from "@/utils/ai-rate-limit";

type ProjectIdea = {
  title: string;
  description: string;
  skillsNeeded: string[];
};

type ProjectRequestBody = {
  interests?: unknown;
};

type AnthropicResponse = {
  content?: { type?: string; text?: string }[];
};

const ANTHROPIC_MODEL = "claude-sonnet-4-6";
const ANTHROPIC_VERSION = "2023-06-01";

const SYSTEM_PROMPT = `You are ScholarAI's Project Generator — an expert at turning a high school student's interests into creative, achievable personal project ideas that strengthen a college application portfolio.

Given a student's stated interests, respond with ONLY a valid JSON array (no markdown code fences, no commentary, no surrounding text) of 4 to 6 project ideas. Each element must be an object with exactly these fields:
- "title": a short, specific project name (string)
- "description": 2-3 sentences explaining what the project is and how to build it (string)
- "skillsNeeded": a short array of relevant skills or tools needed (array of strings, e.g. ["Python", "computer vision"])

Favor ideas that combine multiple stated interests where possible, are realistic for a high schooler to complete independently, and would stand out in a college application. Keep the tone encouraging and appropriate for a teenage audience.`;

function isProjectIdea(value: unknown): value is ProjectIdea {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.title === "string" &&
    typeof candidate.description === "string" &&
    Array.isArray(candidate.skillsNeeded) &&
    candidate.skillsNeeded.every((skill) => typeof skill === "string")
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
    return NextResponse.json({ error: "Project Generator is not configured." }, { status: 500 });
  }

  if (await isOverDailyAiLimit(supabase, user.id)) {
    return NextResponse.json({ error: AI_RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  let body: ProjectRequestBody;

  try {
    body = (await request.json()) as ProjectRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const interests = typeof body.interests === "string" ? body.interests.trim() : "";

  if (!interests) {
    return NextResponse.json({ error: "Please share at least one interest." }, { status: 400 });
  }

  let ideas: ProjectIdea[];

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
        messages: [{ role: "user", content: `Interests: ${interests}` }],
        max_tokens: 1500,
        temperature: 0.8,
      }),
    });

    if (!anthropicResponse.ok) {
      const errorBody = await anthropicResponse.text();
      console.error(
        `Anthropic API request failed with status ${anthropicResponse.status}: ${errorBody}`,
      );
      return NextResponse.json(
        { error: "Could not generate project ideas right now. Please try again." },
        { status: 502 },
      );
    }

    const data = (await anthropicResponse.json()) as AnthropicResponse;
    const reply = data.content?.find((block) => block.type === "text")?.text;

    if (!reply) {
      console.error("Anthropic API response did not include a reply:", JSON.stringify(data));
      return NextResponse.json(
        { error: "Could not generate project ideas right now. Please try again." },
        { status: 502 },
      );
    }

    const parsed = extractJsonArray(reply);
    const candidates = Array.isArray(parsed) ? parsed : [];
    ideas = candidates.filter(isProjectIdea);

    if (ideas.length === 0) {
      console.error("Anthropic API response did not contain valid project ideas:", reply);
      return NextResponse.json(
        { error: "Could not generate project ideas right now. Please try again." },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("Unexpected error calling the Anthropic API:", error);
    return NextResponse.json(
      { error: "Could not generate project ideas right now. Please try again." },
      { status: 502 },
    );
  }

  const { data: search, error: insertError } = await supabase
    .from("project_ideas")
    .insert({
      user_id: user.id,
      interests,
      ideas,
    })
    .select("id, user_id, interests, ideas, created_at")
    .single();

  if (insertError || !search) {
    console.error("Could not save project idea search:", insertError);
    return NextResponse.json({ error: "Could not save your project ideas. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ search });
}
