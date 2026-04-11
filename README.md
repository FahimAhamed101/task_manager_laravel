# Task Manager Project

This repository contains a task management system with:

- `task_manager_Api`: Laravel API and server-side task workspace
- `taskmanagerapp`: Next.js frontend using RTK Query

## Technologies Used

- PHP 8.2
- Laravel 12
- Laravel Sanctum
- Pest / PHPUnit
- SQLite by default for local backend setup
- Next.js 16
- React 19
- Redux Toolkit with RTK Query
- TypeScript
- Tailwind CSS 4

## Project Structure

```text
Qtech/
├── task_manager_Api/
└── taskmanagerapp/
```

## Setup Instructions

### 1. Backend setup

From `task_manager_Api`:

```bash
composer install
copy .env.example .env
php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan serve
```

Notes:

- The default local backend URL is `http://127.0.0.1:8000`
- The API routes used by the frontend are under `http://127.0.0.1:8000/api/v1`
- If you use a different frontend origin, update `FRONTEND_URLS` in the backend `.env`

Example:

```env
FRONTEND_URLS=http://localhost:3000,http://127.0.0.1:3000
```

### 2. Frontend setup

From `taskmanagerapp`:

```bash
npm install
npm run dev
```

The frontend runs by default at:

```text
http://localhost:3000
```

If your backend is not running at `http://127.0.0.1:8000/api/v1`, set:

```env
NEXT_PUBLIC_TASK_API_URL=http://127.0.0.1:8000/api/v1
```

### 3. Production checks

Frontend:

```bash
npm run lint
npm run build
```

Backend:

```bash
vendor/bin/pint --dirty --format agent
php artisan test --compact
```

## API Summary

The main task endpoints are:

- `GET /api/v1/tasks`
- `POST /api/v1/tasks`
- `GET /api/v1/tasks/{id}`
- `PATCH /api/v1/tasks/{id}`
- `DELETE /api/v1/tasks/{id}`

Supported list filters:

- `search`
- `status`
- `priority`
- `sort`

Supported status values:

- `pending`
- `in_progress`
- `completed`

Supported priority values:

- `low`
- `medium`
- `high`

## Assumptions And Decisions

- The frontend and backend run as separate local apps during development.
- RTK Query is used as the frontend data layer to keep task CRUD operations and cache invalidation predictable.
- The frontend defaults to a client-rendered task board instead of server-side data fetching because the UI is highly interactive.
- CORS is configured for local frontend origins so the Next.js app can call the Laravel API directly.
- Task status, priority, filtering, and sorting are validated on the backend to keep the API contract reliable.
- The current implementation assumes open access to the task API for local development; authentication is not enforced for the task endpoints.

## Notes On Testing Approach

Testing has been implemented mainly on the backend:

- Pest feature tests cover task listing, creation, updates, deletion, filtering, and CORS behavior.
- The backend tests focus on API contract correctness and basic task lifecycle reliability.
- On the frontend, the implemented verification approach is static quality checking with `npm run lint` and `npm run build`.

Current limitation:

- There are no dedicated frontend unit or component tests yet.

## Useful Commands

Backend:

```bash
php artisan migrate:fresh --seed
php artisan test --compact
php artisan serve
```

Frontend:

```bash
npm run dev
npm run lint
npm run build
```
