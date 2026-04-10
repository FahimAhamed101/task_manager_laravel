<?php

namespace App\Models;

use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Task extends Model
{
    /** @use HasFactory<\Database\Factories\TaskFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'title',
        'description',
        'status',
        'priority',
        'assigned_to',
        'due_date',
        'completed_at',
    ];

    protected static function booted(): void
    {
        static::saving(function (Task $task): void {
            if ($task->status === TaskStatus::Completed) {
                $task->completed_at ??= now();

                return;
            }

            $task->completed_at = null;
        });
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => TaskStatus::class,
            'priority' => TaskPriority::class,
            'due_date' => 'date',
            'completed_at' => 'datetime',
        ];
    }

    public function scopeSearch(Builder $query, ?string $search): void
    {
        if (blank($search)) {
            return;
        }

        $query->where(function (Builder $builder) use ($search): void {
            $builder
                ->where('title', 'like', "%{$search}%")
                ->orWhere('description', 'like', "%{$search}%")
                ->orWhere('assigned_to', 'like', "%{$search}%");
        });
    }

    public function scopeWithStatus(Builder $query, ?TaskStatus $status): void
    {
        if (! $status) {
            return;
        }

        $query->where('status', $status->value);
    }

    public function scopeWithPriority(Builder $query, ?TaskPriority $priority): void
    {
        if (! $priority) {
            return;
        }

        $query->where('priority', $priority->value);
    }

    public function scopeIncomplete(Builder $query): void
    {
        $query->where('status', '!=', TaskStatus::Completed->value);
    }
}
