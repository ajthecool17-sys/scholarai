"use client";

import { useEffect, useState } from "react";
import { AI_USAGE_REFRESH_EVENT } from "@/utils/ai-usage-events";

const WARNING_THRESHOLD = 15;

type UsageState = {
  count: number;
  limit: number;
} | null;

export default function AiUsageIndicator({ className = "" }: { className?: string }) {
  const [usage, setUsage] = useState<UsageState>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchUsage = async () => {
      try {
        const response = await fetch("/api/ai-usage");

        if (!response.ok) {
          return;
        }

        const data = (await response.json()) as { count: number; limit: number };

        if (isMounted) {
          setUsage(data);
        }
      } catch {
        // Non-critical informational indicator — fail silently.
      }
    };

    void fetchUsage();

    window.addEventListener(AI_USAGE_REFRESH_EVENT, fetchUsage);

    return () => {
      isMounted = false;
      window.removeEventListener(AI_USAGE_REFRESH_EVENT, fetchUsage);
    };
  }, []);

  if (!usage) {
    return null;
  }

  const isNearLimit = usage.count >= WARNING_THRESHOLD;

  return (
    <p
      className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
        isNearLimit
          ? "border-amber-200 bg-amber-50 text-amber-700"
          : "border-slate-200 bg-slate-50 text-slate-500"
      } ${className}`}
    >
      {usage.count} of {usage.limit} AI requests used today
    </p>
  );
}
