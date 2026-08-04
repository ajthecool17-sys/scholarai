"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import AiUsageIndicator from "@/components/AiUsageIndicator";
import { notifyAiUsageChanged } from "@/utils/ai-usage-events";

type Step = {
  title: string;
  description: string;
  suggestedTimeframe: string;
  completed: boolean;
};

type Goal = {
  id: string;
  user_id: string;
  title: string;
  target_date: string | null;
  steps: Step[];
  created_at: string;
};

type GoalRoadmapProps = {
  userId: string;
};

type GoalFormProps = {
  title: string;
  targetDate: string;
  isGenerating: boolean;
  error: string | null;
  onTitleChange: (value: string) => void;
  onTargetDateChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

type GoalItemProps = {
  goal: Goal;
  isExpanded: boolean;
  isBusy: boolean;
  busyStepIndexes: number[];
  onToggleExpand: (goalId: string) => void;
  onDelete: (goal: Goal) => Promise<void>;
  onToggleStep: (goal: Goal, stepIndex: number) => Promise<void>;
};

function formatDate(value: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function GoalForm({ title, targetDate, isGenerating, error, onTitleChange, onTargetDateChange, onSubmit }: GoalFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <div>
          <label htmlFor="goal-title" className="mb-2 block text-sm font-medium text-slate-700">
            Goal
          </label>
          <input
            id="goal-title"
            type="text"
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            placeholder="Get into YYGS"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="goal-target-date" className="mb-2 block text-sm font-medium text-slate-700">
            Target Date (Optional)
          </label>
          <input
            id="goal-target-date"
            type="date"
            value={targetDate}
            onChange={(event) => onTargetDateChange(event.target.value)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>
      </div>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isGenerating}
          className="inline-flex h-11 items-center justify-center rounded-full bg-indigo-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 hover:shadow-indigo-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isGenerating ? "Generating..." : "Generate Roadmap"}
        </button>

        {isGenerating ? (
          <span className="text-sm font-medium text-slate-500">This may take a few seconds...</span>
        ) : null}
      </div>
    </form>
  );
}

function GoalItem({ goal, isExpanded, isBusy, busyStepIndexes, onToggleExpand, onDelete, onToggleStep }: GoalItemProps) {
  const targetDateLabel = formatDate(goal.target_date);
  const completedCount = goal.steps.filter((step) => step.completed).length;

  return (
    <li className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onToggleExpand(goal.id)}
          className="flex min-w-0 flex-1 items-start gap-2 text-left"
        >
          <svg
            className={`mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform ${isExpanded ? "rotate-90" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>

          <div className="min-w-0">
            <p className="font-medium text-slate-900">{goal.title}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {targetDateLabel ? (
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                  Target: {targetDateLabel}
                </span>
              ) : null}
              <span className="rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                {completedCount}/{goal.steps.length} steps complete
              </span>
            </div>
          </div>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => void onDelete(goal)}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60 sm:h-8 sm:w-8"
          aria-label={`Delete ${goal.title}`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 7.5h12m-10.5 0v10.125c0 .621.504 1.125 1.125 1.125h6.75c.621 0 1.125-.504 1.125-1.125V7.5m-8.25 0V6.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V7.5"
            />
          </svg>
        </button>
      </div>

      {isExpanded ? (
        <ol className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          {goal.steps.map((step, index) => (
            <li key={`${goal.id}-${index}`} className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={step.completed}
                disabled={busyStepIndexes.includes(index)}
                onChange={() => void onToggleStep(goal, index)}
                className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                aria-label={`Mark "${step.title}" complete`}
              />

              <div className="min-w-0">
                <p className={`font-medium ${step.completed ? "text-slate-400 line-through" : "text-slate-900"}`}>
                  {index + 1}. {step.title}
                </p>
                <p className={`mt-0.5 text-sm leading-relaxed ${step.completed ? "text-slate-400" : "text-slate-600"}`}>
                  {step.description}
                </p>
                <span className="mt-1.5 inline-block rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                  {step.suggestedTimeframe}
                </span>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </li>
  );
}

export default function GoalRoadmap({ userId }: GoalRoadmapProps) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [expandedGoalIds, setExpandedGoalIds] = useState<string[]>([]);
  const [busyGoalIds, setBusyGoalIds] = useState<string[]>([]);
  const [busyStepKeys, setBusyStepKeys] = useState<string[]>([]);

  useEffect(() => {
    const fetchGoals = async () => {
      setIsLoading(true);
      setLoadError(null);

      const supabase = createClient();
      const { data, error } = await supabase
        .from("goals")
        .select("id, user_id, title, target_date, steps, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        setLoadError("Could not load goals. Please refresh and try again.");
      } else {
        setGoals((data as Goal[]) ?? []);
      }

      setIsLoading(false);
    };

    void fetchGoals();
  }, [userId]);

  const handleGenerate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const normalizedTitle = title.trim();

    if (!normalizedTitle) {
      setFormError("A goal title is required.");
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch("/api/goals/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: normalizedTitle, targetDate: targetDate || undefined }),
      });

      const data = (await response.json()) as { goal?: Goal; error?: string };

      if (!response.ok || !data.goal) {
        setFormError(data.error ?? "Could not generate a roadmap right now. Please try again.");
        return;
      }

      setGoals((previous) => [data.goal as Goal, ...previous]);
      setExpandedGoalIds((previous) => [...previous, (data.goal as Goal).id]);
      setTitle("");
      setTargetDate("");
      notifyAiUsageChanged();
    } catch {
      setFormError("Could not generate a roadmap right now. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleExpand = (goalId: string) => {
    setExpandedGoalIds((previous) =>
      previous.includes(goalId) ? previous.filter((id) => id !== goalId) : [...previous, goalId],
    );
  };

  const handleToggleStep = async (goal: Goal, stepIndex: number) => {
    const key = `${goal.id}:${stepIndex}`;
    setBusyStepKeys((previous) => [...previous, key]);

    const previousSteps = goal.steps;
    const updatedSteps = goal.steps.map((step, index) =>
      index === stepIndex ? { ...step, completed: !step.completed } : step,
    );

    setGoals((previous) => previous.map((item) => (item.id === goal.id ? { ...item, steps: updatedSteps } : item)));

    const supabase = createClient();
    const { error } = await supabase
      .from("goals")
      .update({ steps: updatedSteps })
      .eq("id", goal.id)
      .eq("user_id", userId);

    if (error) {
      setGoals((previous) =>
        previous.map((item) => (item.id === goal.id ? { ...item, steps: previousSteps } : item)),
      );
    }

    setBusyStepKeys((previous) => previous.filter((item) => item !== key));
  };

  const handleDelete = async (goal: Goal) => {
    setBusyGoalIds((previous) => [...previous, goal.id]);

    const previousGoals = goals;
    setGoals((previous) => previous.filter((item) => item.id !== goal.id));

    const supabase = createClient();
    const { error } = await supabase.from("goals").delete().eq("id", goal.id).eq("user_id", userId);

    if (error) {
      setGoals(previousGoals);
    } else {
      setExpandedGoalIds((previous) => previous.filter((id) => id !== goal.id));
    }

    setBusyGoalIds((previous) => previous.filter((id) => id !== goal.id));
  };

  if (isLoading) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-6 text-sm font-medium text-slate-600">
        Loading goals...
      </div>
    );
  }

  return (
    <section className="mt-6">
      <AiUsageIndicator className="mb-4" />
      <GoalForm
        title={title}
        targetDate={targetDate}
        isGenerating={isGenerating}
        error={formError}
        onTitleChange={setTitle}
        onTargetDateChange={setTargetDate}
        onSubmit={handleGenerate}
      />

      {loadError ? (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </p>
      ) : null}

      {!loadError && goals.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-slate-600">
          No goals yet — enter a goal above and get a personalized, step-by-step roadmap to achieve it.
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {goals.map((goal) => (
            <GoalItem
              key={goal.id}
              goal={goal}
              isExpanded={expandedGoalIds.includes(goal.id)}
              isBusy={busyGoalIds.includes(goal.id)}
              busyStepIndexes={busyStepKeys
                .filter((key) => key.startsWith(`${goal.id}:`))
                .map((key) => Number(key.split(":")[1]))}
              onToggleExpand={handleToggleExpand}
              onDelete={handleDelete}
              onToggleStep={handleToggleStep}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
