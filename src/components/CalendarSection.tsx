"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type EventType = "homework" | "club" | "deadline" | "goal" | "other";

type CalendarEvent = {
  id: string;
  user_id: string;
  title: string;
  event_date: string;
  event_time: string | null;
  event_type: EventType;
  created_at: string;
};

type CalendarSectionProps = {
  userId: string;
};

type EventFormProps = {
  title: string;
  eventDate: string;
  eventTime: string;
  eventType: EventType;
  isSubmitting: boolean;
  error: string | null;
  onTitleChange: (value: string) => void;
  onEventDateChange: (value: string) => void;
  onEventTimeChange: (value: string) => void;
  onEventTypeChange: (value: EventType) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

type CalendarGridProps = {
  currentMonth: Date;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  datesWithEvents: Set<string>;
};

type DayEventListProps = {
  selectedDate: Date;
  events: CalendarEvent[];
  busyEventIds: string[];
  onDelete: (event: CalendarEvent) => Promise<void>;
};

const eventTypes: EventType[] = ["homework", "club", "deadline", "goal", "other"];

const eventTypeBadgeClasses: Record<EventType, string> = {
  homework: "border-blue-200 bg-blue-50 text-blue-700",
  club: "border-purple-200 bg-purple-50 text-purple-700",
  deadline: "border-red-200 bg-red-50 text-red-700",
  goal: "border-green-200 bg-green-50 text-green-700",
  other: "border-slate-200 bg-slate-100 text-slate-700",
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toDateKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatMonthLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(date);
}

function formatSelectedDateLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatEventTime(value: string | null) {
  if (!value) {
    return null;
  }

  const [hours, minutes] = value.split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes));

  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date);
}

function buildMonthGrid(monthDate: Date) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();

  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay();
  const gridStart = new Date(year, month, 1 - startOffset);

  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(gridStart);
    day.setDate(gridStart.getDate() + index);
    return day;
  });
}

