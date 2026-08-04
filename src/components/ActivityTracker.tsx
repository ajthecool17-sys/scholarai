"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type Category = "club" | "volunteer" | "award" | "leadership" | "project" | "research" | "other";

type Activity = {
  id: string;
  user_id: string;
  title: string;
  category: Category;
  organization: string | null;
  role: string | null;
  description: string | null;
  hours: number | null;
  start_date: string | null;
  end_date: string | null;
  is_ongoing: boolean;
  created_at: string;
};

type ActivityTrackerProps = {
  userId: string;
};

type ActivityFormValues = {
  title: string;
  category: Category;
  organization: string;
  role: string;
  description: string;
  hours: string;
  startDate: string;
  endDate: string;
  isOngoing: boolean;
};

type ActivityFormProps = {
  values: ActivityFormValues;
  isSubmitting: boolean;
  isEditing: boolean;
  error: string | null;
  onChange: <K extends keyof ActivityFormValues>(field: K, value: ActivityFormValues[K]) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
};

type ActivityItemProps = {
  activity: Activity;
  isBusy: boolean;
  onEdit: (activity: Activity) => void;
  onDelete: (activity: Activity) => Promise<void>;
};

const categoryOrder: Category[] = ["club", "volunteer", "award", "leadership", "project", "research", "other"];

const categoryOptionLabels: Record<Category, string> = {
  club: "Club",
  volunteer: "Volunteer",
  award: "Award",
  leadership: "Leadership",
  project: "Project",
  research: "Research",
  other: "Other",
};

const categoryGroupLabels: Record<Category, string> = {
  club: "Clubs",
  volunteer: "Volunteer",
  award: "Awards",
  leadership: "Leadership",
  project: "Projects",
  research: "Research",
  other: "Other",
};

const categoryBadgeClasses: Record<Category, string> = {
  club: "border-indigo-200 bg-indigo-50 text-indigo-700",
  volunteer: "border-green-200 bg-green-50 text-green-700",
  award: "border-amber-200 bg-amber-50 text-amber-700",
  leadership: "border-purple-200 bg-purple-50 text-purple-700",
  project: "border-blue-200 bg-blue-50 text-blue-700",
  research: "border-rose-200 bg-rose-50 text-rose-700",
  other: "border-slate-200 bg-slate-50 text-slate-700",
};

const emptyFormValues: ActivityFormValues = {
  title: "",
  category: "club",
  organization: "",
  role: "",
  description: "",
  hours: "",
  startDate: "",
  endDate: "",
  isOngoing: false,
};

