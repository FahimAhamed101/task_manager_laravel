<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

use App\Enums\TaskPriority;
use App\Enums\TaskStatus;

class StoreTaskRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:2000'],
            'status' => ['required', Rule::enum(TaskStatus::class)],
            'priority' => ['required', Rule::enum(TaskPriority::class)],
            'assigned_to' => ['nullable', 'string', 'max:80'],
            'due_date' => ['nullable', 'date'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $title = trim((string) $this->input('title', ''));
        $description = trim((string) $this->input('description', ''));
        $assignedTo = trim((string) $this->input('assigned_to', ''));
        $dueDate = $this->input('due_date');

        $this->merge([
            'title' => $title,
            'description' => $description === '' ? null : $description,
            'status' => $this->input('status', TaskStatus::Pending->value),
            'priority' => $this->input('priority', TaskPriority::Medium->value),
            'assigned_to' => $assignedTo === '' ? null : $assignedTo,
            'due_date' => blank($dueDate) ? null : $dueDate,
        ]);
    }
}
