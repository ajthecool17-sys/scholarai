"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import AiUsageIndicator from "@/components/AiUsageIndicator";
import { notifyAiUsageChanged } from "@/utils/ai-usage-events";

type Category = "club" | "volunteer" | "award" | "leadership" | "project" | "research" | "other";

type Activity = {
  id: string;
  title: string;
  category: Category;
  organization: string | null;
  role: string | null;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  is_ongoing: boolean;
  created_at: string;
};

type ResumeProfile = {
  id: string;
  user_id: string;
  full_name: string;
  school: string | null;
  graduation_year: number | null;
  gpa: number | null;
  email: string | null;
  phone: string | null;
  summary: string | null;
};

type ProfileFormValues = {
  fullName: string;
  school: string;
  graduationYear: string;
  gpa: string;
  email: string;
  phone: string;
  summary: string;
};

type ResumeBuilderProps = {
  userId: string;
};

type ProfileFormProps = {
  values: ProfileFormValues;
  isSaving: boolean;
  saveSuccess: boolean;
  error: string | null;
  onChange: <K extends keyof ProfileFormValues>(field: K, value: ProfileFormValues[K]) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

// Resume section order follows standard resume conventions (leadership and awards first).
const sectionOrder: Category[] = ["leadership", "club", "volunteer", "award", "project", "research", "other"];

const sectionHeadings: Record<Category, string> = {
  leadership: "Leadership Experience",
  club: "Extracurricular Activities",
  volunteer: "Volunteer Experience",
  award: "Awards & Honors",
  project: "Projects",
  research: "Research Experience",
  other: "Additional Experience",
};

const emptyProfileValues: ProfileFormValues = {
  fullName: "",
  school: "",
  graduationYear: "",
  gpa: "",
  email: "",
  phone: "",
  summary: "",
};

function profileToFormValues(profile: ResumeProfile): ProfileFormValues {
  return {
    fullName: profile.full_name,
    school: profile.school ?? "",
    graduationYear: profile.graduation_year !== null ? String(profile.graduation_year) : "",
    gpa: profile.gpa !== null ? String(profile.gpa) : "",
    email: profile.email ?? "",
    phone: profile.phone ?? "",
    summary: profile.summary ?? "",
  };
}

function formatMonthYear(value: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(date);
}

function formatDateRange(activity: Activity) {
  const start = formatMonthYear(activity.start_date);
  const end = activity.is_ongoing ? "Present" : formatMonthYear(activity.end_date);

  if (!start && !end) {
    return null;
  }

  if (start && end) {
    return `${start} \u2013 ${end}`;
  }

  return start ?? end;
}

function activitySortKey(activity: Activity) {
  return new Date(activity.start_date ?? activity.created_at).getTime();
}

function ProfileForm({ values, isSaving, saveSuccess, error, onChange, onSubmit }: ProfileFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 print:hidden">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="resume-full-name" className="mb-2 block text-sm font-medium text-slate-700">
            Full Name
          </label>
          <input
            id="resume-full-name"
            type="text"
            value={values.fullName}
            onChange={(event) => onChange("fullName", event.target.value)}
            placeholder="Jordan Lee"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="resume-school" className="mb-2 block text-sm font-medium text-slate-700">
            School
          </label>
          <input
            id="resume-school"
            type="text"
            value={values.school}
            onChange={(event) => onChange("school", event.target.value)}
            placeholder="Lincoln High School"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="resume-graduation-year" className="mb-2 block text-sm font-medium text-slate-700">
            Graduation Year
          </label>
          <input
            id="resume-graduation-year"
            type="number"
            value={values.graduationYear}
            onChange={(event) => onChange("graduationYear", event.target.value)}
            placeholder="2027"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="resume-gpa" className="mb-2 block text-sm font-medium text-slate-700">
            GPA (Optional)
          </label>
          <input
            id="resume-gpa"
            type="number"
            step="0.01"
            min="0"
            value={values.gpa}
            onChange={(event) => onChange("gpa", event.target.value)}
            placeholder="3.9"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="resume-email" className="mb-2 block text-sm font-medium text-slate-700">
            Email
          </label>
          <input
            id="resume-email"
            type="email"
            value={values.email}
            onChange={(event) => onChange("email", event.target.value)}
            placeholder="jordan@example.com"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="resume-phone" className="mb-2 block text-sm font-medium text-slate-700">
            Phone (Optional)
          </label>
          <input
            id="resume-phone"
            type="tel"
            value={values.phone}
            onChange={(event) => onChange("phone", event.target.value)}
            placeholder="(555) 123-4567"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>
      </div>

      <div>
        <label htmlFor="resume-summary" className="mb-2 block text-sm font-medium text-slate-700">
          Summary (Optional)
        </label>
        <textarea
          id="resume-summary"
          value={values.summary}
          onChange={(event) => onChange("summary", event.target.value)}
          placeholder="A brief 1-2 sentence objective or summary"
          rows={2}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
        />
      </div>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex h-11 items-center justify-center rounded-full bg-indigo-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 hover:shadow-indigo-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? "Saving..." : "Save"}
        </button>

        {saveSuccess ? <span className="text-sm font-medium text-green-600">Saved!</span> : null}
      </div>
    </form>
  );
}

