"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type Priority = "low" | "medium" | "high";

type Task = {
  id: string;
  user_id: string;
  title: string;
  due_date: string | null;
  priority: Priority;
  completed: boolean;
  created_at: string;
};

type TaskManagerProps = {
  userId: string;
};

type TaskFormProps = {
  title: string;
  dueDate: string;
  priority: Priority;
  isSubmitting: boolean;
  error: string | null;
  onTitleChange: (value: string) => void;
  onDueDateChange: (value: string) => void;
  onPriorityChange: (value: Priority) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

type TaskItemProps = {
  task: Task;
  isBusy: boolean;
  onToggle: (task: Task) => Promise<void>;
  onDelete: (task: Task) => Promise<void>;
};

const priorityOrder: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const priorityBadgeClasses: Record<Priority, string> = {
  high: "border-red-200 bg-red-50 text-red-700",
  medium: "border-amber-200 bg-amber-50 text-amber-700",
  low: "border-slate-200 bg-slate-100 text-slate-700",
};

function compareTasks(a: Task, b: Task) {
  const aHasDueDate = Boolean(a.due_date);
  const bHasDueDate = Boolean(b.due_date);

  if (aHasDueDate && bHasDueDate) {
    const dateDiff =
      new Date(a.due_date as string).getTime() -
      new Date(b.due_date as string).getTime();

    if (dateDiff !== 0) {
      return dateDiff;
    }
  }

  if (aHasDueDate !== bHasDueDate) {
    return aHasDueDate ? -1 : 1;
  }

  if (!aHasDueDate && !bHasDueDate) {
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];

    if (priorityDiff !== 0) {
      return priorityDiff;
    }
  }

  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
}

function sortTasks(taskList: Task[]) {
  return [...taskList].sort(compareTasks);
}

