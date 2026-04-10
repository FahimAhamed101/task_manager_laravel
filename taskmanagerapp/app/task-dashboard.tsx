"use client";

import { skipToken } from "@reduxjs/toolkit/query";
import { startTransition, useDeferredValue, useState } from "react";
import TaskForm from "./task-form";
import {
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useGetTaskQuery,
  useGetTasksQuery,
  useUpdateTaskMutation,
} from "./tasks-api";
import {
  DEFAULT_SUMMARY,
  TASK_PRIORITIES,
  TASK_SORT_OPTIONS,
  TASK_STATUSES,
  type Task,
  type TaskFieldErrorMap,
  type TaskMutationPayload,
  type TaskPriority,
  type TaskSort,
  type TaskStatus,
} from "./task-types";

const API_TARGET =
  process.env.NEXT_PUBLIC_TASK_API_URL ?? "http://127.0.0.1:8000/api/v1";

type EditorState = { mode: "create" } | { mode: "edit"; taskId: number };
type Notice = { tone: "success" | "error"; message: string } | null;

const priorityClasses: Record<Task["priority"], string> = {
  low: "bg-emerald-100 text-emerald-900",
  medium: "bg-amber-100 text-amber-900",
  high: "bg-rose-100 text-rose-900",
};

const statusClasses: Record<Task["status"], string> = {
  pending: "bg-slate-900 text-white",
  in_progress: "bg-teal-700 text-white",
  completed: "bg-emerald-700 text-white",
};

const dueStateClasses: Record<Task["due_state"], string> = {
  completed: "bg-emerald-100 text-emerald-900",
  overdue: "bg-rose-100 text-rose-900",
  scheduled: "bg-sky-100 text-sky-900",
  unscheduled: "bg-slate-200 text-slate-700",
};

