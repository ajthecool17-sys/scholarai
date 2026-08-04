"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import AiUsageIndicator from "@/components/AiUsageIndicator";
import { notifyAiUsageChanged } from "@/utils/ai-usage-events";

type ProjectIdea = {
  title: string;
  description: string;
  skillsNeeded: string[];
};

type ProjectSearch = {
  id: string;
  user_id: string;
  interests: string;
  ideas: ProjectIdea[];
  created_at: string;
};

type ProjectGeneratorProps = {
  userId: string;
};

type IdeaCardProps = {
  idea: ProjectIdea;
  isSaving: boolean;
  isSaved: boolean;
  saveError: string | null;
  onSave: () => void;
};

type SearchGroupProps = {
  search: ProjectSearch;
  isExpanded: boolean;
  onToggleExpand: (searchId: string) => void;
  busyKeys: string[];
  savedKeys: string[];
  saveErrors: Record<string, string>;
  onSave: (search: ProjectSearch, idea: ProjectIdea, key: string) => void;
};

function ideaKey(searchId: string, index: number) {
  return `${searchId}-${index}`;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function IdeaCard({ idea, isSaving, isSaved, saveError, onSave }: IdeaCardProps) {
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
      <h4 className="text-base font-semibold text-slate-900">{idea.title}</h4>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{idea.description}</p>

      {idea.skillsNeeded.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {idea.skillsNeeded.map((skill) => (
            <span
              key={skill}
              className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
            >
              {skill}
            </span>
          ))}
        </div>
      ) : null}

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

function SearchGroup({ search, isExpanded, onToggleExpand, busyKeys, savedKeys, saveErrors, onSave }: SearchGroupProps) {
  return (
    <li className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
      <button
        type="button"
        onClick={() => onToggleExpand(search.id)}
        className="flex w-full items-start gap-2 text-left"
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
          <p className="font-medium text-slate-900">{search.interests}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
              {formatDate(search.created_at)}
            </span>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
              {search.ideas.length} ideas
            </span>
          </div>
        </div>
      </button>

      {isExpanded ? (
        <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {search.ideas.map((idea, index) => {
            const key = ideaKey(search.id, index);

            return (
              <IdeaCard
                key={key}
                idea={idea}
                isSaving={busyKeys.includes(key)}
                isSaved={savedKeys.includes(key)}
                saveError={saveErrors[key] ?? null}
                onSave={() => onSave(search, idea, key)}
              />
            );
          })}
        </div>
      ) : null}
    </li>
  );
}

export default function ProjectGenerator({ userId }: ProjectGeneratorProps) {
  const [searches, setSearches] = useState<ProjectSearch[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [interests, setInterests] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [expandedSearchIds, setExpandedSearchIds] = useState<string[]>([]);
  const [busyKeys, setBusyKeys] = useState<string[]>([]);
  const [savedKeys, setSavedKeys] = useState<string[]>([]);
  const [saveErrors, setSaveErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchSearches = async () => {
      setIsLoadingHistory(true);
      setHistoryError(null);

      const supabase = createClient();
      const { data, error } = await supabase
        .from("project_ideas")
        .select("id, user_id, interests, ideas, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        setHistoryError("Could not load your project ideas. Please refresh and try again.");
      } else {
        const results = (data as ProjectSearch[]) ?? [];
        setSearches(results);
        if (results.length > 0) {
          setExpandedSearchIds([results[0].id]);
        }
      }

      setIsLoadingHistory(false);
    };

    void fetchSearches();
  }, [userId]);

  const handleToggleExpand = (searchId: string) => {
    setExpandedSearchIds((previous) =>
      previous.includes(searchId) ? previous.filter((id) => id !== searchId) : [...previous, searchId],
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const normalizedInterests = interests.trim();

    if (!normalizedInterests) {
      setFormError("Please share at least one interest.");
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch("/api/projects/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interests: normalizedInterests }),
      });

      const data = (await response.json()) as { search?: ProjectSearch; error?: string };

      if (!response.ok || !data.search) {
        setFormError(data.error ?? "Could not generate project ideas right now. Please try again.");
        return;
      }

      setSearches((previous) => [data.search as ProjectSearch, ...previous]);
      setExpandedSearchIds((previous) => [(data.search as ProjectSearch).id, ...previous]);
      setInterests("");
      notifyAiUsageChanged();
    } catch {
      setFormError("Could not generate project ideas right now. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveAsTask = async (search: ProjectSearch, idea: ProjectIdea, key: string) => {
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
      title: idea.title,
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
        Loading your project ideas...
      </div>
    );
  }

  return (
    <section className="mt-6">
      <AiUsageIndicator className="mb-4" />
      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
        <div>
          <label htmlFor="project-interests" className="mb-2 block text-sm font-medium text-slate-700">
            Interests
          </label>
          <input
            id="project-interests"
            type="text"
            value={interests}
            onChange={(event) => setInterests(event.target.value)}
            placeholder="AI and soccer"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        {formError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</p>
        ) : null}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex h-11 items-center justify-center rounded-full bg-indigo-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 hover:shadow-indigo-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isGenerating ? "Generating..." : "Generate Ideas"}
          </button>

          {isGenerating ? (
            <span className="text-sm font-medium text-slate-500">This may take a few seconds...</span>
          ) : null}
        </div>
      </form>

      {historyError ? (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {historyError}
        </p>
      ) : null}

      {!historyError && searches.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-slate-600">
          No project ideas yet — tell us your interests above and we&apos;ll generate personal project
          ideas worth adding to your college application portfolio.
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {searches.map((search) => (
            <SearchGroup
              key={search.id}
              search={search}
              isExpanded={expandedSearchIds.includes(search.id)}
              onToggleExpand={handleToggleExpand}
              busyKeys={busyKeys}
              savedKeys={savedKeys}
              saveErrors={saveErrors}
              onSave={(activeSearch, idea, key) => void handleSaveAsTask(activeSearch, idea, key)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