export default function ResumeBuilder({ userId }: ResumeBuilderProps) {
  const [profileValues, setProfileValues] = useState<ProfileFormValues>(emptyProfileValues);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoadingActivities, setIsLoadingActivities] = useState(true);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);

  const [polishedDescriptions, setPolishedDescriptions] = useState<Record<string, string> | null>(null);
  const [isPolishedView, setIsPolishedView] = useState(false);
  const [isPolishing, setIsPolishing] = useState(false);
  const [polishError, setPolishError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      setIsLoadingProfile(true);
      setProfileError(null);

      const supabase = createClient();
      const { data, error } = await supabase
        .from("resume_profile")
        .select("id, user_id, full_name, school, graduation_year, gpa, email, phone, summary")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        setProfileError("Could not load your resume profile. Please refresh and try again.");
      } else if (data) {
        setProfileValues(profileToFormValues(data as ResumeProfile));
      }

      setIsLoadingProfile(false);
    };

    void fetchProfile();
  }, [userId]);

  useEffect(() => {
    const fetchActivities = async () => {
      setIsLoadingActivities(true);
      setActivitiesError(null);

      const supabase = createClient();
      const { data, error } = await supabase
        .from("activities")
        .select("id, title, category, organization, role, description, start_date, end_date, is_ongoing, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        setActivitiesError("Could not load activities. Please refresh and try again.");
      } else {
        setActivities((data as Activity[]) ?? []);
      }

      setIsLoadingActivities(false);
    };

    void fetchActivities();
  }, [userId]);

  useEffect(() => {
    if (!saveSuccess) {
      return;
    }

    const timeout = setTimeout(() => setSaveSuccess(false), 2500);
    return () => clearTimeout(timeout);
  }, [saveSuccess]);

  const groupedActivities = useMemo(() => {
    const groups = new Map<Category, Activity[]>();

    for (const category of sectionOrder) {
      groups.set(
        category,
        activities.filter((activity) => activity.category === category).sort((a, b) => activitySortKey(b) - activitySortKey(a)),
      );
    }

    return groups;
  }, [activities]);

  const handleProfileChange = <K extends keyof ProfileFormValues>(field: K, value: ProfileFormValues[K]) => {
    setProfileValues((previous) => ({ ...previous, [field]: value }));
  };

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileError(null);

    const fullName = profileValues.fullName.trim();
    const school = profileValues.school.trim();
    const email = profileValues.email.trim();

    if (!fullName || !school || !email) {
      setProfileError("Full name, school, and email are required.");
      return;
    }

    const graduationYear = profileValues.graduationYear.trim() ? Number(profileValues.graduationYear) : null;

    if (graduationYear !== null && !Number.isInteger(graduationYear)) {
      setProfileError("Graduation year must be a valid year.");
      return;
    }

    const gpa = profileValues.gpa.trim() ? Number(profileValues.gpa) : null;

    if (gpa !== null && (Number.isNaN(gpa) || gpa < 0)) {
      setProfileError("GPA must be a valid non-negative number.");
      return;
    }

    const payload = {
      full_name: fullName,
      school,
      graduation_year: graduationYear,
      gpa,
      email,
      phone: profileValues.phone.trim() || null,
      summary: profileValues.summary.trim() || null,
    };

    setIsSavingProfile(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("resume_profile")
        .upsert({ user_id: userId, ...payload }, { onConflict: "user_id" })
        .select("id, user_id, full_name, school, graduation_year, gpa, email, phone, summary")
        .single();

      if (error || !data) {
        setProfileError("Could not save your resume profile. Please try again.");
        return;
      }

      setProfileValues(profileToFormValues(data as ResumeProfile));
      setSaveSuccess(true);
    } catch {
      setProfileError("Could not save your resume profile. Please try again.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePolishClick = async () => {
    if (isPolishedView) {
      setIsPolishedView(false);
      return;
    }

    if (polishedDescriptions) {
      setIsPolishedView(true);
      return;
    }

    const items = activities
      .filter((activity) => activity.description && activity.description.trim())
      .map((activity) => ({
        id: activity.id,
        title: activity.title,
        organization: activity.organization ?? undefined,
        role: activity.role ?? undefined,
        description: (activity.description as string).trim(),
      }));

    if (items.length === 0) {
      setPolishError("Add descriptions to your activities first, then try polishing.");
      return;
    }

    setIsPolishing(true);
    setPolishError(null);

    try {
      const response = await fetch("/api/resume/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activities: items }),
      });

      const data = (await response.json()) as { polished?: { id: string; text: string }[]; error?: string };

      if (!response.ok || !data.polished) {
        setPolishError(data.error ?? "Could not polish your descriptions right now. Please try again.");
        return;
      }

      const map: Record<string, string> = {};
      for (const entry of data.polished) {
        map[entry.id] = entry.text;
      }

      setPolishedDescriptions(map);
      setIsPolishedView(true);
      notifyAiUsageChanged();
    } catch {
      setPolishError("Could not polish your descriptions right now. Please try again.");
    } finally {
      setIsPolishing(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const polishButtonLabel = isPolishing
    ? "Polishing..."
    : isPolishedView
      ? "Revert to Original"
      : polishedDescriptions
        ? "Show Polished"
        : "Polish with AI";

  const isLoading = isLoadingProfile || isLoadingActivities;
  const contactLine = [profileValues.email, profileValues.phone]
    .filter((value) => value && value.trim())
    .join(" \u00b7 ");
  const displayName = profileValues.fullName.trim() || "Your Name";
  const schoolLine = [profileValues.school.trim(), profileValues.graduationYear.trim() ? `Class of ${profileValues.graduationYear.trim()}` : null]
    .filter(Boolean)
    .join(" \u00b7 ");

  if (isLoading) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-6 text-sm font-medium text-slate-600">
        Loading your resume...
      </div>
    );
  }

  return (
    <section className="mt-6">
      <ProfileForm
        values={profileValues}
        isSaving={isSavingProfile}
        saveSuccess={saveSuccess}
        error={profileError}
        onChange={handleProfileChange}
        onSubmit={handleProfileSubmit}
      />

      <div className="mt-6 flex flex-wrap items-center gap-3 print:hidden">
        <AiUsageIndicator />
        <button
          type="button"
          onClick={() => void handlePolishClick()}
          disabled={isPolishing}
          className="inline-flex h-11 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 px-6 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {polishButtonLabel}
        </button>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex h-11 items-center justify-center rounded-full border border-slate-300 px-6 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50"
        >
          Export / Print
        </button>

        {polishError ? <p className="text-sm text-red-700">{polishError}</p> : null}
      </div>

      {activitiesError ? (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {activitiesError}
        </p>
      ) : null}

      {!activitiesError && activities.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-slate-600">
          No activities yet — add some in the Activities tab first to generate your resume.
        </div>
      ) : (
        <div className="resume-preview mt-8 rounded-2xl border border-slate-200 bg-white p-5 font-serif text-slate-900 sm:p-8 md:p-10 print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <header className="border-b border-slate-300 pb-4 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-black">{displayName}</h1>
            {schoolLine ? <p className="mt-1 text-sm text-slate-700">{schoolLine}</p> : null}
            {contactLine ? <p className="mt-1 text-sm text-slate-700">{contactLine}</p> : null}
            {profileValues.gpa.trim() ? <p className="mt-1 text-sm text-slate-700">GPA: {profileValues.gpa.trim()}</p> : null}
            {profileValues.summary.trim() ? (
              <p className="mt-3 text-sm leading-relaxed text-slate-800">{profileValues.summary.trim()}</p>
            ) : null}
          </header>

          <div className="mt-6 space-y-6">
            {sectionOrder.map((category) => {
              const sectionActivities = groupedActivities.get(category) ?? [];

              if (sectionActivities.length === 0) {
                return null;
              }

              return (
                <div key={category}>
                  <h2 className="text-sm font-bold uppercase tracking-wide text-black">
                    {sectionHeadings[category]}
                  </h2>
                  <div className="mt-2 space-y-4">
                    {sectionActivities.map((activity) => {
                      const dateRange = formatDateRange(activity);
                      const subtitle = [activity.organization, activity.role].filter(Boolean).join(" \u00b7 ");
                      const description = isPolishedView
                        ? polishedDescriptions?.[activity.id] ?? activity.description
                        : activity.description;

                      return (
                        <div key={activity.id}>
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                            <p className="font-semibold text-black">
                              {activity.title}
                              {subtitle ? <span className="font-normal text-slate-700"> — {subtitle}</span> : null}
                            </p>
                            {dateRange ? <p className="text-sm text-slate-600">{dateRange}</p> : null}
                          </div>
                          {description ? (
                            <ul className="mt-1 list-disc pl-5 text-sm leading-relaxed text-slate-800">
                              <li>{description}</li>
                            </ul>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
