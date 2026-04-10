<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta
            name="description"
            content="A lightweight task management workspace for planning, tracking, and updating daily work."
        >

        <title>{{ config('app.name', 'Task Manager') }} | Team Task Board</title>

        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=space-grotesk:400,500,600,700|ibm-plex-mono:400,500" rel="stylesheet" />

        <script>
            window.taskManagerConfig = {{ Illuminate\Support\Js::from([
                'apiUrl' => route('api.v1.tasks.index'),
                'statusOptions' => $statusOptions,
                'priorityOptions' => $priorityOptions,
            ]) }};
        </script>

        @vite(['resources/css/app.css', 'resources/js/app.js'])
    </head>
    <body class="antialiased">
        <div class="pointer-events-none fixed inset-0 overflow-hidden">
            <div class="absolute -left-20 top-10 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl"></div>
            <div class="absolute right-0 top-32 h-80 w-80 rounded-full bg-amber-400/25 blur-3xl"></div>
            <div class="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl"></div>
        </div>

        <main class="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
            <section class="panel-surface shadow-soft rounded-[2rem] px-5 py-6 sm:px-8 sm:py-8">
                <div class="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
                    <div class="max-w-3xl">
                        <p class="font-mono text-xs font-semibold uppercase tracking-[0.36em] text-slate-500">
                            Task command center
                        </p>
                        <h1 class="mt-4 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
                            Daily execution, visible in one place.
                        </h1>
                        <p class="mt-4 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
                            Create work, track status, and keep the whole team aligned with a clean board backed by Laravel APIs.
                        </p>
                    </div>

                    <div class="grid gap-3 sm:grid-cols-3 lg:max-w-xl">
                        <article class="rounded-[1.4rem] border border-slate-900/10 bg-white/70 p-4">
                            <p class="font-mono text-xs uppercase tracking-[0.24em] text-slate-500">Frontend</p>
                            <p class="mt-3 text-sm font-medium leading-6 text-slate-700">Fast board updates, filters, and inline status changes.</p>
                        </article>
                        <article class="rounded-[1.4rem] border border-slate-900/10 bg-white/70 p-4">
                            <p class="font-mono text-xs uppercase tracking-[0.24em] text-slate-500">Backend</p>
                            <p class="mt-3 text-sm font-medium leading-6 text-slate-700">Structured validation, resources, persistence, and seed data.</p>
                        </article>
                        <article class="rounded-[1.4rem] border border-slate-900/10 bg-white/70 p-4">
                            <p class="font-mono text-xs uppercase tracking-[0.24em] text-slate-500">API</p>
                            <p class="mt-3 text-sm font-medium leading-6 text-slate-700">Versioned CRUD endpoints designed for reliable task workflows.</p>
                        </article>
                    </div>
                </div>
            </section>

            <div id="task-manager-app" class="mt-6 min-h-[48rem]">
                <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                    @foreach (['Total tasks', 'Pending', 'In progress', 'Completed', 'Completion rate'] as $card)
                        <div class="panel-surface shadow-soft rounded-[1.6rem] p-5">
                            <div class="h-4 w-24 rounded-full bg-slate-900/8"></div>
                            <div class="mt-4 h-10 w-20 rounded-full bg-slate-900/8"></div>
                            <div class="mt-3 h-4 w-32 rounded-full bg-slate-900/8"></div>
                        </div>
                    @endforeach
                </div>

                <div class="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(22rem,0.95fr)]">
                    <div class="panel-surface shadow-soft rounded-[2rem] p-6">
                        <div class="h-7 w-56 rounded-full bg-slate-900/8"></div>
                        <div class="mt-3 h-4 w-72 rounded-full bg-slate-900/8"></div>
                        <div class="mt-6 grid gap-3 md:grid-cols-4">
                            @for ($index = 0; $index < 4; $index++)
                                <div class="h-12 rounded-2xl bg-slate-900/8"></div>
                            @endfor
                        </div>
                        <div class="mt-6 grid gap-4 xl:grid-cols-3">
                            @for ($column = 0; $column < 3; $column++)
                                <div class="rounded-[1.75rem] border border-slate-900/8 bg-white/55 p-4">
                                    <div class="h-5 w-24 rounded-full bg-slate-900/8"></div>
                                    <div class="mt-4 space-y-3">
                                        @for ($card = 0; $card < 2; $card++)
                                            <div class="rounded-[1.4rem] border border-slate-900/8 bg-white/70 p-4">
                                                <div class="h-4 w-32 rounded-full bg-slate-900/8"></div>
                                                <div class="mt-3 h-5 w-40 rounded-full bg-slate-900/8"></div>
                                                <div class="mt-3 h-4 w-full rounded-full bg-slate-900/8"></div>
                                            </div>
                                        @endfor
                                    </div>
                                </div>
                            @endfor
                        </div>
                    </div>

                    <div class="panel-surface shadow-soft rounded-[2rem] p-6">
                        <div class="h-7 w-44 rounded-full bg-slate-900/8"></div>
                        <div class="mt-3 h-4 w-64 rounded-full bg-slate-900/8"></div>
                        <div class="mt-6 space-y-4">
                            @for ($index = 0; $index < 5; $index++)
                                <div class="h-12 rounded-2xl bg-slate-900/8"></div>
                            @endfor
                        </div>
                    </div>
                </div>
            </div>
        </main>

        <noscript>
            <div class="mx-auto max-w-3xl px-4 pb-8 text-sm text-slate-700 sm:px-6">
                JavaScript is required to use the interactive task board.
            </div>
        </noscript>
    </body>
</html>