function formatDate(value: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatDateRange(activity: Activity) {
  const start = formatDate(activity.start_date);
  const end = activity.is_ongoing ? "Present" : formatDate(activity.end_date);

  if (!start && !end) {
    return null;
  }

  if (start && end) {
    return `${start} \u2013 ${end}`;
  }

  return start ?? end;
}

function activityToFormValues(activity: Activity): ActivityFormValues {
  return {
    title: activity.title,
    category: activity.category,
    organization: activity.organization ?? "",
    role: activity.role ?? "",
    description: activity.description ?? "",
    hours: activity.hours !== null ? String(activity.hours) : "",
    startDate: activity.start_date ?? "",
    endDate: activity.end_date ?? "",
    isOngoing: activity.is_ongoing,
  };
}

function ActivityForm({ values, isSubmitting, isEditing, error, onChange, onSubmit, onCancel }: ActivityFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="activity-title" className="mb-2 block text-sm font-medium text-slate-700">
            Title
          </label>
          <input
            id="activity-title"
            type="text"
            value={values.title}
            onChange={(event) => onChange("title", event.target.value)}
            placeholder="Varsity Soccer"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="activity-category" className="mb-2 block text-sm font-medium text-slate-700">
            Category
          </label>
          <select
            id="activity-category"
            value={values.category}
            onChange={(event) => onChange("category", event.target.value as Category)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          >
            {categoryOrder.map((category) => (
              <option key={category} value={category}>
                {categoryOptionLabels[category]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="activity-organization" className="mb-2 block text-sm font-medium text-slate-700">
            Organization (Optional)
          </label>
          <input
            id="activity-organization"
            type="text"
            value={values.organization}
            onChange={(event) => onChange("organization", event.target.value)}
            placeholder="Lincoln High School"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="activity-role" className="mb-2 block text-sm font-medium text-slate-700">
            Role (Optional)
          </label>
          <input
            id="activity-role"
            type="text"
            value={values.role}
            onChange={(event) => onChange("role", event.target.value)}
            placeholder="Team Captain"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>
      </div>

      <div>
        <label htmlFor="activity-description" className="mb-2 block text-sm font-medium text-slate-700">
          Description (Optional)
        </label>
        <textarea
          id="activity-description"
          value={values.description}
          onChange={(event) => onChange("description", event.target.value)}
          placeholder="Brief details about your involvement and impact"
          rows={3}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="activity-hours" className="mb-2 block text-sm font-medium text-slate-700">
            Hours (Optional)
          </label>
          <input
            id="activity-hours"
            type="number"
            min="0"
            value={values.hours}
            onChange={(event) => onChange("hours", event.target.value)}
            placeholder="e.g. 40"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="activity-start-date" className="mb-2 block text-sm font-medium text-slate-700">
            Start Date (Optional)
          </label>
          <input
            id="activity-start-date"
            type="date"
            value={values.startDate}
            onChange={(event) => onChange("startDate", event.target.value)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="activity-end-date" className="mb-2 block text-sm font-medium text-slate-700">
            End Date (Optional)
          </label>
          <input
            id="activity-end-date"
            type="date"
            value={values.endDate}
            disabled={values.isOngoing}
            onChange={(event) => onChange("endDate", event.target.value)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
          />
        </div>

        <div className="flex items-end pb-2.5">
          <label htmlFor="activity-ongoing" className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              id="activity-ongoing"
              type="checkbox"
              checked={values.isOngoing}
              onChange={(event) => onChange("isOngoing", event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Currently ongoing
          </label>
        </div>
      </div>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 items-center justify-center rounded-full bg-indigo-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 hover:shadow-indigo-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving..." : isEditing ? "Update Activity" : "Add Activity"}
        </button>

        {isEditing ? (
          <button
            type="button"
            onClick={onCancel}
            className="text-sm font-semibold text-slate-500 transition-colors hover:text-slate-700"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}

function ActivityItem({ activity, isBusy, onEdit, onDelete }: ActivityItemProps) {
  const dateRange = formatDateRange(activity);
  const subtitle = [activity.organization, activity.role].filter(Boolean).join(" \u00b7 ");

  return (
    <li className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-slate-900">{activity.title}</p>
          {subtitle ? <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p> : null}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            {dateRange ? (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                {dateRange}
              </span>
            ) : null}
            {activity.hours !== null ? (
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                {activity.hours} hrs
              </span>
            ) : null}
          </div>

          {activity.description ? (
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{activity.description}</p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onEdit(activity)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 sm:h-8 sm:w-8"
            aria-label={`Edit ${activity.title}`}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
              />
            </svg>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onDelete(activity)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60 sm:h-8 sm:w-8"
            aria-label={`Delete ${activity.title}`}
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
      </div>
    </li>
  );
}

export default function ActivityTracker({ userId }: ActivityTrackerProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [formValues, setFormValues] = useState<ActivityFormValues>(emptyFormValues);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [busyActivityIds, setBusyActivityIds] = useState<string[]>([]);

  const groupedActivities = useMemo(() => {
    const groups = new Map<Category, Activity[]>();

    for (const category of categoryOrder) {
      groups.set(
        category,
        activities
          .filter((activity) => activity.category === category)
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
      );
    }

    return groups;
  }, [activities]);

  useEffect(() => {
    const fetchActivities = async () => {
      setIsLoading(true);
      setLoadError(null);

      const supabase = createClient();
      const { data, error } = await supabase
        .from("activities")
        .select(
          "id, user_id, title, category, organization, role, description, hours, start_date, end_date, is_ongoing, created_at",
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        setLoadError("Could not load activities. Please refresh and try again.");
      } else {
        setActivities((data as Activity[]) ?? []);
      }

      setIsLoading(false);
    };

    void fetchActivities();
  }, [userId]);

  const handleFormChange = <K extends keyof ActivityFormValues>(field: K, value: ActivityFormValues[K]) => {
    setFormValues((previous) => ({ ...previous, [field]: value }));
  };

  const resetForm = () => {
    setFormValues(emptyFormValues);
    setEditingActivity(null);
    setFormError(null);
  };

  const handleEdit = (activity: Activity) => {
    setEditingActivity(activity);
    setFormValues(activityToFormValues(activity));
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const normalizedTitle = formValues.title.trim();

    if (!normalizedTitle) {
      setFormError("Activity title is required.");
      return;
    }

    const parsedHours = formValues.hours.trim() ? Number(formValues.hours) : null;

    if (parsedHours !== null && (Number.isNaN(parsedHours) || parsedHours < 0)) {
      setFormError("Hours must be a valid non-negative number.");
      return;
    }

    const payload = {
      title: normalizedTitle,
      category: formValues.category,
      organization: formValues.organization.trim() || null,
      role: formValues.role.trim() || null,
      description: formValues.description.trim() || null,
      hours: parsedHours,
      start_date: formValues.startDate || null,
      end_date: formValues.isOngoing ? null : formValues.endDate || null,
      is_ongoing: formValues.isOngoing,
    };

    setIsSubmitting(true);
    const supabase = createClient();

    try {
      if (editingActivity) {
        const previousActivity = editingActivity;
        const optimisticActivity: Activity = { ...previousActivity, ...payload };

        setActivities((previous) =>
          previous.map((activity) => (activity.id === previousActivity.id ? optimisticActivity : activity)),
        );
        resetForm();

        const { error } = await supabase
          .from("activities")
          .update(payload)
          .eq("id", previousActivity.id)
          .eq("user_id", userId);

        if (error) {
          setActivities((previous) =>
            previous.map((activity) => (activity.id === previousActivity.id ? previousActivity : activity)),
          );
          setFormError("Could not update activity. Please try again.");
        }
      } else {
        const { data, error } = await supabase
          .from("activities")
          .insert({ user_id: userId, ...payload })
          .select(
            "id, user_id, title, category, organization, role, description, hours, start_date, end_date, is_ongoing, created_at",
          )
          .single();

        if (error || !data) {
          setFormError("Could not add activity. Please try again.");
          return;
        }

        setActivities((previous) => [data as Activity, ...previous]);
        resetForm();
      }
    } catch {
      setFormError("Could not save activity. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (activity: Activity) => {
    setBusyActivityIds((current) => [...current, activity.id]);

    const previousActivities = activities;
    setActivities((current) => current.filter((item) => item.id !== activity.id));

    if (editingActivity?.id === activity.id) {
      resetForm();
    }

    const supabase = createClient();
    const { error } = await supabase.from("activities").delete().eq("id", activity.id).eq("user_id", userId);

    if (error) {
      setActivities(previousActivities);
    }

    setBusyActivityIds((current) => current.filter((id) => id !== activity.id));
  };

  if (isLoading) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-6 text-sm font-medium text-slate-600">
        Loading activities...
      </div>
    );
  }

  return (
    <section className="mt-6">
      <ActivityForm
        values={formValues}
        isSubmitting={isSubmitting}
        isEditing={Boolean(editingActivity)}
        error={formError}
        onChange={handleFormChange}
        onSubmit={handleSubmit}
        onCancel={resetForm}
      />

      {loadError ? (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </p>
      ) : null}

      {!loadError && activities.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-slate-600">
          No activities yet — start building your profile above!
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {categoryOrder.map((category) => {
            const categoryActivities = groupedActivities.get(category) ?? [];

            if (categoryActivities.length === 0) {
              return null;
            }

            return (
              <div key={category}>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold text-slate-900">{categoryGroupLabels[category]}</h2>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium ${categoryBadgeClasses[category]}`}
                  >
                    {categoryActivities.length}
                  </span>
                </div>

                <ul className="mt-4 space-y-3">
                  {categoryActivities.map((activity) => (
                    <ActivityItem
                      key={activity.id}
                      activity={activity}
                      isBusy={busyActivityIds.includes(activity.id)}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                    />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
