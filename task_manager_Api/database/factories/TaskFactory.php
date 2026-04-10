<?php

namespace Database\Factories;

use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\Task;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Task>
 */
class TaskFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $status = fake()->randomElement([
            TaskStatus::Pending,
            TaskStatus::InProgress,
            TaskStatus::Completed,
        ]);

        return [
            'title' => fake()->sentence(rand(3, 6)),
            'description' => fake()->optional(0.8)->paragraph(),
            'status' => $status,
            'priority' => fake()->randomElement(TaskPriority::cases()),
            'assigned_to' => fake()->optional(0.65)->name(),
            'due_date' => fake()->optional(0.75)->dateTimeBetween('-2 days', '+12 days'),
            'completed_at' => $status === TaskStatus::Completed
                ? fake()->dateTimeBetween('-4 days', 'now')
                : null,
        ];
    }

    public function pending(): static
    {
        return $this->state(fn (): array => [
            'status' => TaskStatus::Pending,
            'completed_at' => null,
        ]);
    }

    public function inProgress(): static
    {
        return $this->state(fn (): array => [
            'status' => TaskStatus::InProgress,
            'completed_at' => null,
        ]);
    }

    public function completed(): static
    {
        return $this->state(fn (): array => [
            'status' => TaskStatus::Completed,
            'completed_at' => now(),
        ]);
    }

    public function overdue(): static
    {
        return $this->state(fn (): array => [
            'status' => TaskStatus::InProgress,
            'completed_at' => null,
            'due_date' => now()->subDay(),
        ]);
    }
}
