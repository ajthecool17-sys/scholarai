import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { AI_RATE_LIMIT_MESSAGE, isOverDailyAiLimit } from "@/utils/ai-rate-limit";

type OpportunityType = "summer_program" | "competition" | "scholarship" | "volunteer";

type Opportunity = {
  title: string;
  type: OpportunityType;
  description: string;
  whyRelevant: string;
};

type OpportunityRequestBody = {
  grade?: unknown;
  interests?: unknown;
  careerGoals?: unknown;
};

type AnthropicResponse = {
  content?: { type?: string; text?: string }[];
};

const ANTHROPIC_MODEL = "claude-sonnet-4-6";
const ANTHROPIC_VERSION = "2023-06-01";

const VALID_GRADES = [9, 10, 11, 12];
const VALID_TYPES: OpportunityType[] = ["summer_program", "competition", "scholarship", "volunteer"];

const SYSTEM_PROMPT = `You are ScholarAI's Opportunity Finder — an expert at matching high school students with summer programs, competitions, scholarships, and volunteer opportunities based on their grade, interests, and career goals.

Given a student's details, respond with ONLY a valid JSON array (no markdown code fences, no commentary, no surrounding text) of 6 to 10 opportunities. Each element must be an object with exactly these fields:
- "title": a short, specific opportunity name (string)
- "type": one of "summer_program", "competition", "scholarship", "volunteer"
- "description": 1-2 sentence description of the opportunity (string)
- "whyRelevant": 1 sentence explaining why it fits the student's stated interests or goals (string)

Keep the tone encouraging and appropriate for a teenage audience.`;

function isOpportunity(value: unknown): value is Opportunity {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.title === "string" &&
    typeof candidate.type === "string" &&
    VALID_TYPES.includes(candidate.type as OpportunityType) &&
    typeof candidate.description === "string" &&
    typeof candidate.whyRelevant === "string"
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
    return NextResponse.json({ error: "Opportunity Finder is not configured." }, { status: 500 });
  }

  if (await isOverDailyAiLimit(supabase, user.id)) {
    return NextResponse.json({ error: AI_RATE_LIMIT_MESSAGE }, { status: 429 });
  }

  let body: OpportunityRequestBody;

  try {
    body = (await request.json()) as OpportunityRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const grade = typeof body.grade === "number" ? body.grade : Number(body.grade);
  const interests = typeof body.interests === "string" ? body.interests.trim() : "";
  const careerGoals = typeof body.careerGoals === "string" ? body.careerGoals.trim() : "";

  if (!VALID_GRADES.includes(grade)) {
    return NextResponse.json({ error: "A valid grade (9-12) is required." }, { status: 400 });
  }

  if (!interests) {
    return NextResponse.json({ error: "Interests are required." }, { status: 400 });
  }

  const userMessage = `Grade: ${grade}\nInterests: ${interests}\nCareer goals: ${careerGoals || "Not specified"}`;

  let opportunities: Opportunity[];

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
        temperature: 0.8,
      }),
    });

    if (!anthropicResponse.ok) {
      const errorBody = await anthropicResponse.text();
      console.error(
        `Anthropic API request failed with status ${anthropicResponse.status}: ${errorBody}`,
      );
      return NextResponse.json(
        { error: "Could not find opportunities right now. Please try again." },
        { status: 502 },
      );
    }

    const data = (await anthropicResponse.json()) as AnthropicResponse;
    const reply = data.content?.find((block) => block.type === "text")?.text;

    if (!reply) {
      console.error("Anthropic API response did not include a reply:", JSON.stringify(data));
      return NextResponse.json(
        { error: "Could not find opportunities right now. Please try again." },
        { status: 502 },
      );
    }

    const parsed = extractJsonArray(reply);
    const candidates = Array.isArray(parsed) ? parsed : [];
    opportunities = candidates.filter(isOpportunity);

    if (opportunities.length === 0) {
      console.error("Anthropic API response did not contain valid opportunities:", reply);
      return NextResponse.json(
        { error: "Could not find opportunities right now. Please try again." },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("Unexpected error calling the Anthropic API:", error);
    return NextResponse.json(
      { error: "Could not find opportunities right now. Please try again." },
      { status: 502 },
    );
  }

  const { error: insertError } = await supabase.from("opportunity_searches").insert({
    user_id: user.id,
    grade,
    interests,
    career_goals: careerGoals || null,
    results: opportunities,
  });

  if (insertError) {
    console.error("Could not save opportunity search:", insertError);
  }

  return NextResponse.json({ results: opportunities });
}
