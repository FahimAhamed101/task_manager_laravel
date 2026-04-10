<?php

namespace App\Http\Controllers;

use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Http\Requests\ListTasksRequest;
use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\UpdateTaskRequest;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class TaskController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(ListTasksRequest $request): AnonymousResourceCollection
    {
        $filters = $request->validated();

        $taskQuery = Task::query()
            ->search($filters['search'] ?? null)
            ->withStatus(isset($filters['status']) ? TaskStatus::from($filters['status']) : null)
            ->withPriority(isset($filters['priority']) ? TaskPriority::from($filters['priority']) : null);

        $this->applySort($taskQuery, $filters['sort'] ?? 'recent');

        $tasks = $taskQuery->get();

        return TaskResource::collection($tasks)->additional([
            'meta' => [
                'filters' => [
                    'search' => $filters['search'] ?? null,
                    'status' => $filters['status'] ?? null,
                    'priority' => $filters['priority'] ?? null,
                    'sort' => $filters['sort'] ?? 'recent',
                ],
                'summary' => $this->summary(),
                'filtered_count' => $tasks->count(),
            ],
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreTaskRequest $request): JsonResponse
    {
        $task = Task::create($request->validated());

        return (new TaskResource($task))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Task $task): TaskResource
    {
        return new TaskResource($task);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateTaskRequest $request, Task $task): TaskResource
    {
        $task->update($request->validated());

        return new TaskResource($task->fresh());
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Task $task): Response
    {
        $task->delete();

        return response()->noContent();
    }

    private function applySort(Builder $query, string $sort): void
    {
        match ($sort) {
            'due_date' => $query
                ->orderByRaw('due_date IS NULL')
                ->orderBy('due_date')
                ->latest('updated_at'),
            'priority' => $query
                ->orderByRaw("CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END")
                ->orderByRaw('due_date IS NULL')
                ->orderBy('due_date')
                ->latest('updated_at'),
            'title' => $query->orderBy('title'),
            default => $query->latest('updated_at'),
        };
    }

    /**
     * @return array{total: int, pending: int, in_progress: int, completed: int, overdue: int, completion_rate: int}
     */
    private function summary(): array
    {
        $allTasks = Task::query();
        $total = (clone $allTasks)->count();
        $completed = (clone $allTasks)->where('status', TaskStatus::Completed->value)->count();

        return [
            'total' => $total,
            'pending' => (clone $allTasks)->where('status', TaskStatus::Pending->value)->count(),
            'in_progress' => (clone $allTasks)->where('status', TaskStatus::InProgress->value)->count(),
            'completed' => $completed,
            'overdue' => (clone $allTasks)
                ->incomplete()
                ->whereDate('due_date', '<', today())
                ->count(),
            'completion_rate' => $total === 0 ? 0 : (int) round(($completed / $total) * 100),
        ];
    }
}
