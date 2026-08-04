"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import TaskManager from "@/components/TaskManager";
import CalendarSection from "@/components/CalendarSection";
import MentorChat from "@/components/MentorChat";
import OpportunityFinder from "@/components/OpportunityFinder";
import ActivityTracker from "@/components/ActivityTracker";
import ResumeBuilder from "@/components/ResumeBuilder";
import GoalRoadmap from "@/components/GoalRoadmap";
import ProjectGenerator from "@/components/ProjectGenerator";
import Analytics from "@/components/Analytics";

type Tab =
  | "tasks"
  | "calendar"
  | "mentor"
  | "opportunities"
  | "activities"
  | "resume"
  | "goals"
  | "projects"
  | "analytics";

type DashboardTabsProps = {
  userId: string;
};

const tabs: { id: Tab; label: string }[] = [
  { id: "tasks", label: "Tasks" },
  { id: "calendar", label: "Calendar" },
  { id: "mentor", label: "Mentor" },
  { id: "opportunities", label: "Opportunities" },
  { id: "activities", label: "Activities" },
  { id: "resume", label: "Resume" },
  { id: "goals", label: "Goals" },
  { id: "projects", label: "Projects" },
  { id: "analytics", label: "Analytics" },
];

export default function DashboardTabs({ userId }: DashboardTabsProps) {
  const [activeTab, setActiveTab] = useState<Tab>("tasks");
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef(new Map<Tab, HTMLButtonElement>());

  const updateScrollAffordance = useCallback(() => {
    const container = scrollContainerRef.current;

    if (!container) {
      return;
    }

    setCanScrollLeft(container.scrollLeft > 0);
    setCanScrollRight(container.scrollLeft + container.clientWidth < container.scrollWidth - 1);
  }, []);

  useEffect(() => {
    updateScrollAffordance();

    const container = scrollContainerRef.current;

    if (!container) {
      return;
    }

    container.addEventListener("scroll", updateScrollAffordance, { passive: true });
    window.addEventListener("resize", updateScrollAffordance);

    return () => {
      container.removeEventListener("scroll", updateScrollAffordance);
      window.removeEventListener("resize", updateScrollAffordance);
    };
  }, [updateScrollAffordance]);

  useEffect(() => {
    tabRefs.current.get(activeTab)?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
  }, [activeTab]);

  return (
    <div className="mt-8">
      <div className="relative print:hidden">
        <div
          ref={scrollContainerRef}
          className="scrollbar-hide flex gap-6 overflow-x-auto overscroll-x-contain border-b border-slate-200 [-webkit-overflow-scrolling:touch]"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              ref={(element) => {
                if (element) {
                  tabRefs.current.set(tab.id, element);
                } else {
                  tabRefs.current.delete(tab.id);
                }
              }}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-semibold transition-colors ${
                activeTab === tab.id
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {canScrollLeft ? (
          <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white to-transparent" />
        ) : null}
        {canScrollRight ? (
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent" />
        ) : null}
      </div>

      <div className={activeTab === "tasks" ? "block" : "hidden"}>
        <TaskManager userId={userId} />
      </div>
      <div className={activeTab === "calendar" ? "block" : "hidden"}>
        <CalendarSection userId={userId} />
      </div>
      <div className={activeTab === "mentor" ? "block" : "hidden"}>
        <MentorChat userId={userId} />
      </div>
      <div className={activeTab === "opportunities" ? "block" : "hidden"}>
        <OpportunityFinder userId={userId} />
      </div>
      <div className={activeTab === "activities" ? "block" : "hidden"}>
        <ActivityTracker userId={userId} />
      </div>
      <div className={activeTab === "resume" ? "block" : "hidden"}>
        <ResumeBuilder userId={userId} />
      </div>
      <div className={activeTab === "goals" ? "block" : "hidden"}>
        <GoalRoadmap userId={userId} />
      </div>
      <div className={activeTab === "projects" ? "block" : "hidden"}>
        <ProjectGenerator userId={userId} />
      </div>
      <div className={activeTab === "analytics" ? "block" : "hidden"}>
        <Analytics userId={userId} />
      </div>
    </div>
  );
}