function formatDueDate(value: string | null) {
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

function TaskForm({
  title,
  dueDate,
  priority,
  isSubmitting,
  error,
  onTitleChange,
  onDueDateChange,
  onPriorityChange,
  onSubmit,
}: TaskFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
      <div>
        <label htmlFor="task-title" className="mb-2 block text-sm font-medium text-slate-700">
          Task Title
        </label>
        <input
          id="task-title"
          type="text"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder="Finish scholarship essay draft"
          className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="task-due-date" className="mb-2 block text-sm font-medium text-slate-700">
            Due Date (Optional)
          </label>
          <input
            id="task-due-date"
            type="date"
            value={dueDate}
            onChange={(event) => onDueDateChange(event.target.value)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          />
        </div>

        <div>
          <label htmlFor="task-priority" className="mb-2 block text-sm font-medium text-slate-700">
            Priority
          </label>
          <select
            id="task-priority"
            value={priority}
            onChange={(event) => onPriorityChange(event.target.value as Priority)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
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
        {isSubmitting ? "Adding..." : "Add Task"}
      </button>
    </form>
  );
}

function TaskItem({ task, isBusy, onToggle, onDelete }: TaskItemProps) {
  return (
    <li className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <input
          type="checkbox"
          checked={task.completed}
          disabled={isBusy}
          onChange={() => void onToggle(task)}
          className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          aria-label={`Mark ${task.title} as ${task.completed ? "incomplete" : "complete"}`}
        />

        <div className="min-w-0">
          <p
            className={`truncate font-medium ${
              task.completed ? "text-slate-500 line-through" : "text-slate-900"
            }`}
          >
            {task.title}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {task.due_date ? (
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                Due {formatDueDate(task.due_date)}
              </span>
            ) : null}
            <span
              className={`rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${priorityBadgeClasses[task.priority]}`}
            >
              {task.priority}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={isBusy}
        onClick={() => void onDelete(task)}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60 sm:h-8 sm:w-8"
        aria-label={`Delete ${task.title}`}
      >
        <svg
          className="h-4 w-4"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.8}
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 7.5h12m-10.5 0v10.125c0 .621.504 1.125 1.125 1.125h6.75c.621 0 1.125-.504 1.125-1.125V7.5m-8.25 0V6.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V7.5"
          />
        </svg>
      </button>
    </li>
  );
}

export default function TaskManager({ userId }: TaskManagerProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [formError, setFormError] = useState<string | null>(null);
  const [isAddingTask, setIsAddingTask] = useState(false);

  const [busyTaskIds, setBusyTaskIds] = useState<string[]>([]);

  const todoTasks = useMemo(
    () => sortTasks(tasks.filter((task) => !task.completed)),
    [tasks],
  );

  const completedTasks = useMemo(
    () => sortTasks(tasks.filter((task) => task.completed)),
    [tasks],
  );

  useEffect(() => {
    const fetchTasks = async () => {
      setIsLoading(true);
      setLoadError(null);

      const supabase = createClient();
      const { data, error } = await supabase
        .from("tasks")
        .select("id, user_id, title, due_date, priority, completed, created_at")
        .eq("user_id", userId)
        .order("due_date", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true });

      if (error) {
        setLoadError("Could not load tasks. Please refresh and try again.");
      } else {
        setTasks(sortTasks((data as Task[]) ?? []));
      }

      setIsLoading(false);
    };

    void fetchTasks();
  }, [userId]);

  const handleAddTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const normalizedTitle = title.trim();

    if (!normalizedTitle) {
      setFormError("Task title is required.");
      return;
    }

    setIsAddingTask(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          user_id: userId,
          title: normalizedTitle,
          due_date: dueDate || null,
          priority,
          completed: false,
        })
        .select("id, user_id, title, due_date, priority, completed, created_at")
        .single();

      if (error || !data) {
        setFormError("Could not add task. Please try again.");
        return;
      }

      setTasks((previous) => sortTasks([data as Task, ...previous]));
      setTitle("");
      setDueDate("");
      setPriority("medium");
    } catch {
      setFormError("Could not add task. Please try again.");
    } finally {
      setIsAddingTask(false);
    }
  };

  const handleToggleCompleted = async (task: Task) => {
    const nextCompleted = !task.completed;

    setBusyTaskIds((current) => [...current, task.id]);
    setTasks((previous) =>
      previous.map((item) =>
        item.id === task.id ? { ...item, completed: nextCompleted } : item,
      ),
    );

    const supabase = createClient();
    const { error } = await supabase
      .from("tasks")
      .update({ completed: nextCompleted })
      .eq("id", task.id)
      .eq("user_id", userId);

    if (error) {
      setTasks((previous) =>
        previous.map((item) =>
          item.id === task.id ? { ...item, completed: task.completed } : item,
        ),
      );
    }

    setBusyTaskIds((current) => current.filter((id) => id !== task.id));
  };

  const handleDeleteTask = async (task: Task) => {
    setBusyTaskIds((current) => [...current, task.id]);

    const previousTasks = tasks;
    setTasks((current) => current.filter((item) => item.id !== task.id));

    const supabase = createClient();
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", task.id)
      .eq("user_id", userId);

    if (error) {
      setTasks(previousTasks);
    }

    setBusyTaskIds((current) => current.filter((id) => id !== task.id));
  };

  if (isLoading) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-6 text-sm font-medium text-slate-600">
        Loading tasks...
      </div>
    );
  }

  return (
    <section className="mt-6">
      <TaskForm
        title={title}
        dueDate={dueDate}
        priority={priority}
        isSubmitting={isAddingTask}
        error={formError}
        onTitleChange={setTitle}
        onDueDateChange={setDueDate}
        onPriorityChange={setPriority}
        onSubmit={handleAddTask}
      />

      {loadError ? (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </p>
      ) : null}

      {!loadError && tasks.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center text-slate-600">
          No tasks yet - add your first one above!
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">To Do</h2>
            {todoTasks.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No pending tasks.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {todoTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    isBusy={busyTaskIds.includes(task.id)}
                    onToggle={handleToggleCompleted}
                    onDelete={handleDeleteTask}
                  />
                ))}
              </ul>
            )}
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-900">Completed</h2>
            {completedTasks.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No completed tasks yet.</p>
            ) : (
              <ul className="mt-4 space-y-3 opacity-85">
                {completedTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    isBusy={busyTaskIds.includes(task.id)}
                    onToggle={handleToggleCompleted}
                    onDelete={handleDeleteTask}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
