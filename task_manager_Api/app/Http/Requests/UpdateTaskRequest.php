<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

use App\Enums\TaskPriority;
use App\Enums\TaskStatus;

class UpdateTaskRequest extends FormRequest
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
            'title' => ['sometimes', 'required', 'string', 'max:160'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'status' => ['sometimes', 'required', Rule::enum(TaskStatus::class)],
            'priority' => ['sometimes', 'required', Rule::enum(TaskPriority::class)],
            'assigned_to' => ['sometimes', 'nullable', 'string', 'max:80'],
            'due_date' => ['sometimes', 'nullable', 'date'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $payload = [];

        if (array_key_exists('title', $this->all())) {
            $payload['title'] = trim((string) $this->input('title', ''));
        }

        if (array_key_exists('description', $this->all())) {
            $description = trim((string) $this->input('description', ''));
            $payload['description'] = $description === '' ? null : $description;
        }

        if (array_key_exists('assigned_to', $this->all())) {
            $assignedTo = trim((string) $this->input('assigned_to', ''));
            $payload['assigned_to'] = $assignedTo === '' ? null : $assignedTo;
        }

        if (array_key_exists('due_date', $this->all())) {
            $dueDate = $this->input('due_date');
            $payload['due_date'] = blank($dueDate) ? null : $dueDate;
        }

        if (array_key_exists('status', $this->all())) {
            $payload['status'] = $this->input('status');
        }

        if (array_key_exists('priority', $this->all())) {
            $payload['priority'] = $this->input('priority');
        }

        $this->merge($payload);
    }
}
