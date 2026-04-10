"use client";

import { useState, type FormEvent } from "react";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskFieldErrorMap,
  type TaskFormValues,
  type TaskMutationPayload,
} from "./task-types";

type TaskFormProps = {
  mode: "create" | "edit";
  initialTask?: Task;
  isLoading?: boolean;
  isSaving: boolean;
  fieldErrors?: TaskFieldErrorMap;
  formMessage?: string | null;
  onCancelEdit: () => void;
  onSubmit: (payload: TaskMutationPayload) => Promise<void> | void;
};

function buildFormState(task?: Task): TaskFormValues {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? "pending",
    priority: task?.priority ?? "medium",
    assigned_to: task?.assigned_to ?? "",
    due_date: task?.due_date ?? "",
  };
}

export default function TaskForm({
  mode,
  initialTask,
  isLoading = false,
  isSaving,
  fieldErrors,
  formMessage,
  onCancelEdit,
  onSubmit,
}: TaskFormProps) {
  const [values, setValues] = useState<TaskFormValues>(() =>
    buildFormState(initialTask),
  );
  const [localError, setLocalError] = useState<string | null>(null);

  function updateField<Key extends keyof TaskFormValues>(
    field: Key,
    value: TaskFormValues[Key],
  ) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }));
  }

  function resetForm() {
    setValues(buildFormState(initialTask));
    setLocalError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (values.title.trim() === "") {
      setLocalError("A task title is required.");

      return;
    }

    setLocalError(null);

    await onSubmit({
      title: values.title.trim(),
      description: values.description.trim() || null,
      status: values.status,
      priority: values.priority,
      assigned_to: values.assigned_to.trim() || null,
      due_date: values.due_date || null,
    });
  }

  function fieldError(field: keyof TaskMutationPayload): string | null {
    return fieldErrors?.[field]?.[0] ?? null;
  }

  if (mode === "edit" && isLoading && !initialTask) {
    return (
      <div className="space-y-4 p-6">
        <div className="h-6 w-40 animate-pulse rounded-full bg-slate-200/80" />
        <div className="h-14 animate-pulse rounded-3xl bg-slate-200/70" />
        <div className="h-28 animate-pulse rounded-3xl bg-slate-200/60" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-14 animate-pulse rounded-3xl bg-slate-200/70" />
          <div className="h-14 animate-pulse rounded-3xl bg-slate-200/70" />
        </div>
        <div className="h-14 animate-pulse rounded-3xl bg-slate-200/70" />
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-4 p-6" onSubmit={handleSubmit}>
      {formMessage ? (
        <div className="rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {formMessage}
        </div>
      ) : null}

      <div className="space-y-2">
        <label className="field-label" htmlFor="task-title">
          Title
        </label>
        <input
          id="task-title"
          className="field-input"
          maxLength={160}
          placeholder="Ship launch checklist"
          value={values.title}
          onChange={(event) => updateField("title", event.target.value)}
        />
        {localError || fieldError("title") ? (
          <p className="field-error">{localError ?? fieldError("title")}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label className="field-label" htmlFor="task-description">
          Description
        </label>
        <textarea
          id="task-description"
          className="field-input min-h-32 resize-y"
          maxLength={2000}
          placeholder="Capture the deliverables, dependencies, and what done looks like."
          value={values.description}
          onChange={(event) => updateField("description", event.target.value)}
        />
        {fieldError("description") ? (
          <p className="field-error">{fieldError("description")}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="field-label" htmlFor="task-status">
            Status
          </label>
          <select
            id="task-status"
            className="field-input"
            value={values.status}
            onChange={(event) =>
              updateField("status", event.target.value as TaskFormValues["status"])
            }
          >
            {TASK_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
          {fieldError("status") ? (
            <p className="field-error">{fieldError("status")}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label className="field-label" htmlFor="task-priority">
            Priority
          </label>
          <select
            id="task-priority"
            className="field-input"
            value={values.priority}
            onChange={(event) =>
              updateField(
                "priority",
                event.target.value as TaskFormValues["priority"],
              )
            }
          >
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority.value} value={priority.value}>
                {priority.label}
              </option>
            ))}
          </select>
          {fieldError("priority") ? (
            <p className="field-error">{fieldError("priority")}</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="field-label" htmlFor="task-assigned-to">
            Assigned to
          </label>
          <input
            id="task-assigned-to"
            className="field-input"
            maxLength={80}
            placeholder="Product Ops"
            value={values.assigned_to}
            onChange={(event) => updateField("assigned_to", event.target.value)}
          />
          {fieldError("assigned_to") ? (
            <p className="field-error">{fieldError("assigned_to")}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label className="field-label" htmlFor="task-due-date">
            Due date
          </label>
          <input
            id="task-due-date"
            className="field-input"
            type="date"
            value={values.due_date}
            onChange={(event) => updateField("due_date", event.target.value)}
          />
          {fieldError("due_date") ? (
            <p className="field-error">{fieldError("due_date")}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <button className="primary-button flex-1" disabled={isSaving}>
          {isSaving
            ? mode === "edit"
              ? "Saving changes..."
              : "Creating task..."
            : mode === "edit"
              ? "Save changes"
              : "Create task"}
        </button>
        <button
          className="secondary-button sm:min-w-36"
          type="button"
          onClick={mode === "edit" ? onCancelEdit : resetForm}
        >
          {mode === "edit" ? "Cancel" : "Reset"}
        </button>
      </div>
    </form>
  );
}