function EventForm({
  title,
  eventDate,
  eventTime,
  eventType,
  isSubmitting,
  error,
  onTitleChange,
  onEventDateChange,
  onEventTimeChange,
  onEventTypeChange,
  onSubmit,
}: EventFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="event-title" className="mb-2 block text-sm font-medium text-slate-700">
            Event Title
          </label>
          <input
            id="event-title"
            type="text"
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            placeholder="Submit scholarship application"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="event-date" className="mb-2 block text-sm font-medium text-slate-700">
            Date
          </label>
          <input
            id="event-date"
            type="date"
            value={eventDate}
            onChange={(event) => onEventDateChange(event.target.value)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="event-time" className="mb-2 block text-sm font-medium text-slate-700">
            Time (Optional)
          </label>
          <input
            id="event-time"
            type="time"
            value={eventTime}
            onChange={(event) => onEventTimeChange(event.target.value)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="event-type" className="mb-2 block text-sm font-medium text-slate-700">
            Type
          </label>
          <select
            id="event-type"
            value={eventType}
            onChange={(event) => onEventTypeChange(event.target.value as EventType)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          >
            {eventTypes.map((type) => (
              <option key={type} value={type}>
                {type[0].toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex h-11 items-center justify-center rounded-full bg-indigo-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 hover:shadow-indigo-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Adding..." : "Add Event"}
      </button>
    </form>
  );
}

function CalendarGrid({
  currentMonth,
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  datesWithEvents,
}: CalendarGridProps) {
  const days = buildMonthGrid(currentMonth);
  const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onPrevMonth}
          aria-label="Previous month"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 text-slate-600 transition-colors hover:border-slate-400 hover:bg-slate-50 sm:h-9 sm:w-9"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
        </button>
        <h3 className="text-sm font-semibold text-slate-900">{formatMonthLabel(currentMonth)}</h3>
        <button
          type="button"
          onClick={onNextMonth}
          aria-label="Next month"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 text-slate-600 transition-colors hover:border-slate-400 hover:bg-slate-50 sm:h-9 sm:w-9"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500">
        {weekdayLabels.map((label) => (
          <div key={label} className="py-1">
            {label}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((day) => {
          const inCurrentMonth = day.getMonth() === currentMonth.getMonth();
          const dateKey = toDateKey(day);
          const isSelected = dateKey === toDateKey(selectedDate);
          const hasEvents = datesWithEvents.has(dateKey);

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectDate(day)}
              className={`relative h-11 rounded-xl text-sm font-medium transition-colors ${
                isSelected
                  ? "bg-indigo-600 text-white"
                  : "text-slate-700 hover:bg-slate-50"
              } ${inCurrentMonth ? "" : "text-slate-300"}`}
            >
              {day.getDate()}
              {hasEvents ? (
                <span
                  className={`absolute bottom-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${
                    isSelected ? "bg-white" : "bg-indigo-600"
                  }`}
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DayEventList({ selectedDate, events, busyEventIds, onDelete }: DayEventListProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h4 className="text-sm font-semibold text-slate-900">{formatSelectedDateLabel(selectedDate)}</h4>

      {events.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No events on this day.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {events.map((event) => {
            const isBusy = busyEventIds.includes(event.id);
            const formattedTime = formatEventTime(event.event_time);

            return (
              <li
                key={event.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{event.title}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {formattedTime ? (
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                        {formattedTime}
                      </span>
                    ) : null}
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${eventTypeBadgeClasses[event.event_type]}`}
                    >
                      {event.event_type}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void onDelete(event)}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60 sm:h-8 sm:w-8"
                  aria-label={`Delete ${event.title}`}
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 7.5h12m-10.5 0v10.125c0 .621.504 1.125 1.125 1.125h6.75c.621 0 1.125-.504 1.125-1.125V7.5m-8.25 0V6.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V7.5"
                    />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function CalendarSection({ userId }: CalendarSectionProps) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => new Date());

  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [eventType, setEventType] = useState<EventType>("other");
  const [formError, setFormError] = useState<string | null>(null);
  const [isAddingEvent, setIsAddingEvent] = useState(false);

  const [busyEventIds, setBusyEventIds] = useState<string[]>([]);

  useEffect(() => {
    const fetchEvents = async () => {
      setIsLoading(true);
      setLoadError(null);

      const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

      const supabase = createClient();
      const { data, error } = await supabase
        .from("calendar_events")
        .select("id, user_id, title, event_date, event_time, event_type, created_at")
        .eq("user_id", userId)
        .gte("event_date", toDateKey(monthStart))
        .lte("event_date", toDateKey(monthEnd))
        .order("event_date", { ascending: true });

      if (error) {
        setLoadError("Could not load events. Please refresh and try again.");
      } else {
        setEvents((data as CalendarEvent[]) ?? []);
      }

      setIsLoading(false);
    };

    void fetchEvents();
  }, [currentMonth, userId]);

  const datesWithEvents = useMemo(() => {
    return new Set(events.map((event) => event.event_date));
  }, [events]);

  const selectedDateEvents = useMemo(() => {
    const key = toDateKey(selectedDate);
    return events
      .filter((event) => event.event_date === key)
      .sort((a, b) => (a.event_time ?? "99:99").localeCompare(b.event_time ?? "99:99"));
  }, [events, selectedDate]);

  const handleAddEvent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const normalizedTitle = title.trim();

    if (!normalizedTitle) {
      setFormError("Event title is required.");
      return;
    }

    if (!eventDate) {
      setFormError("Event date is required.");
      return;
    }

    setIsAddingEvent(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("calendar_events")
        .insert({
          user_id: userId,
          title: normalizedTitle,
          event_date: eventDate,
          event_time: eventTime || null,
          event_type: eventType,
        })
        .select("id, user_id, title, event_date, event_time, event_type, created_at")
        .single();

      if (error || !data) {
        setFormError("Could not add event. Please try again.");
        return;
      }

      const newEvent = data as CalendarEvent;
      const eventMonth = new Date(newEvent.event_date);

      if (
        eventMonth.getFullYear() === currentMonth.getFullYear() &&
        eventMonth.getMonth() === currentMonth.getMonth()
      ) {
        setEvents((previous) => [...previous, newEvent]);
      }

      setTitle("");
      setEventDate("");
      setEventTime("");
      setEventType("other");
    } catch {
      setFormError("Could not add event. Please try again.");
    } finally {
      setIsAddingEvent(false);
    }
  };

  const handleDeleteEvent = async (event: CalendarEvent) => {
    setBusyEventIds((current) => [...current, event.id]);

    const previousEvents = events;
    setEvents((current) => current.filter((item) => item.id !== event.id));

    const supabase = createClient();
    const { error } = await supabase
      .from("calendar_events")
      .delete()
      .eq("id", event.id)
      .eq("user_id", userId);

    if (error) {
      setEvents(previousEvents);
    }

    setBusyEventIds((current) => current.filter((id) => id !== event.id));
  };

  return (
    <div className="mt-6 space-y-6">
      <EventForm
        title={title}
        eventDate={eventDate}
        eventTime={eventTime}
        eventType={eventType}
        isSubmitting={isAddingEvent}
        error={formError}
        onTitleChange={setTitle}
        onEventDateChange={setEventDate}
        onEventTimeChange={setEventTime}
        onEventTypeChange={setEventType}
        onSubmit={handleAddEvent}
      />

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-6 text-sm font-medium text-slate-600">
          Loading events...
        </div>
      ) : (
        <>
          {loadError ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <CalendarGrid
                currentMonth={currentMonth}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                onPrevMonth={() =>
                  setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
                }
                onNextMonth={() =>
                  setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
                }
                datesWithEvents={datesWithEvents}
              />
            </div>

            <DayEventList
              selectedDate={selectedDate}
              events={selectedDateEvents}
              busyEventIds={busyEventIds}
              onDelete={handleDeleteEvent}
            />
          </div>
        </>
      )}
    </div>
  );
}
