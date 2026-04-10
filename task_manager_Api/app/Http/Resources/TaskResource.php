<?php

namespace App\Http\Resources;

use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $status = $this->status instanceof TaskStatus
            ? $this->status
            : TaskStatus::from($this->status);

        $priority = $this->priority instanceof TaskPriority
            ? $this->priority
            : TaskPriority::from($this->priority);

        $isOverdue = $this->due_date?->lt(today()) && $status !== TaskStatus::Completed;

        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'status' => $status->value,
            'status_label' => $status->label(),
            'priority' => $priority->value,
            'priority_label' => $priority->label(),
            'assigned_to' => $this->assigned_to,
            'due_date' => $this->due_date?->toDateString(),
            'completed_at' => $this->completed_at?->toIso8601String(),
            'is_completed' => $status === TaskStatus::Completed,
            'is_overdue' => $isOverdue,
            'due_state' => match (true) {
                $status === TaskStatus::Completed => 'completed',
                $isOverdue => 'overdue',
                $this->due_date !== null => 'scheduled',
                default => 'unscheduled',
            },
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
