"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import AiUsageIndicator from "@/components/AiUsageIndicator";
import { notifyAiUsageChanged } from "@/utils/ai-usage-events";

type OpportunityType = "summer_program" | "competition" | "scholarship" | "volunteer";

type Opportunity = {
  title: string;
  type: OpportunityType;
  description: string;
  whyRelevant: string;
};

type OpportunitySearch = {
  id: string;
  user_id: string;
  grade: number;
  interests: string;
  career_goals: string | null;
  results: Opportunity[];
  created_at: string;
};

type OpportunityFinderProps = {
  userId: string;
};

type View = "form" | "results";

const grades = [9, 10, 11, 12];

const typeLabels: Record<OpportunityType, string> = {
  summer_program: "Summer Program",
  competition: "Competition",
  scholarship: "Scholarship",
  volunteer: "Volunteer",
};

const typeBadgeClasses: Record<OpportunityType, string> = {
  summer_program: "border-blue-200 bg-blue-50 text-blue-700",
  competition: "border-purple-200 bg-purple-50 text-purple-700",
  scholarship: "border-green-200 bg-green-50 text-green-700",
  volunteer: "border-orange-200 bg-orange-50 text-orange-700",
};

function opportunityKey(opportunity: Opportunity, index: number) {
  return `${index}-${opportunity.title}`;
}

function OpportunityCard({
  opportunity,
  isSaving,
  isSaved,
  saveError,
  onSave,
}: {
  opportunity: Opportunity;
  isSaving: boolean;
  isSaved: boolean;
  saveError: string | null;
  onSave: () => void;
}) {
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
      <span
        className={`inline-flex w-fit rounded-full border px-2.5 py-1 text-xs font-medium ${typeBadgeClasses[opportunity.type]}`}
      >
        {typeLabels[opportunity.type]}
      </span>

      <h4 className="mt-3 text-base font-semibold text-slate-900">{opportunity.title}</h4>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{opportunity.description}</p>

      <p className="mt-3 rounded-lg bg-indigo-50 px-3 py-2 text-xs leading-relaxed text-indigo-700">
        {opportunity.whyRelevant}
      </p>

      {saveError ? <p className="mt-2 text-xs text-red-600">{saveError}</p> : null}

      <button
        type="button"
        disabled={isSaving || isSaved}
        onClick={onSave}
        className={`mt-4 inline-flex h-11 items-center justify-center rounded-full border px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed sm:h-9 ${
          isSaved
            ? "border-green-200 bg-green-50 text-green-700"
            : "border-slate-300 text-slate-700 hover:border-slate-400 hover:bg-slate-50 disabled:opacity-60"
        }`}
      >
        {isSaved ? "Added to Tasks" : isSaving ? "Saving..." : "Save as Task"}
      </button>
    </div>
  );
}

