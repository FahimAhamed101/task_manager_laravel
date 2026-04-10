class TaskManager {
    constructor(root, config) {
        this.root = root;
        this.config = config;
        this.searchTimeout = null;
        this.state = {
            tasks: [],
            summary: {
                total: 0,
                pending: 0,
                in_progress: 0,
                completed: 0,
                overdue: 0,
                completion_rate: 0,
            },
            filteredCount: 0,
            filters: {
                search: '',
                status: '',
                priority: '',
                sort: 'recent',
            },
            form: this.defaultForm(),
            editingTaskId: null,
            loading: true,
            submitting: false,
            validationErrors: {},
            feedback: null,
        };

        this.bindEvents();
    }

    async init() {
        this.render();
        await this.fetchTasks();
    }

    bindEvents() {
        this.root.addEventListener('click', (event) => this.handleClick(event));
        this.root.addEventListener('submit', (event) => this.handleSubmit(event));
        this.root.addEventListener('input', (event) => this.handleInput(event));
        this.root.addEventListener('change', (event) => this.handleChange(event));
    }

    defaultForm(task = null) {
        return {
            title: task?.title ?? '',
            description: task?.description ?? '',
            status: task?.status ?? this.defaultStatus(),
            priority: task?.priority ?? this.defaultPriority(),
            assigned_to: task?.assigned_to ?? '',
            due_date: task?.due_date ?? '',
        };
    }

    defaultStatus() {
        return this.config.statusOptions[0]?.value ?? 'pending';
    }

    defaultPriority() {
        return this.config.priorityOptions.find((option) => option.value === 'medium')?.value
            ?? this.config.priorityOptions[0]?.value
            ?? 'medium';
    }

    handleClick(event) {
        const button = event.target.closest('[data-action]');

        if (!button) {
            return;
        }

        const { action, taskId } = button.dataset;

        if (action === 'edit-task') {
            this.startEditing(Number(taskId));
        }

        if (action === 'delete-task') {
            this.deleteTask(Number(taskId));
        }

        if (action === 'reset-form') {
            this.resetForm();
        }

        if (action === 'dismiss-feedback') {
            this.state.feedback = null;
            this.render();
        }
    }

    handleSubmit(event) {
        const form = event.target.closest('[data-task-form]');

        if (!form) {
            return;
        }

        event.preventDefault();
        this.submitForm(form);
    }

    handleInput(event) {
        const target = event.target;

        if (target.dataset.filter === 'search') {
            this.state.filters.search = target.value;
            window.clearTimeout(this.searchTimeout);
            this.searchTimeout = window.setTimeout(() => {
                this.fetchTasks({ showLoader: false });
            }, 250);

            return;
        }

        if (target.closest('[data-task-form]')) {
            this.syncFormDraft(target.form);
        }
    }

    handleChange(event) {
        const target = event.target;

        if (target.dataset.filter && target.dataset.filter !== 'search') {
            this.state.filters[target.dataset.filter] = target.value;
            this.fetchTasks({ showLoader: false });

            return;
        }

        if (target.dataset.statusToggle) {
            this.quickUpdateStatus(Number(target.dataset.statusToggle), target.value);

            return;
        }

        if (target.closest('[data-task-form]')) {
            this.syncFormDraft(target.form);
        }
    }

    syncFormDraft(form) {
        this.state.form = this.readForm(form);
    }

    readForm(form) {
        const data = new FormData(form);

        return {
            title: String(data.get('title') ?? '').trim(),
            description: String(data.get('description') ?? '').trim(),
            status: String(data.get('status') ?? this.defaultStatus()),
            priority: String(data.get('priority') ?? this.defaultPriority()),
            assigned_to: String(data.get('assigned_to') ?? '').trim(),
            due_date: String(data.get('due_date') ?? '').trim(),
        };
    }

    currentParams() {
        return Object.fromEntries(
            Object.entries(this.state.filters).filter(([, value]) => value),
        );
    }

    async fetchTasks({ showLoader = true } = {}) {
        if (showLoader) {
            this.state.loading = true;
            this.render();
        }

        try {
            const response = await window.axios.get(this.config.apiUrl, {
                params: this.currentParams(),
            });

            const payload = response.data ?? {};
            const filters = payload.meta?.filters ?? {};

            this.state.tasks = payload.data ?? [];
            this.state.summary = payload.meta?.summary ?? this.state.summary;
            this.state.filteredCount = payload.meta?.filtered_count ?? this.state.tasks.length;
            this.state.filters = {
                search: filters.search ?? '',
                status: filters.status ?? '',
                priority: filters.priority ?? '',
                sort: filters.sort ?? 'recent',
            };
        } catch {
            this.state.feedback = {
                type: 'error',
                message: 'Unable to load tasks right now. Please refresh and try again.',
            };
        } finally {
            this.state.loading = false;
            this.render();
        }
    }

    startEditing(taskId) {
        const task = this.state.tasks.find((currentTask) => currentTask.id === taskId);

        if (!task) {
            return;
        }

        this.state.editingTaskId = task.id;
        this.state.validationErrors = {};
        this.state.feedback = null;
        this.state.form = this.defaultForm(task);
        this.render();

        window.requestAnimationFrame(() => {
            this.root.querySelector('[data-task-form]')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
        });
    }

    resetForm() {
        this.state.editingTaskId = null;
        this.state.validationErrors = {};
        this.state.feedback = null;
        this.state.form = this.defaultForm();
        this.render();
    }

    async submitForm(form) {
        this.state.form = this.readForm(form);
        this.state.submitting = true;
        this.state.validationErrors = {};
        this.render();

        const isEditing = this.state.editingTaskId !== null;
        const endpoint = isEditing
            ? `${this.config.apiUrl}/${this.state.editingTaskId}`
            : this.config.apiUrl;

        try {
            const response = isEditing
                ? await window.axios.patch(endpoint, this.state.form)
                : await window.axios.post(endpoint, this.state.form);

            this.state.feedback = {
                type: 'success',
                message: isEditing
                    ? 'Task updated successfully.'
                    : 'Task created successfully.',
            };
            this.state.editingTaskId = null;
            this.state.form = this.defaultForm();

            await this.fetchTasks({ showLoader: false });
        } catch (error) {
            if (error.response?.status === 422) {
                this.state.validationErrors = error.response.data?.errors ?? {};
                this.state.feedback = {
                    type: 'error',
                    message: 'Check the highlighted fields and try again.',
                };
            } else {
                this.state.feedback = {
                    type: 'error',
                    message: 'The task could not be saved.',
                };
            }
        } finally {
            this.state.submitting = false;
            this.render();
        }
    }

    async deleteTask(taskId) {
        const task = this.state.tasks.find((currentTask) => currentTask.id === taskId);

        if (!task) {
            return;
        }

        if (!window.confirm(`Delete "${task.title}"?`)) {
            return;
        }

        try {
            await window.axios.delete(`${this.config.apiUrl}/${taskId}`);

            if (this.state.editingTaskId === taskId) {
                this.state.editingTaskId = null;
                this.state.form = this.defaultForm();
                this.state.validationErrors = {};
            }

            this.state.feedback = {
                type: 'success',
                message: 'Task deleted successfully.',
            };

            await this.fetchTasks({ showLoader: false });
        } catch {
            this.state.feedback = {
                type: 'error',
                message: 'The task could not be deleted.',
            };
            this.render();
        }
    }

    async quickUpdateStatus(taskId, status) {
        try {
            await window.axios.patch(`${this.config.apiUrl}/${taskId}`, { status });

            if (this.state.editingTaskId === taskId) {
                this.state.form = {
                    ...this.state.form,
                    status,
                };
            }

            this.state.feedback = {
                type: 'success',
                message: 'Task status updated.',
            };

            await this.fetchTasks({ showLoader: false });
        } catch {
            this.state.feedback = {
                type: 'error',
                message: 'The task status could not be updated.',
            };
            this.render();
        }
    }

    groupedTasks() {
        return this.config.statusOptions.map((statusOption) => ({
            ...statusOption,
            tasks: this.state.tasks.filter((task) => task.status === statusOption.value),
        }));
    }

    render() {
        const groupedTasks = this.groupedTasks();

        this.root.innerHTML = `
            <div class="space-y-6">
                ${this.renderFeedback()}
                <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                    ${this.renderSummaryCard('Total tasks', this.state.summary.total, 'All active records', 'text-slate-900', 'bg-slate-900/5')}
                    ${this.renderSummaryCard('Pending', this.state.summary.pending, 'Ready to start', 'text-amber-900', 'bg-amber-400/15')}
                    ${this.renderSummaryCard('In progress', this.state.summary.in_progress, 'Currently moving', 'text-teal-900', 'bg-teal-400/15')}
                    ${this.renderSummaryCard('Completed', this.state.summary.completed, 'Closed out cleanly', 'text-emerald-900', 'bg-emerald-400/15')}
                    ${this.renderSummaryCard('Completion rate', `${this.state.summary.completion_rate}%`, `${this.state.summary.overdue} overdue`, 'text-cyan-950', 'bg-cyan-400/15')}
                </section>

                <div class="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(22rem,0.95fr)]">
                    <section class="panel-surface shadow-soft rounded-[2rem] p-5 sm:p-6">
                        <div class="flex flex-col gap-5">
                            <div class="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                                <div>
                                    <p class="font-mono text-xs uppercase tracking-[0.32em] text-slate-500">Live board</p>
                                    <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Task visibility for the whole team.</h2>
                                    <p class="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Filter current work, update status in-place, and keep the delivery picture readable at a glance.</p>
                                </div>
                                <div class="inline-flex items-center gap-2 rounded-full border border-slate-900/10 bg-white/75 px-4 py-2 text-xs font-medium uppercase tracking-[0.24em] text-slate-500">
                                    <span class="inline-block h-2 w-2 rounded-full ${this.state.loading ? 'bg-amber-500' : 'bg-emerald-500'}"></span>
                                    ${this.state.loading ? 'Syncing board' : `${this.state.filteredCount} visible`}
                                </div>
                            </div>

                            <div class="grid gap-3 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
                                ${this.renderSearchField()}
                                ${this.renderSelectField('status', 'Status', this.config.statusOptions, this.state.filters.status, true)}
                                ${this.renderSelectField('priority', 'Priority', this.config.priorityOptions, this.state.filters.priority, true)}
                                ${this.renderSortField()}
                            </div>
                        </div>

                        <div class="mt-6 grid gap-4 xl:grid-cols-3">
                            ${groupedTasks.map((group) => this.renderColumn(group)).join('')}
                        </div>
                    </section>

                    <aside class="panel-surface shadow-soft rounded-[2rem] p-5 sm:p-6">
                        <div class="flex items-center justify-between gap-4">
                            <div>
                                <p class="font-mono text-xs uppercase tracking-[0.32em] text-slate-500">Task editor</p>
                                <h2 class="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                                    ${this.state.editingTaskId ? 'Update task details' : 'Create a new task'}
                                </h2>
                            </div>
                            ${this.state.editingTaskId ? `
                                <span class="rounded-full border border-teal-800/10 bg-teal-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-teal-800">
                                    Editing #${this.state.editingTaskId}
                                </span>
                            ` : ''}
                        </div>

                        <p class="mt-3 text-sm leading-6 text-slate-600">
                            Capture clear ownership, due dates, and status so nothing gets lost between the plan and the execution.
                        </p>

                        <form class="mt-6 space-y-4" data-task-form>
                            ${this.renderTextField('title', 'Task title', 'Review onboarding checklist', this.state.form.title)}
                            ${this.renderTextAreaField('description', 'Description', 'Add context, blockers, or the expected outcome.', this.state.form.description)}

                            <div class="grid gap-4 sm:grid-cols-2">
                                ${this.renderSelectInput('status', 'Status', this.config.statusOptions, this.state.form.status)}
                                ${this.renderSelectInput('priority', 'Priority', this.config.priorityOptions, this.state.form.priority)}
                            </div>

                            <div class="grid gap-4 sm:grid-cols-2">
                                ${this.renderTextField('assigned_to', 'Assigned to', 'Marketing team', this.state.form.assigned_to)}
                                ${this.renderDateField('due_date', 'Due date', this.state.form.due_date)}
                            </div>

                            <div class="flex flex-col gap-3 pt-2 sm:flex-row">
                                <button
                                    type="submit"
                                    class="inline-flex flex-1 items-center justify-center rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                                    ${this.state.submitting ? 'disabled' : ''}
                                >
                                    ${this.state.submitting ? 'Saving...' : this.state.editingTaskId ? 'Save changes' : 'Create task'}
                                </button>
                                <button
                                    type="button"
                                    data-action="reset-form"
                                    class="inline-flex items-center justify-center rounded-2xl border border-slate-900/10 bg-white/80 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-900/20 hover:bg-white"
                                >
                                    ${this.state.editingTaskId ? 'Cancel edit' : 'Clear form'}
                                </button>
                            </div>
                        </form>
                    </aside>
                </div>
            </div>
        `;
    }

    renderSummaryCard(label, value, note, toneClass, backgroundClass) {
        return `
            <article class="panel-surface shadow-soft rounded-[1.6rem] p-5">
                <div class="inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] ${backgroundClass} ${toneClass}">
                    ${this.escapeHtml(label)}
                </div>
                <p class="mt-4 font-mono text-4xl font-semibold tracking-tight text-slate-950">${this.escapeHtml(String(value))}</p>
                <p class="mt-2 text-sm text-slate-600">${this.escapeHtml(note)}</p>
            </article>
        `;
    }

    renderSearchField() {
        return `
            <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Search</span>
                <input
                    type="search"
                    value="${this.escapeHtml(this.state.filters.search)}"
                    data-filter="search"
                    placeholder="Search title, notes, or owner"
                    class="w-full rounded-2xl border border-slate-900/10 bg-white/85 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
                >
            </label>
        `;
    }

    renderSelectField(filterName, label, options, selectedValue, includeAll = false) {
        const optionMarkup = [
            includeAll ? '<option value="">All</option>' : '',
            ...options.map((option) => `
                <option value="${this.escapeHtml(option.value)}" ${selectedValue === option.value ? 'selected' : ''}>
                    ${this.escapeHtml(option.label)}
                </option>
            `),
        ].join('');

        return `
            <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">${this.escapeHtml(label)}</span>
                <select
                    data-filter="${this.escapeHtml(filterName)}"
                    class="w-full rounded-2xl border border-slate-900/10 bg-white/85 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
                >
                    ${optionMarkup}
                </select>
            </label>
        `;
    }

    renderSortField() {
        const options = [
            { value: 'recent', label: 'Most recent' },
            { value: 'due_date', label: 'Due date' },
            { value: 'priority', label: 'Priority' },
            { value: 'title', label: 'Title' },
        ];

        return this.renderSelectField('sort', 'Sort', options, this.state.filters.sort);
    }

    renderColumn(group) {
        const columnTone = {
            pending: 'from-amber-500/18 to-transparent border-amber-500/20',
            in_progress: 'from-teal-500/18 to-transparent border-teal-500/20',
            completed: 'from-emerald-500/18 to-transparent border-emerald-500/20',
        };

        return `
            <section class="rounded-[1.75rem] border bg-gradient-to-b ${columnTone[group.value] ?? 'from-slate-500/10 to-transparent border-slate-900/10'} p-4">
                <div class="flex items-center justify-between gap-4">
                    <div>
                        <p class="text-sm font-semibold text-slate-900">${this.escapeHtml(group.label)}</p>
                        <p class="mt-1 text-xs uppercase tracking-[0.24em] text-slate-500">${group.tasks.length} task${group.tasks.length === 1 ? '' : 's'}</p>
                    </div>
                </div>

                <div class="mt-4 space-y-3">
                    ${group.tasks.length
                        ? group.tasks.map((task) => this.renderTaskCard(task)).join('')
                        : `
                            <div class="rounded-[1.4rem] border border-dashed border-slate-900/10 bg-white/50 px-4 py-6 text-center text-sm text-slate-500">
                                No tasks in this lane.
                            </div>
                        `}
                </div>
            </section>
        `;
    }

    renderTaskCard(task) {
        const priorityTone = {
            low: 'bg-slate-900/5 text-slate-700',
            medium: 'bg-amber-400/20 text-amber-900',
            high: 'bg-rose-400/20 text-rose-900',
        };

        const dueTone = {
            overdue: 'bg-rose-400/20 text-rose-900',
            scheduled: 'bg-cyan-400/20 text-cyan-950',
            completed: 'bg-emerald-400/20 text-emerald-900',
            unscheduled: 'bg-slate-900/5 text-slate-600',
        };

        return `
            <article class="rounded-[1.4rem] border border-slate-900/10 bg-white/88 p-4 shadow-[0_18px_45px_-34px_rgba(15,23,42,0.45)]">
                <div class="flex flex-wrap items-center gap-2">
                    <span class="rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] ${priorityTone[task.priority] ?? priorityTone.low}">
                        ${this.escapeHtml(task.priority_label)}
                    </span>
                    <span class="rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] ${dueTone[task.due_state] ?? dueTone.unscheduled}">
                        ${this.escapeHtml(this.dueLabel(task))}
                    </span>
                </div>

                <h3 class="mt-3 text-lg font-semibold tracking-tight text-slate-950">${this.escapeHtml(task.title)}</h3>

                ${task.description ? `
                    <p class="mt-2 text-sm leading-6 text-slate-600">${this.escapeHtml(task.description)}</p>
                ` : ''}

                <div class="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs uppercase tracking-[0.22em] text-slate-500">
                    <span>${this.escapeHtml(task.assigned_to ? `Owner ${task.assigned_to}` : 'Unassigned')}</span>
                    <span>${this.escapeHtml(`Updated ${this.formatDate(task.updated_at)}`)}</span>
                </div>

                <div class="mt-4 grid gap-3">
                    <label class="block">
                        <span class="mb-2 block text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">Quick status</span>
                        <select
                            data-status-toggle="${task.id}"
                            class="w-full rounded-2xl border border-slate-900/10 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
                        >
                            ${this.config.statusOptions.map((statusOption) => `
                                <option value="${this.escapeHtml(statusOption.value)}" ${task.status === statusOption.value ? 'selected' : ''}>
                                    ${this.escapeHtml(statusOption.label)}
                                </option>
                            `).join('')}
                        </select>
                    </label>

                    <div class="flex gap-2">
                        <button
                            type="button"
                            data-action="edit-task"
                            data-task-id="${task.id}"
                            class="inline-flex flex-1 items-center justify-center rounded-2xl border border-slate-900/10 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-900/20 hover:bg-slate-50"
                        >
                            Edit
                        </button>
                        <button
                            type="button"
                            data-action="delete-task"
                            data-task-id="${task.id}"
                            class="inline-flex items-center justify-center rounded-2xl border border-rose-900/10 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
                        >
                            Delete
                        </button>
                    </div>
                </div>
            </article>
        `;
    }

    renderTextField(name, label, placeholder, value) {
        return `
            <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">${this.escapeHtml(label)}</span>
                <input
                    type="text"
                    name="${this.escapeHtml(name)}"
                    value="${this.escapeHtml(value)}"
                    placeholder="${this.escapeHtml(placeholder)}"
                    class="w-full rounded-2xl border border-slate-900/10 bg-white/90 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
                >
                ${this.renderFieldError(name)}
            </label>
        `;
    }

    renderTextAreaField(name, label, placeholder, value) {
        return `
            <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">${this.escapeHtml(label)}</span>
                <textarea name="${this.escapeHtml(name)}" rows="4" placeholder="${this.escapeHtml(placeholder)}" class="w-full rounded-2xl border border-slate-900/10 bg-white/90 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15">${this.escapeHtml(value)}</textarea>
                ${this.renderFieldError(name)}
            </label>
        `;
    }

    renderSelectInput(name, label, options, selectedValue) {
        return `
            <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">${this.escapeHtml(label)}</span>
                <select
                    name="${this.escapeHtml(name)}"
                    class="w-full rounded-2xl border border-slate-900/10 bg-white/90 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
                >
                    ${options.map((option) => `
                        <option value="${this.escapeHtml(option.value)}" ${selectedValue === option.value ? 'selected' : ''}>
                            ${this.escapeHtml(option.label)}
                        </option>
                    `).join('')}
                </select>
                ${this.renderFieldError(name)}
            </label>
        `;
    }

    renderDateField(name, label, value) {
        return `
            <label class="block">
                <span class="mb-2 block text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">${this.escapeHtml(label)}</span>
                <input
                    type="date"
                    name="${this.escapeHtml(name)}"
                    value="${this.escapeHtml(value)}"
                    class="w-full rounded-2xl border border-slate-900/10 bg-white/90 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
                >
                ${this.renderFieldError(name)}
            </label>
        `;
    }

    renderFieldError(name) {
        const errors = this.state.validationErrors[name];

        if (!errors?.length) {
            return '';
        }

        return `
            <p class="mt-2 text-sm text-rose-700">${this.escapeHtml(errors[0])}</p>
        `;
    }

    renderFeedback() {
        if (!this.state.feedback) {
            return '';
        }

        const tone = this.state.feedback.type === 'success'
            ? 'border-emerald-800/10 bg-emerald-500/10 text-emerald-900'
            : 'border-rose-800/10 bg-rose-500/10 text-rose-900';

        return `
            <div class="rounded-[1.5rem] border px-5 py-4 ${tone}">
                <div class="flex items-start justify-between gap-4">
                    <p class="text-sm font-medium leading-6">${this.escapeHtml(this.state.feedback.message)}</p>
                    <button
                        type="button"
                        data-action="dismiss-feedback"
                        class="text-xs font-semibold uppercase tracking-[0.24em] opacity-70 transition hover:opacity-100"
                    >
                        Dismiss
                    </button>
                </div>
            </div>
        `;
    }

    dueLabel(task) {
        if (task.due_state === 'completed') {
            return 'Completed';
        }

        if (task.due_state === 'overdue') {
            return `Overdue ${this.formatDate(task.due_date)}`;
        }

        if (task.due_state === 'scheduled') {
            return `Due ${this.formatDate(task.due_date)}`;
        }

        return 'No due date';
    }

    formatDate(value) {
        if (!value) {
            return 'Unscheduled';
        }

        const normalizedValue = typeof value === 'string' && value.length === 10
            ? `${value}T00:00:00`
            : value;

        return new Intl.DateTimeFormat(undefined, {
            month: 'short',
            day: 'numeric',
        }).format(new Date(normalizedValue));
    }

    escapeHtml(value) {
        return String(value)
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#39;');
    }
}

const root = document.getElementById('task-manager-app');

if (root && window.taskManagerConfig) {
    const taskManager = new TaskManager(root, window.taskManagerConfig);
    taskManager.init();
}
