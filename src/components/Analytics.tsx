"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type Category = "club" | "volunteer" | "award" | "leadership" | "project" | "research" | "other";

type Task = {
  id: string;
  title: string;
  completed: boolean;
  created_at: string;
};

type Activity = {
  id: string;
  title: string;
  category: Category;
  hours: number | null;
  created_at: string;
};

type GoalStep = {
  completed: boolean;
};

type Goal = {
  id: string;
  title: string;
  steps: GoalStep[];
  created_at: string;
};

type CalendarEvent = {
  id: string;
  title: string;
  event_date: string;
  created_at: string;
};

type FeedItem = {
  id: string;
  label: string;
  timestamp: string;
};

type AnalyticsProps = {
  userId: string;
};

const categoryOrder: Category[] = ["club", "volunteer", "award", "leadership", "project", "research", "other"];

const categorySingularLabels: Record<Category, string> = {
  club: "Club",
  volunteer: "Volunteer",
  award: "Award",
  leadership: "Leadership",
  project: "Project",
  research: "Research",
  other: "Other",
};

const categoryPluralLabels: Record<Category, string> = {
  club: "Clubs",
  volunteer: "Volunteer",
  award: "Awards",
  leadership: "Leadership",
  project: "Projects",
  research: "Research",
  other: "Other",
};

const categoryBarColors: Record<Category, string> = {
  club: "bg-indigo-500",
  volunteer: "bg-green-500",
  award: "bg-amber-500",
  leadership: "bg-purple-500",
  project: "bg-blue-500",
  research: "bg-rose-500",
  other: "bg-slate-400",
};

function categoryLabel(category: Category, count: number) {
  return count === 1 ? categorySingularLabels[category] : categoryPluralLabels[category];
}