export default function OpportunityFinder({ userId }: OpportunityFinderProps) {
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [lastSearch, setLastSearch] = useState<OpportunitySearch | null>(null);
  const [view, setView] = useState<View>("form");

  const [grade, setGrade] = useState(9);
  const [interests, setInterests] = useState("");
  const [careerGoals, setCareerGoals] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [busyKeys, setBusyKeys] = useState<string[]>([]);
  const [savedKeys, setSavedKeys] = useState<string[]>([]);
  const [saveErrors, setSaveErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchLastSearch = async () => {
      setIsLoadingHistory(true);

      const supabase = createClient();
      const { data, error } = await supabase
        .from("opportunity_searches")
        .select("id, user_id, grade, interests, career_goals, results, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        setLastSearch(data as OpportunitySearch);
        setView("results");
      }

      setIsLoadingHistory(false);
    };

    void fetchLastSearch();
  }, [userId]);

  const handleSearchAgain = () => {
    if (lastSearch) {
      setGrade(lastSearch.grade);
      setInterests(lastSearch.interests);
      setCareerGoals(lastSearch.career_goals ?? "");
    }
    setSearchError(null);
    setView("form");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchError(null);

    const normalizedInterests = interests.trim();

    if (!normalizedInterests) {
      setSearchError("Please share at least one interest.");
      return;
    }

    setIsSearching(true);

    try {
      const response = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grade,
          interests: normalizedInterests,
          careerGoals: careerGoals.trim() || null,
        }),
      });

      const payload = (await response.json()) as { results?: Opportunity[]; error?: string };

      if (!response.ok || !payload.results) {
        setSearchError(payload.error ?? "Could not find opportunities. Please try again.");
        return;
      }

      setLastSearch({
        id: `local-${Date.now()}`,
        user_id: userId,
        grade,
        interests: normalizedInterests,
        career_goals: careerGoals.trim() || null,
        results: payload.results,
        created_at: new Date().toISOString(),
      });
      setSavedKeys([]);
      setSaveErrors({});
      setView("results");
      notifyAiUsageChanged();
    } catch {
      setSearchError("Could not find opportunities. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSaveAsTask = async (opportunity: Opportunity, key: string) => {
    if (busyKeys.includes(key) || savedKeys.includes(key)) {
      return;
    }

    setBusyKeys((previous) => [...previous, key]);
    setSaveErrors((previous) => {
      const next = { ...previous };
      delete next[key];
      return next;
    });

    const supabase = createClient();
    const { error } = await supabase.from("tasks").insert({
      user_id: userId,
      title: opportunity.title,
      due_date: null,
      priority: "medium",
      completed: false,
    });

    if (error) {
      setSaveErrors((previous) => ({ ...previous, [key]: "Could not save. Please try again." }));
    } else {
      setSavedKeys((previous) => [...previous, key]);
    }

    setBusyKeys((previous) => previous.filter((item) => item !== key));
  };

  if (isLoadingHistory) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-6 text-sm font-medium text-slate-600">
        Loading your opportunities...
      </div>
    );
  }

  if (isSearching) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-6 text-sm font-medium text-slate-600">
        Finding opportunities for you...
      </div>
    );
  }

  if (view === "results" && lastSearch) {
    return (
      <div className="mt-6 space-y-5">
        <AiUsageIndicator />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            Showing opportunities for grade {lastSearch.grade} · {lastSearch.interests}
          </p>
          <button
            type="button"
            onClick={handleSearchAgain}
            className="inline-flex h-11 items-center justify-center rounded-full border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 sm:h-9"
          >
            Search again
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lastSearch.results.map((opportunity, index) => {
            const key = opportunityKey(opportunity, index);

            return (
              <OpportunityCard
                key={key}
                opportunity={opportunity}
                isSaving={busyKeys.includes(key)}
                isSaved={savedKeys.includes(key)}
                saveError={saveErrors[key] ?? null}
                onSave={() => void handleSaveAsTask(opportunity, key)}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-5">
      <AiUsageIndicator />
      {!lastSearch ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 text-sm leading-relaxed text-slate-600">
          Discover summer programs, competitions, scholarships, and volunteer opportunities matched
          to you. Tell us your grade, interests, and career goals, and your AI mentor will find
          opportunities worth pursuing.
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setView("results")}
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          ← Back to results
        </button>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="opportunity-grade" className="mb-2 block text-sm font-medium text-slate-700">
              Grade
            </label>
            <select
              id="opportunity-grade"
              value={grade}
              onChange={(event) => setGrade(Number(event.target.value))}
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
            >
              {grades.map((value) => (
                <option key={value} value={value}>
                  {value}th Grade
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="opportunity-interests" className="mb-2 block text-sm font-medium text-slate-700">
              Interests
            </label>
            <input
              id="opportunity-interests"
              type="text"
              value={interests}
              onChange={(event) => setInterests(event.target.value)}
              placeholder="AI, soccer, biology"
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
            />
          </div>
        </div>

        <div>
          <label htmlFor="opportunity-career-goals" className="mb-2 block text-sm font-medium text-slate-700">
            Career Goals (Optional)
          </label>
          <input
            id="opportunity-career-goals"
            type="text"
            value={careerGoals}
            onChange={(event) => setCareerGoals(event.target.value)}
            placeholder="Become a biomedical engineer"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        {searchError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {searchError}
          </p>
        ) : null}

        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center rounded-full bg-indigo-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 hover:shadow-indigo-300"
        >
          Find Opportunities
        </button>
      </form>
    </div>
  );
}
