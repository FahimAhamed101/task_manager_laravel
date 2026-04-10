<?php

namespace Database\Seeders;

use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\Task;
use Illuminate\Database\Seeder;

class TaskSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        if (Task::query()->exists()) {
            return;
        }

        collect([
            [
                'title' => 'Prepare stand-up agenda',
                'description' => 'Review blockers, ownership, and key deliverables for the morning sync.',
                'status' => TaskStatus::Pending,
                'priority' => TaskPriority::High,
                'assigned_to' => 'Operations Lead',
                'due_date' => now()->toDateString(),
            ],
            [
                'title' => 'Update sprint board',
                'description' => 'Move completed cards, highlight at-risk work, and adjust estimates.',
                'status' => TaskStatus::InProgress,
                'priority' => TaskPriority::Medium,
                'assigned_to' => 'Delivery Team',
                'due_date' => now()->addDay()->toDateString(),
            ],
            [
                'title' => 'Client recap email',
                'description' => 'Send a short summary of completed items and next priorities.',
                'status' => TaskStatus::Completed,
                'priority' => TaskPriority::Medium,
                'assigned_to' => 'Account Manager',
                'due_date' => now()->subDay()->toDateString(),
                'completed_at' => now()->subHours(4),
            ],
            [
                'title' => 'QA regression review',
                'description' => 'Verify the latest release candidate and log any blocking defects.',
                'status' => TaskStatus::InProgress,
                'priority' => TaskPriority::High,
                'assigned_to' => 'QA Squad',
                'due_date' => now()->subDay()->toDateString(),
            ],
            [
                'title' => 'Backlog tidy-up',
                'description' => 'Archive stale tasks and rewrite unclear action items for the next cycle.',
                'status' => TaskStatus::Pending,
                'priority' => TaskPriority::Low,
                'assigned_to' => 'Project Office',
                'due_date' => now()->addDays(3)->toDateString(),
            ],
        ])->each(fn (array $task): Task => Task::query()->create($task));

        Task::factory()->count(3)->pending()->create();
        Task::factory()->count(2)->inProgress()->create();
        Task::factory()->count(1)->completed()->create();
    }
}
