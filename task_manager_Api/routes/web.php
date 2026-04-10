<?php

use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('tasks.index', [
        'priorityOptions' => TaskPriority::options(),
        'statusOptions' => TaskStatus::options(),
    ]);
})->name('dashboard');
