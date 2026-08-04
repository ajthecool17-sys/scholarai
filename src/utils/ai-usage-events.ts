// A tiny browser event bus so any AI-powered feature component can tell
// AiUsageIndicator instances to refetch the latest usage count after a
// successful request, without needing shared state or React context.
export const AI_USAGE_REFRESH_EVENT = "scholarai:ai-usage-refresh";

export function notifyAiUsageChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AI_USAGE_REFRESH_EVENT));
  }
}