function classNames(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function formatDate(value?: string | null) {
  if (!value) {
    return "No date";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function formatDateTime(value?: string | null) {
  if (!value) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function dueLabel(task: Task) {
  if (task.due_state === "completed") {
    return "Finished";
  }

  if (task.due_state === "overdue") {
    return `Overdue since ${formatDate(task.due_date)}`;
  }

  if (task.due_state === "scheduled") {
    return `Due ${formatDate(task.due_date)}`;
  }

  return "No deadline";
}

function statusLabel(status: TaskStatus) {
  return TASK_STATUSES.find((option) => option.value === status)?.label ?? status;
}

function extractApiMessage(error: unknown, fallback: string) {
  if (
    typeof error === "object" &&
    error !== null &&
    "data" in error &&
    typeof error.data === "object" &&
    error.data !== null &&
    "message" in error.data &&
    typeof error.data.message === "string"
  ) {
    return error.data.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

function extractFieldErrors(error: unknown): TaskFieldErrorMap | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "data" in error &&
    typeof error.data === "object" &&
    error.data !== null &&
    "errors" in error.data &&
    typeof error.data.errors === "object" &&
    error.data.errors !== null
  ) {
    return error.data.errors as TaskFieldErrorMap;
  }

  return undefined;
}

function SummaryCard({
  label,
  value,
  caption,
}: {
  label: string;
  value: string | number;
  caption: string;
}) {
  return (
    <article className="glass-panel px-5 py-5">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
        {label}
      </p>
      <div className="mt-4 flex items-end justify-between gap-3">
        <p className="text-4xl font-semibold tracking-tight text-slate-950">
          {value}
        </p>
        <span className="rounded-full bg-slate-950/6 px-3 py-1 text-xs font-medium text-slate-600">
          {caption}
        </span>
      </div>
    </article>
  );
}

function LaneEmptyState({
  statusLabel: laneLabel,
  onCreate,
}: {
  statusLabel: string;
  onCreate: () => void;
}) {
  return (
    <div className="flex min-h-52 flex-col items-start justify-center rounded-[28px] border border-dashed border-slate-300/80 bg-white/55 px-5 py-6 text-left">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
        {laneLabel}
      </p>
      <h3 className="mt-3 text-lg font-semibold text-slate-900">
        Nothing in this lane yet.
      </h3>
      <p className="mt-2 max-w-xs text-sm leading-6 text-slate-600">
        Create a task or adjust the filters to see more work in this status lane.
      </p>
      <button className="secondary-button mt-5" type="button" onClick={onCreate}>
        Add task
      </button>
    </div>
  );
}

export default function TaskDashboard() {
  const [editor, setEditor] = useState<EditorState>({ mode: "create" });
  const [formResetToken, setFormResetToken] = useState(0);
  const [draftSearch, setDraftSearch] = useState("");
  const deferredSearch = useDeferredValue(draftSearch);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "">("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "">("");
  const [sortFilter, setSortFilter] = useState<TaskSort>("recent");
  const [notice, setNotice] = useState<Notice>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<number | null>(null);

  const filters = {
    search: deferredSearch.trim() || undefined,
    status: statusFilter || undefined,
    priority: priorityFilter || undefined,
    sort: sortFilter,
  };

  const tasksQuery = useGetTasksQuery(filters);
  const tasks = tasksQuery.data?.data ?? [];
  const summary = tasksQuery.data?.meta.summary ?? DEFAULT_SUMMARY;
  const filteredCount = tasksQuery.data?.meta.filtered_count ?? tasks.length;

  const activeTaskId = editor.mode === "edit" ? editor.taskId : undefined;
  const activeTaskQuery = useGetTaskQuery(activeTaskId ?? skipToken);
  const activeTask =
    activeTaskQuery.data?.data ??
    tasks.find((task) => task.id === activeTaskId);

  const [createTask, createTaskState] = useCreateTaskMutation();
  const [saveTask, saveTaskState] = useUpdateTaskMutation();
  const [patchTaskStatus] = useUpdateTaskMutation();
  const [deleteTask] = useDeleteTaskMutation();

  const formError = editor.mode === "edit" ? saveTaskState.error : createTaskState.error;
  const formMessage = formError
    ? extractApiMessage(formError, "Unable to save the task.")
    : null;
  const formFieldErrors = extractFieldErrors(formError);
  const isSavingTask = createTaskState.isLoading || saveTaskState.isLoading;

  const visibleStatuses = statusFilter
    ? TASK_STATUSES.filter((status) => status.value === statusFilter)
    : TASK_STATUSES;
  const formKey =
    editor.mode === "edit"
      ? `edit-${activeTaskId ?? "loading"}-${activeTask?.updated_at ?? "pending"}`
      : `create-${formResetToken}`;

  function resetMutationState() {
    createTaskState.reset();
    saveTaskState.reset();
  }

  function openCreateTask() {
    resetMutationState();
    startTransition(() => {
      setEditor({ mode: "create" });
      setFormResetToken((current) => current + 1);
    });
  }

  function openTaskEditor(taskId: number) {
    resetMutationState();
    startTransition(() => {
      setEditor({ mode: "edit", taskId });
    });
  }

  async function handleSubmit(payload: TaskMutationPayload) {
    setNotice(null);
    resetMutationState();

    try {
      if (editor.mode === "edit" && activeTaskId !== undefined) {
        await saveTask({ id: activeTaskId, changes: payload }).unwrap();
        setNotice({ tone: "success", message: "Task updated successfully." });
      } else {
        await createTask(payload).unwrap();
        setNotice({ tone: "success", message: "Task created successfully." });
      }

      openCreateTask();
    } catch (error) {
      setNotice({
        tone: "error",
        message: extractApiMessage(error, "Unable to save the task."),
      });
    }
  }

  async function handleDelete(task: Task) {
    if (
      !window.confirm(`Delete "${task.title}"? This action cannot be undone.`)
    ) {
      return;
    }

    setNotice(null);
    setDeletingTaskId(task.id);

    try {
      await deleteTask(task.id).unwrap();

      if (activeTaskId === task.id) {
        openCreateTask();
      }

      setNotice({
        tone: "success",
        message: `"${task.title}" has been removed.`,
      });
    } catch (error) {
      setNotice({
        tone: "error",
        message: extractApiMessage(error, "Unable to delete the task."),
      });
    } finally {
      setDeletingTaskId(null);
    }
  }

  async function handleStatusChange(task: Task, nextStatus: TaskStatus) {
    if (task.status === nextStatus) {
      return;
    }

    setNotice(null);
    setUpdatingTaskId(task.id);

    try {
      await patchTaskStatus({
        id: task.id,
        changes: { status: nextStatus },
      }).unwrap();
      setNotice({
        tone: "success",
        message: `"${task.title}" moved to ${statusLabel(nextStatus)}.`,
      });
    } catch (error) {
      setNotice({
        tone: "error",
        message: extractApiMessage(error, "Unable to change the task status."),
      });
    } finally {
      setUpdatingTaskId(null);
    }
  }

  return (
    <div className="relative isolate">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[460px] bg-[radial-gradient(circle_at_top_left,rgba(15,118,110,0.18),transparent_34%),radial-gradient(circle_at_top_right,rgba(249,115,22,0.16),transparent_28%)]"
      />

      <main className="mx-auto flex w-full max-w-[1480px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 xl:py-8">
        <section className="glass-panel overflow-hidden px-6 py-6 sm:px-8 sm:py-8">
          <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-end">
            <div>
           
              <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
                A focused workspace for shipping, tracking, and closing tasks.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
                RTK Query keeps the Next.js client synchronized with the Laravel
                task API, while the board, filters, and editor make the workflow
                easy to scan and update.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
             
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => tasksQuery.refetch()}
                >
                  {tasksQuery.isFetching ? "Refreshing..." : "Refresh board"}
                </button>
              </div>
            </div>

            <div className="rounded-[32px] border border-slate-200/80 bg-slate-950 px-6 py-6 text-white shadow-[0_20px_60px_rgba(15,23,42,0.22)]">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/65">
                Completion rate
              </p>
              <div className="mt-4 flex items-end justify-between gap-4">
                <p className="text-5xl font-semibold tracking-tight">
                  {summary.completion_rate}%
                </p>
                <span className="rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-white/70">
                  {filteredCount} visible
                </span>
              </div>
              <div className="mt-5 h-3 rounded-full bg-white/10">
                <div
                  className="h-3 rounded-full bg-[linear-gradient(90deg,#2dd4bf_0%,#fb7185_100%)]"
                  style={{ width: `${summary.completion_rate}%` }}
                />
              </div>
              <p className="mt-4 text-sm leading-6 text-white/70">
                API target: <span className="font-mono text-white">{API_TARGET}</span>
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <SummaryCard
            label="Total"
            value={summary.total}
            caption={`${filteredCount} in current view`}
          />
          <SummaryCard
            label="Pending"
            value={summary.pending}
            caption="Queued to start"
          />
          <SummaryCard
            label="In progress"
            value={summary.in_progress}
            caption="Actively moving"
          />
          <SummaryCard
            label="Completed"
            value={summary.completed}
            caption="Closed out"
          />
          <SummaryCard
            label="Overdue"
            value={summary.overdue}
            caption="Needs attention"
          />
        </section>

        {notice ? (
          <section
            aria-live="polite"
            className={classNames(
              "glass-panel flex items-center justify-between gap-4 px-5 py-4 text-sm",
              notice.tone === "success"
                ? "border-emerald-300/70 bg-emerald-50/85 text-emerald-950"
                : "border-rose-300/70 bg-rose-50/85 text-rose-950",
            )}
          >
            <p>{notice.message}</p>
            <button
              className="text-sm font-semibold underline underline-offset-4"
              type="button"
              onClick={() => setNotice(null)}
            >
              Dismiss
            </button>
          </section>
        ) : null}

        <section className="glass-panel px-5 py-5 sm:px-6">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,0.65fr))]">
            <label className="space-y-2">
              <span className="field-label">Search</span>
              <input
                className="field-input"
                placeholder="Search title, description, or assignee"
                value={draftSearch}
                onChange={(event) => setDraftSearch(event.target.value)}
              />
            </label>

            <label className="space-y-2">
              <span className="field-label">Status</span>
              <select
                className="field-input"
                value={statusFilter}
                onChange={(event) =>
                  startTransition(() =>
                    setStatusFilter(event.target.value as TaskStatus | ""),
                  )
                }
              >
                <option value="">All statuses</option>
                {TASK_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="field-label">Priority</span>
              <select
                className="field-input"
                value={priorityFilter}
                onChange={(event) =>
                  startTransition(() =>
                    setPriorityFilter(event.target.value as TaskPriority | ""),
                  )
                }
              >
                <option value="">All priorities</option>
                {TASK_PRIORITIES.map((priority) => (
                  <option key={priority.value} value={priority.value}>
                    {priority.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="field-label">Sort</span>
              <select
                className="field-input"
                value={sortFilter}
                onChange={(event) =>
                  startTransition(() =>
                    setSortFilter(event.target.value as TaskSort),
                  )
                }
              >
                {TASK_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-slate-200/80 pt-4 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <p>
              {tasksQuery.isLoading
                ? "Loading task board..."
                : `${filteredCount} task${filteredCount === 1 ? "" : "s"} in this view`}
            </p>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-500">
              {tasksQuery.isFetching ? "Syncing with backend" : "Live with backend"}
            </p>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
          <aside className="glass-panel overflow-hidden xl:sticky xl:top-6 xl:self-start">
            <div className="border-b border-slate-200/85 px-6 py-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                {editor.mode === "edit" ? "Edit task" : "Create task"}
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                {editor.mode === "edit"
                  ? activeTask?.title ?? "Loading task"
                  : "Plan the next move"}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {editor.mode === "edit"
                  ? "Pull a fresh task record from the API, adjust the fields, and save the update."
                  : "Draft a new task with status, priority, owner, and a clear due date."}
              </p>
            </div>

            <TaskForm
              key={formKey}
              mode={editor.mode}
              initialTask={activeTask}
              isLoading={activeTaskQuery.isFetching}
              isSaving={isSavingTask}
              fieldErrors={formFieldErrors}
              formMessage={formMessage}
              onCancelEdit={openCreateTask}
              onSubmit={handleSubmit}
            />
          </aside>

          <div className="space-y-6">
            {tasksQuery.isError ? (
              <section className="glass-panel px-6 py-8">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-700">
                  Backend connection issue
                </p>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                  The task API could not be reached.
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
                  {extractApiMessage(
                    tasksQuery.error,
                    "Start the Laravel API server or set NEXT_PUBLIC_TASK_API_URL to the correct backend endpoint.",
                  )}
                </p>
                <div className="mt-6">
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => tasksQuery.refetch()}
                  >
                    Retry connection
                  </button>
                </div>
              </section>
            ) : (
              <div className="grid gap-4 xl:grid-cols-3">
                {visibleStatuses.map((lane) => {
                  const laneTasks = tasks.filter((task) => task.status === lane.value);

                  return (
                    <section
                      key={lane.value}
                      className="glass-panel overflow-hidden p-0"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200/85 px-5 py-4">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                            {lane.label}
                          </p>
                          <h3 className="mt-1 text-lg font-semibold text-slate-950">
                            {laneTasks.length} task{laneTasks.length === 1 ? "" : "s"}
                          </h3>
                        </div>
                        <span
                          className={classNames(
                            "rounded-full px-3 py-1 text-xs font-semibold",
                            statusClasses[lane.value],
                          )}
                        >
                          {lane.label}
                        </span>
                      </div>

                      <div className="flex min-h-72 flex-col gap-4 p-4">
                        {tasksQuery.isLoading ? (
                          Array.from({ length: 3 }).map((_, index) => (
                            <div
                              key={`${lane.value}-skeleton-${index}`}
                              className="h-48 animate-pulse rounded-[28px] bg-slate-200/70"
                            />
                          ))
                        ) : laneTasks.length === 0 ? (
                          <LaneEmptyState
                            statusLabel={lane.label}
                            onCreate={openCreateTask}
                          />
                        ) : (
                          laneTasks.map((task) => {
                            const isSelected = activeTaskId === task.id;
                            const isWorking =
                              updatingTaskId === task.id || deletingTaskId === task.id;

                            return (
                              <article
                                key={task.id}
                                className={classNames(
                                  "rounded-[30px] border border-slate-200/85 bg-white/90 p-5 shadow-[0_18px_45px_rgba(15,23,42,0.06)] transition-transform",
                                  isSelected && "border-teal-400 shadow-[0_18px_55px_rgba(13,148,136,0.15)]",
                                  isWorking && "opacity-70",
                                )}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="space-y-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={classNames(
                                          "rounded-full px-3 py-1 text-xs font-semibold",
                                          priorityClasses[task.priority],
                                        )}
                                      >
                                        {task.priority_label}
                                      </span>
                                      <span
                                        className={classNames(
                                          "rounded-full px-3 py-1 text-xs font-semibold",
                                          dueStateClasses[task.due_state],
                                        )}
                                      >
                                        {dueLabel(task)}
                                      </span>
                                    </div>
                                    <div>
                                      <h4 className="text-xl font-semibold tracking-tight text-slate-950">
                                        {task.title}
                                      </h4>
                                      <p className="mt-2 text-sm leading-6 text-slate-600">
                                        {task.description ??
                                          "No additional description was provided for this task."}
                                      </p>
                                    </div>
                                  </div>

                                  <button
                                    className="text-sm font-semibold text-slate-500 underline underline-offset-4"
                                    type="button"
                                    onClick={() => openTaskEditor(task.id)}
                                  >
                                    Edit
                                  </button>
                                </div>

                                <dl className="mt-5 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                                  <div className="rounded-2xl bg-slate-950/[0.03] px-4 py-3">
                                    <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                                      Assignee
                                    </dt>
                                    <dd className="mt-2 font-medium text-slate-900">
                                      {task.assigned_to ?? "Unassigned"}
                                    </dd>
                                  </div>
                                  <div className="rounded-2xl bg-slate-950/[0.03] px-4 py-3">
                                    <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                                      Updated
                                    </dt>
                                    <dd className="mt-2 font-medium text-slate-900">
                                      {formatDateTime(task.updated_at)}
                                    </dd>
                                  </div>
                                </dl>

                                <div className="mt-5">
                                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                                    Move task
                                  </p>
                                  <div className="mt-3 flex flex-wrap gap-2">
                                    {TASK_STATUSES.map((status) => (
                                      <button
                                        key={`${task.id}-${status.value}`}
                                        className={classNames(
                                          "pill-button",
                                          task.status === status.value &&
                                            "border-transparent bg-slate-950 text-white",
                                        )}
                                        type="button"
                                        disabled={isWorking || task.status === status.value}
                                        onClick={() =>
                                          handleStatusChange(task, status.value)
                                        }
                                      >
                                        {status.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200/80 pt-4">
                                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                                    Task #{task.id}
                                  </span>
                                  <button
                                    className="text-sm font-semibold text-rose-700 underline underline-offset-4"
                                    type="button"
                                    disabled={isWorking}
                                    onClick={() => handleDelete(task)}
                                  >
                                    {deletingTaskId === task.id
                                      ? "Removing..."
                                      : "Delete"}
                                  </button>
                                </div>
                              </article>
                            );
                          })
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
