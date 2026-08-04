import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { DAILY_AI_REQUEST_LIMIT, getDailyAiUsageCount } from "@/utils/ai-rate-limit";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const count = await getDailyAiUsageCount(supabase, user.id);

  return NextResponse.json({ count, limit: DAILY_AI_REQUEST_LIMIT });
}
