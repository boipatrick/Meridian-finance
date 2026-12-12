import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useLife } from '../context/LifeContext';
import { LifeTaskAspect, LifeTaskPriority } from '../types/finance';

const ASPECT_LABELS: Record<LifeTaskAspect, string> = {
  general: 'General',
  finance: 'Finance',
  health: 'Health',
  nutrition: 'Nutrition',
  fitness: 'Fitness',
  learning: 'Learning',
  habits: 'Habits',
};

const PRIORITY_LABELS: Record<LifeTaskPriority, string> = {
  high: 'High priority',
  medium: 'Medium',
  low: 'Low',
};

export function TasksPage() {
  const { setActiveAspect } = useFinance();
  const { tasks, addTask, toggleTask, deleteTask } = useLife();

  const [title, setTitle] = useState('');
  const [aspect, setAspect] = useState<LifeTaskAspect>('general');
  const [priority, setPriority] = useState<LifeTaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');

  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'completed'>('all');
  const [aspectFilter, setAspectFilter] = useState<LifeTaskAspect | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const openCount = tasks.filter((t) => !t.completed).length;
  const doneCount = tasks.filter((t) => t.completed).length;
  const highPriorityCount = tasks.filter((t) => !t.completed && t.priority === 'high').length;

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...tasks]
      .filter((t) => {
        if (statusFilter === 'open' && t.completed) return false;
        if (statusFilter === 'completed' && !t.completed) return false;
        if (aspectFilter !== 'all' && t.aspect !== aspectFilter) return false;
        if (
          q &&
          !t.title.toLowerCase().includes(q) &&
          !(t.note || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const rank: Record<LifeTaskPriority, number> = { high: 0, medium: 1, low: 2 };
        return rank[a.priority] - rank[b.priority];
      });
  }, [tasks, statusFilter, aspectFilter, searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title,
      aspect,
      priority,
      dueDate: dueDate || undefined,
      completed: false,
      note: note.trim() || undefined,
    });
    setTitle('');
    setDueDate('');
    setNote('');
  };

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 space-y-6">
      {/* Header & Summary Counts */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6A6C7A] dark:text-[#A0A3B5]">
            Personal To-Do Workspace · Syncs to Overview
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#14151F] dark:text-[#F4F4F8]">
            To-Do & Action Queue
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setActiveAspect('overview')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] hover:border-[#5B3DF5] text-xs sm:text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8] transition-colors cursor-pointer"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Overview</span>
        </button>
      </div>

      {/* 3 Clean Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[20px] bg-[#14151F] dark:bg-[#0D0E16] text-white p-5">
          <p className="text-xs font-semibold text-white/70">Open tasks</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#D6F53C]">
            {openCount}
          </p>
          <p className="mt-1 text-xs text-white/70">
            Waiting for action across your pillars
          </p>
        </div>

        <div className="rounded-[20px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-5">
          <p className="text-xs font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
            High priority
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#5B3DF5] dark:text-[#A996FF]">
            {highPriorityCount}
          </p>
          <p className="mt-1 text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
            Top items surfaced on Overview
          </p>
        </div>

        <div className="rounded-[20px] bg-[#EFEBFD] dark:bg-[#222436] border border-[#E4E0F7] dark:border-[#2C2E42] p-5">
          <p className="text-xs font-semibold text-[#5B3DF5] dark:text-[#A996FF]">
            Completed
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
            {doneCount}
          </p>
          <p className="mt-1 text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
            Checked off and saved
          </p>
        </div>
      </div>

      {/* Quick-Add Task Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
            Add a task
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label htmlFor="task-title" className="sr-only">
              Task title
            </label>
            <input
              id="task-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Pay KPLC bill, Run 5km, Call dentist..."
              className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3.5 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] placeholder:text-[#6A6C7A]/70 focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="task-aspect" className="sr-only">
              Life pillar
            </label>
            <select
              id="task-aspect"
              value={aspect}
              onChange={(e) => setAspect(e.target.value as LifeTaskAspect)}
              className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
            >
              {(Object.keys(ASPECT_LABELS) as LifeTaskAspect[]).map((key) => (
                <option key={key} value={key}>
                  {ASPECT_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="task-priority" className="sr-only">
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as LifeTaskPriority)}
              className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
            >
              <option value="high">High priority</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="md:col-span-3 flex gap-2">
            <label htmlFor="task-due" className="sr-only">
              Due date
            </label>
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="flex-1 min-w-0 rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2.5 text-sm text-[#14151F] dark:text-[#F4F4F8] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[14px] bg-[#D6F53C] hover:bg-[#cceb2e] text-[#14151F] text-sm font-semibold transition-colors cursor-pointer shrink-0"
            >
              <Plus size={16} aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="task-note" className="sr-only">
            Optional note
          </label>
          <input
            id="task-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional detail or reminder note..."
            className="w-full rounded-[14px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3.5 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8] placeholder:text-[#6A6C7A]/70 focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
          />
        </div>
      </form>

      {/* Filter Toolbar + Task List */}
      <div className="rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status segmented filter */}
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F3F1FC] dark:bg-[#222436]">
            {(['all', 'open', 'completed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-[#5B3DF5] text-white'
                    : 'text-[#6A6C7A] dark:text-[#A0A3B5] hover:text-[#14151F] dark:hover:text-[#F4F4F8]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
            <select
              aria-label="Filter by life area"
              value={aspectFilter}
              onChange={(e) =>
                setAspectFilter(e.target.value as LifeTaskAspect | 'all')
              }
              className="rounded-full bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3.5 py-2 text-xs font-semibold text-[#14151F] dark:text-[#F4F4F8]"
            >
              <option value="all">All areas</option>
              {(Object.keys(ASPECT_LABELS) as LifeTaskAspect[]).map((key) => (
                <option key={key} value={key}>
                  {ASPECT_LABELS[key]}
                </option>
              ))}
            </select>

            <div className="relative flex-1 sm:w-52">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6A6C7A]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks..."
                className="w-full rounded-full bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] pl-8 pr-3.5 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
              />
            </div>
          </div>
        </div>

        {/* Tasks List */}
        {filteredTasks.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-semibold text-[#14151F] dark:text-[#F4F4F8]">
              No matching tasks
            </p>
            <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] mt-1">
              Add a task above or clear your filters to see everything.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#ECECF4] dark:divide-[#27293B]">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="py-3.5 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    aria-label={
                      task.completed
                        ? `Mark "${task.title}" incomplete`
                        : `Complete "${task.title}"`
                    }
                    className={`mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      task.completed
                        ? 'bg-[#5B3DF5] border-[#5B3DF5] text-white'
                        : 'border-[#C8C8DA] dark:border-[#3A3D58] hover:border-[#5B3DF5]'
                    }`}
                  >
                    {task.completed && <Check size={13} aria-hidden="true" />}
                  </button>

                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold leading-snug ${
                        task.completed
                          ? 'line-through text-[#6A6C7A] dark:text-[#A0A3B5]'
                          : 'text-[#14151F] dark:text-[#F4F4F8]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="mt-1 text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                      <span>{ASPECT_LABELS[task.aspect]}</span>
                      <span aria-hidden="true"> · </span>
                      <span
                        className={
                          task.priority === 'high' && !task.completed
                            ? 'font-semibold text-[#C2410C] dark:text-[#FCA582]'
                            : ''
                        }
                      >
                        {PRIORITY_LABELS[task.priority]}
                      </span>
                      {task.dueDate && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">Due {task.dueDate}</span>
                        </>
                      )}
                    </p>
                    {task.note && (
                      <p className="mt-1 text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                        {task.note}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => deleteTask(task.id)}
                  aria-label={`Delete task ${task.title}`}
                  className="p-2 rounded-full text-[#6A6C7A] hover:text-[#C2410C] hover:bg-[#F7F7FB] dark:hover:bg-[#1E202E] transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
