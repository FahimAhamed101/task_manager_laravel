<?php

use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\Task;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('lists tasks with summary metadata', function () {
    Task::factory()->count(2)->pending()->create();
    Task::factory()->inProgress()->create();
    Task::factory()->completed()->create();

    $response = $this->getJson(route('api.v1.tasks.index'));

    $response
        ->assertOk()
        ->assertJsonCount(4, 'data')
        ->assertJsonPath('meta.summary.total', 4)
        ->assertJsonPath('meta.summary.pending', 2)
        ->assertJsonPath('meta.summary.in_progress', 1)
        ->assertJsonPath('meta.summary.completed', 1)
        ->assertJsonPath('meta.filtered_count', 4);
});

it('filters tasks by search status priority and sort order', function () {
    Task::factory()->create([
        'title' => 'Draft release notes',
        'status' => TaskStatus::Pending,
        'priority' => TaskPriority::Low,
    ]);

    Task::factory()->create([
        'title' => 'Sync launch checklist',
        'status' => TaskStatus::InProgress,
        'priority' => TaskPriority::High,
        'assigned_to' => 'Delivery Team',
    ]);

    Task::factory()->create([
        'title' => 'Archive completed bugs',
        'status' => TaskStatus::Completed,
        'priority' => TaskPriority::Medium,
    ]);

    $response = $this->getJson(route('api.v1.tasks.index', [
        'search' => 'Delivery',
        'status' => TaskStatus::InProgress->value,
        'priority' => TaskPriority::High->value,
        'sort' => 'priority',
    ]));

    $response
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.title', 'Sync launch checklist')
        ->assertJsonPath('meta.filters.search', 'Delivery')
        ->assertJsonPath('meta.filters.status', TaskStatus::InProgress->value)
        ->assertJsonPath('meta.filters.priority', TaskPriority::High->value)
        ->assertJsonPath('meta.filters.sort', 'priority');
});

it('returns cors headers for the local frontend origin', function () {
    $response = $this
        ->withHeader('Origin', 'http://localhost:3000')
        ->getJson(route('api.v1.tasks.index'));

    $response
        ->assertOk()
        ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000');
});

it('creates a task through the api', function () {
    $response = $this->postJson(route('api.v1.tasks.store'), [
        'title' => 'Launch team retro notes',
        'description' => 'Capture follow-up actions from today\'s retrospective.',
        'status' => TaskStatus::Pending->value,
        'priority' => TaskPriority::High->value,
        'assigned_to' => 'Delivery Team',
        'due_date' => now()->addDay()->toDateString(),
    ]);

    $response
        ->assertCreated()
        ->assertJsonPath('data.title', 'Launch team retro notes')
        ->assertJsonPath('data.priority', TaskPriority::High->value)
        ->assertJsonPath('data.status', TaskStatus::Pending->value);

    $this->assertDatabaseHas('tasks', [
        'title' => 'Launch team retro notes',
        'priority' => TaskPriority::High->value,
        'status' => TaskStatus::Pending->value,
    ]);
});

it('updates task status and manages the completion timestamp', function () {
    $task = Task::factory()->pending()->create();

    $this->patchJson(route('api.v1.tasks.update', $task), [
        'status' => TaskStatus::Completed->value,
        'priority' => TaskPriority::High->value,
    ])->assertOk();

    $task->refresh();

    expect($task->status)->toBe(TaskStatus::Completed)
        ->and($task->priority)->toBe(TaskPriority::High)
        ->and($task->completed_at)->not->toBeNull();

    $this->patchJson(route('api.v1.tasks.update', $task), [
        'status' => TaskStatus::InProgress->value,
    ])->assertOk();

    $task->refresh();

    expect($task->status)->toBe(TaskStatus::InProgress)
        ->and($task->completed_at)->toBeNull();
});

it('deletes tasks through the api', function () {
    $task = Task::factory()->create();

    $this->deleteJson(route('api.v1.tasks.destroy', $task))
        ->assertNoContent();

    $this->assertDatabaseMissing('tasks', [
        'id' => $task->id,
    ]);
});