function formatFeedTimestamp(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

function StatCard({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-sm text-slate-600">{helper}</p>
    </div>
  );
}

function HoursByCategoryChart({ data, maxHours }: { data: { category: Category; hours: number }[]; maxHours: number }) {
  return (
    <div className="space-y-3">
      {data.map(({ category, hours }) => (
        <div key={category} className="flex items-center gap-3">
          <span className="w-16 shrink-0 truncate text-xs font-medium text-slate-600 sm:w-24 sm:text-sm">
            {categoryPluralLabels[category]}
          </span>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${categoryBarColors[category]}`}
              style={{ width: `${maxHours > 0 ? (hours / maxHours) * 100 : 0}%` }}
            />
          </div>
          <span className="w-12 shrink-0 text-right text-xs font-semibold text-slate-900 sm:w-16 sm:text-sm">{hours} hrs</span>
        </div>
      ))}
    </div>
  );
}

export default function Analytics({ userId }: AnalyticsProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setIsLoading(true);
      setLoadError(null);

      const supabase = createClient();

      const [tasksResult, activitiesResult, goalsResult, eventsResult] = await Promise.all([
        supabase.from("tasks").select("id, title, completed, created_at").eq("user_id", userId),
        supabase.from("activities").select("id, title, category, hours, created_at").eq("user_id", userId),
        supabase.from("goals").select("id, title, steps, created_at").eq("user_id", userId),
        supabase.from("calendar_events").select("id, title, event_date, created_at").eq("user_id", userId),
      ]);

      const errors = [tasksResult.error, activitiesResult.error, goalsResult.error, eventsResult.error].filter(
        Boolean,
      );

      if (errors.length > 0) {
        setLoadError("Some analytics data could not be loaded. Please refresh and try again.");
      }

      setTasks((tasksResult.data as Task[]) ?? []);
      setActivities((activitiesResult.data as Activity[]) ?? []);
      setGoals((goalsResult.data as Goal[]) ?? []);
      setEvents((eventsResult.data as CalendarEvent[]) ?? []);
      setIsLoading(false);
    };

    void fetchAnalytics();
  }, [userId]);

  const totalTasks = tasks.length;
  const completedTasks = useMemo(() => tasks.filter((task) => task.completed).length, [tasks]);

  const totalHours = useMemo(
    () => activities.reduce((sum, activity) => sum + (activity.hours ?? 0), 0),
    [activities],
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<Category, number>();

    for (const activity of activities) {
      counts.set(activity.category, (counts.get(activity.category) ?? 0) + 1);
    }

    return counts;
  }, [activities]);

  const categoryBreakdownText = useMemo(() => {
    return categoryOrder
      .map((category) => {
        const count = categoryCounts.get(category) ?? 0;
        return count > 0 ? `${count} ${categoryLabel(category, count)}` : null;
      })
      .filter(Boolean)
      .join(", ");
  }, [categoryCounts]);

  const hoursByCategory = useMemo(() => {
    const totals = new Map<Category, number>();

    for (const activity of activities) {
      totals.set(activity.category, (totals.get(activity.category) ?? 0) + (activity.hours ?? 0));
    }

    return categoryOrder
      .map((category) => ({ category, hours: totals.get(category) ?? 0 }))
      .filter((entry) => entry.hours > 0);
  }, [activities]);

  const maxCategoryHours = useMemo(() => Math.max(0, ...hoursByCategory.map((entry) => entry.hours)), [
    hoursByCategory,
  ]);

  const goalsCompleted = useMemo(
    () => goals.filter((goal) => goal.steps.length > 0 && goal.steps.every((step) => step.completed)).length,
    [goals],
  );
  const goalsInProgress = goals.length - goalsCompleted;

  const upcomingEventsCount = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekFromNow = new Date(todayStart);
    weekFromNow.setDate(weekFromNow.getDate() + 7);

    return events.filter((event) => {
      const eventDate = new Date(event.event_date);
      return !Number.isNaN(eventDate.getTime()) && eventDate >= todayStart && eventDate <= weekFromNow;
    }).length;
  }, [events]);

  const feedItems = useMemo<FeedItem[]>(() => {
    const items: FeedItem[] = [
      ...tasks.map((task) => ({
        id: `task-${task.id}`,
        label: task.completed ? `Completed task: ${task.title}` : `Added task: ${task.title}`,
        timestamp: task.created_at,
      })),
      ...activities.map((activity) => ({
        id: `activity-${activity.id}`,
        label: `Added activity: ${activity.title}`,
        timestamp: activity.created_at,
      })),
      ...goals.map((goal) => ({
        id: `goal-${goal.id}`,
        label: `Generated roadmap: ${goal.title}`,
        timestamp: goal.created_at,
      })),
      ...events.map((event) => ({
        id: `event-${event.id}`,
        label: `Added event: ${event.title}`,
        timestamp: event.created_at,
      })),
    ];

    return items
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 8);
  }, [tasks, activities, goals, events]);

  if (isLoading) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-6 text-sm font-medium text-slate-600">
        Loading your analytics...
      </div>
    );
  }

  return (
    <section className="mt-6 space-y-8">
      {loadError ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Tasks Completed"
          value={totalTasks === 0 ? "0" : `${completedTasks}/${totalTasks}`}
          helper={totalTasks === 0 ? "No tasks yet — add some in the Tasks tab!" : "tasks completed"}
        />

        <StatCard
          label="Activity Hours Logged"
          value={`${totalHours}`}
          helper={
            activities.length === 0 ? "No activities logged yet — add some in the Activities tab!" : "total hours"
          }
        />

        <StatCard
          label="Activities by Category"
          value={`${activities.length}`}
          helper={categoryBreakdownText || "No activities logged yet — add some in the Activities tab!"}
        />

        <StatCard
          label="Goals Progress"
          value={goals.length === 0 ? "0" : `${goalsCompleted}/${goals.length}`}
          helper={
            goals.length === 0
              ? "No goals yet — generate one in the Goals tab!"
              : `${goalsInProgress} in progress, ${goalsCompleted} completed`
          }
        />

        <StatCard
          label="Upcoming Events"
          value={`${upcomingEventsCount}`}
          helper={
            events.length === 0
              ? "No calendar events yet — add some in the Calendar tab!"
              : "in the next 7 days"
          }
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-base font-semibold text-slate-900">Activity Hours by Category</h3>
        {hoursByCategory.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            No activity hours logged yet — add hours to your activities in the Activities tab to see a breakdown
            here.
          </p>
        ) : (
          <div className="mt-4">
            <HoursByCategoryChart data={hoursByCategory} maxHours={maxCategoryHours} />
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-base font-semibold text-slate-900">Recent Activity</h3>
        {feedItems.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Nothing here yet — start adding tasks, activities, goals, or events to see your recent activity feed.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {feedItems.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-slate-700">{item.label}</span>
                <span className="shrink-0 text-slate-400">{formatFeedTimestamp(item.timestamp)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
