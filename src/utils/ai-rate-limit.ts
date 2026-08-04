import type { SupabaseClient } from "@supabase/supabase-js";

export const DAILY_AI_REQUEST_LIMIT = 20;

export const AI_RATE_LIMIT_MESSAGE =
  "You've reached your daily limit for AI features. Please try again tomorrow.";

type UsageSource = {
  table: string;
  match?: Record<string, string>;
};

// Every AI-powered feature writes a row somewhere when it runs. We add up rows
// created by the user in the last 24 hours across all of these sources to get
// a single combined usage count for the daily limit.
const USAGE_SOURCES: UsageSource[] = [
  { table: "mentor_messages", match: { role: "user" } },
  { table: "opportunity_searches" },
  { table: "project_ideas" },
  { table: "goals" },
  { table: "ai_usage_log" },
];

/**
 * Returns the combined number of AI requests the given user has made across
 * all AI-powered features in the last 24 hours.
 */
export async function getDailyAiUsageCount(
  supabase: SupabaseClient,
  userId: string,
): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const counts = await Promise.all(
    USAGE_SOURCES.map(async ({ table, match }) => {
      let query = supabase
        .from(table)
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("created_at", since);

      for (const [column, value] of Object.entries(match ?? {})) {
        query = query.eq(column, value);
      }

      const { count, error } = await query;

      if (error) {
        console.error(`Could not count rows in "${table}" for AI rate limit check:`, error);
        return 0;
      }

      return count ?? 0;
    }),
  );

  return counts.reduce((sum, count) => sum + count, 0);
}

/**
 * Returns true if the given user has already reached or exceeded the combined
 * daily AI request limit across all AI-powered features.
 */
export async function isOverDailyAiLimit(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const totalRequests = await getDailyAiUsageCount(supabase, userId);

  return totalRequests >= DAILY_AI_REQUEST_LIMIT;
}

