export const TASK_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
] as const;

export const TASK_PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
] as const;

export const TASK_SORT_OPTIONS = [
  { value: "recent", label: "Recently updated" },
  { value: "due_date", label: "Due date" },
  { value: "priority", label: "Priority" },
  { value: "title", label: "Title" },
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number]["value"];
export type TaskPriority = (typeof TASK_PRIORITIES)[number]["value"];
export type TaskSort = (typeof TASK_SORT_OPTIONS)[number]["value"];

export type Task = {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  status_label: string;
  priority: TaskPriority;
  priority_label: string;
  assigned_to: string | null;
  due_date: string | null;
  completed_at: string | null;
  is_completed: boolean;
  is_overdue: boolean;
  due_state: "completed" | "overdue" | "scheduled" | "unscheduled";
  created_at: string | null;
  updated_at: string | null;
};

export type TaskSummary = {
  total: number;
  pending: number;
  in_progress: number;
  completed: number;
  overdue: number;
  completion_rate: number;
};

export type TaskFilters = {
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  sort?: TaskSort;
};

export type TaskMutationPayload = {
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to: string | null;
  due_date: string | null;
};

export type TaskFormValues = {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to: string;
  due_date: string;
};

export type TaskFieldErrorMap = Partial<
  Record<keyof TaskMutationPayload, string[]>
>;

export type TaskListResponse = {
  data: Task[];
  meta: {
    filters: {
      search: string | null;
      status: TaskStatus | null;
      priority: TaskPriority | null;
      sort: TaskSort;
    };
    summary: TaskSummary;
    filtered_count: number;
  };
};

export type TaskResponse = {
  data: Task;
};

export const DEFAULT_SUMMARY: TaskSummary = {
  total: 0,
  pending: 0,
  in_progress: 0,
  completed: 0,
  overdue: 0,
  completion_rate: 0,
};
