import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type {
  TaskFilters,
  TaskListResponse,
  TaskMutationPayload,
  TaskResponse,
} from "./task-types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_TASK_API_URL ?? "http://127.0.0.1:8000/api/v1";

function buildTaskParams(filters?: TaskFilters | void): Record<string, string> {
  const params: Record<string, string> = {
    sort: filters?.sort ?? "recent",
  };

  if (filters?.search) {
    params.search = filters.search;
  }

  if (filters?.status) {
    params.status = filters.status;
  }

  if (filters?.priority) {
    params.priority = filters.priority;
  }

  return params;
}

export const tasksApi = createApi({
  reducerPath: "tasksApi",
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    prepareHeaders: (headers) => {
      headers.set("Accept", "application/json");

      return headers;
    },
  }),
  tagTypes: ["Task"],
  endpoints: (builder) => ({
    getTasks: builder.query<TaskListResponse, TaskFilters | void>({
      query: (filters) => ({
        url: "/tasks",
        params: buildTaskParams(filters),
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((task) => ({ type: "Task" as const, id: task.id })),
              { type: "Task" as const, id: "LIST" },
            ]
          : [{ type: "Task" as const, id: "LIST" }],
    }),
    getTask: builder.query<TaskResponse, number>({
      query: (taskId) => `/tasks/${taskId}`,
      providesTags: (_result, _error, taskId) => [
        { type: "Task" as const, id: taskId },
      ],
    }),
    createTask: builder.mutation<TaskResponse, TaskMutationPayload>({
      query: (body) => ({
        url: "/tasks",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Task", id: "LIST" }],
    }),
    updateTask: builder.mutation<
      TaskResponse,
      { id: number; changes: Partial<TaskMutationPayload> }
    >({
      query: ({ id, changes }) => ({
        url: `/tasks/${id}`,
        method: "PATCH",
        body: changes,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Task", id },
        { type: "Task", id: "LIST" },
      ],
    }),
    deleteTask: builder.mutation<void, number>({
      query: (taskId) => ({
        url: `/tasks/${taskId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, taskId) => [
        { type: "Task", id: taskId },
        { type: "Task", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useGetTaskQuery,
  useGetTasksQuery,
  useUpdateTaskMutation,
} = tasksApi;
