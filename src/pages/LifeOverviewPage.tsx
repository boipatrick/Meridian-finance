import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Check,
  Dumbbell,
  Repeat,
  Salad,
  Wallet,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useLife } from '../context/LifeContext';
import { maskCurrency } from '../utils/calculations';

export function LifeOverviewPage() {
  const { state, totals, setActiveAspect, setActivePage } = useFinance();
  const { profile, tasks, pillars, toggleTask } = useLife();

  const isMasked = state.settings.privacyMasked;

  // Live slices drawn directly from each tab
  const openTasks = tasks.filter((t) => !t.completed);
  const doneTasks = tasks.filter((t) => t.completed);
  const topOpenTasks = openTasks.slice(0, 3);

  const health = pillars.health;
  const healthPct =
    health.metricTarget > 0
      ? Math.min(100, Math.round((health.metricValue / health.metricTarget) * 100))
      : 0;
  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (healthPct / 100) * ringCircumference;

  const nutrition = pillars.nutrition;
  const nutritionPct =
    nutrition.metricTarget > 0
      ? Math.min(100, Math.round((nutrition.metricValue / nutrition.metricTarget) * 100))
      : 0;
  const nutritionDoneCount = nutrition.items.filter((i) => i.done).length;

  const fitness = pillars.fitness;
  const fitnessDoneCount = fitness.items.filter((i) => i.done).length;

  const learning = pillars.learning;
  const learningPct =
    learning.metricTarget > 0
      ? Math.min(100, Math.round((learning.metricValue / learning.metricTarget) * 100))
      : 0;

  const habits = pillars.habits;
  const habitsDoneCount = habits.items.filter((i) => i.done).length;

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 space-y-6">
      {/* 1. Clean Welcome Header Only */}
      <section aria-label="Welcome">
        <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight leading-tight text-balance">
          <span className="text-[#14151F] dark:text-[#F4F4F8]">Welcome back, </span>
          <span className="text-[#6A6C7A] dark:text-[#A0A3B5]">
            {profile.preferredName || 'Patrick'}
          </span>
        </h1>
        <p className="mt-1 text-sm text-[#6A6C7A] dark:text-[#A0A3B5]">
          Live summaries across your life workspaces · {openTasks.length} open tasks
        </p>
      </section>

      {/* 2. Row 1 — Finance (Indigo), Health (White + Ring), Nutrition (Mint) */}
      <section
        aria-label="Core life aspect summaries"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 items-stretch"
      >
        {/* CARD 1: FINANCE — Solid Indigo Hero Card */}
        <div
          onClick={() => {
            setActivePage('dashboard');
            setActiveAspect('finance');
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActivePage('dashboard');
              setActiveAspect('finance');
            }
          }}
          className="lg:col-span-4 rounded-[24px] bg-[#5B3DF5] hover:bg-[#5134E4] text-white p-6 flex flex-col justify-between min-h-[210px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6F53C]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-white/75">Finance · Meridian</p>
              <h3 className="mt-1 text-lg font-bold text-white">Net Worth</h3>
            </div>
            <span className="w-10 h-10 rounded-full bg-white/15 text-[#D6F53C] flex items-center justify-center shrink-0">
              <Wallet size={18} aria-hidden="true" />
            </span>
          </div>

          <div className="mt-6">
            <p className="text-3xl sm:text-[34px] font-bold tracking-tight tabular-nums">
              {maskCurrency(totals.netWorth, isMasked)}
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-white/80 tabular-nums">
              <span>
                {state.accounts.length} accounts · Assets{' '}
                {maskCurrency(totals.totalAssets, isMasked)}
              </span>
              <ArrowUpRight size={15} className="shrink-0" aria-hidden="true" />
            </div>
          </div>
        </div>

        {/* CARD 2: HEALTH — Crisp White Card with Circular SVG Ring */}
        <div className="lg:col-span-4 rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-6 flex flex-col justify-between min-h-[210px]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#6A6C7A] dark:text-[#A0A3B5]">
                Health · Vitality
              </p>
              <h3 className="mt-1 text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
                {health.metricLabel}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveAspect('health')}
              aria-label="Open Health tab"
              className="w-10 h-10 rounded-full bg-[#F7F7FB] dark:bg-[#222436] border border-[#ECECF4] dark:border-[#2C2E42] hover:border-[#5B3DF5] text-[#5B3DF5] dark:text-[#A996FF] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <ArrowUpRight size={17} aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 flex items-center gap-4">
            {/* Radial Progress Ring */}
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                <circle
                  cx="40"
                  cy="40"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="7"
                  className="text-[#EFEBFD] dark:text-[#222436]"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="text-[#5B3DF5] dark:text-[#D6F53C] transition-all duration-300"
                />
              </svg>
              <span className="absolute text-xs font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                {healthPct}%
              </span>
            </div>

            <div className="min-w-0">
              <p className="text-2xl sm:text-[26px] font-bold text-[#14151F] dark:text-[#F4F4F8] tabular-nums">
                {health.metricValue}{' '}
                <span className="text-sm font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                  / {health.metricTarget} {health.metricUnit}
                </span>
              </p>
              <p className="mt-1 text-xs text-[#6A6C7A] dark:text-[#A0A3B5] truncate">
                {health.secondaryText}
              </p>
              <p className="mt-1 text-xs font-semibold text-[#5B3DF5] dark:text-[#A996FF] tabular-nums">
                {health.items.filter((i) => i.done).length} of {health.items.length}{' '}
                wellness checks done
              </p>
            </div>
          </div>
        </div>

        {/* CARD 3: NUTRITION — Fresh Mint Card with Segmented Hydration Meter */}
        <div className="md:col-span-2 lg:col-span-4 rounded-[24px] bg-[#BFF2C4] dark:bg-[#16291D] border border-[#A5E5AC] dark:border-[#24432F] text-[#14151F] dark:text-[#E9F9EC] p-6 flex flex-col justify-between min-h-[210px]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#14151F]/70 dark:text-[#B9E6C4]">
                Nutrition · Daily Fuel
              </p>
              <h3 className="mt-1 text-lg font-bold">{nutrition.metricLabel}</h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveAspect('nutrition')}
              aria-label="Open Nutrition tab"
              className="w-10 h-10 rounded-full bg-white/75 dark:bg-[#1F3A29] hover:bg-white text-[#14151F] dark:text-[#E9F9EC] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Salad size={17} aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-3xl font-bold tabular-nums">
                {nutrition.metricValue}{' '}
                <span className="text-sm font-semibold opacity-75">
                  / {nutrition.metricTarget} {nutrition.metricUnit}
                </span>
              </p>
              <span className="text-xs font-bold tabular-nums">{nutritionPct}%</span>
            </div>

            {/* 5-segment horizontal fill meter */}
            <div className="mt-3 grid grid-cols-5 gap-1.5" aria-hidden="true">
              {[20, 40, 60, 80, 100].map((threshold) => (
                <span
                  key={threshold}
                  className={`h-2.5 rounded-full transition-colors ${
                    nutritionPct >= threshold - 10
                      ? 'bg-[#14151F] dark:bg-[#D6F53C]'
                      : 'bg-[#14151F]/15 dark:bg-white/15'
                  }`}
                />
              ))}
            </div>

            <p className="mt-3 text-xs font-medium text-[#14151F]/80 dark:text-[#B9E6C4] truncate">
              {nutrition.secondaryText} · {nutritionDoneCount}/{nutrition.items.length} checked
            </p>
          </div>
        </div>
      </section>

      {/* 4. Row 2 — To-Do (Deep Ink Interactive Queue) & Fitness (Electric Lime Strip) */}
      <section
        aria-label="Daily tasks and fitness summaries"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        {/* CARD 4: TO-DO — Deep Ink Dark Interactive Focus Card */}
        <div className="lg:col-span-6 rounded-[24px] bg-[#14151F] dark:bg-[#0D0E16] border border-transparent dark:border-[#27293B] text-white p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#D6F53C]">
                To-Do · Action Queue
              </p>
              <h3 className="mt-1 text-lg font-bold text-white">
                {openTasks.length} open · {doneTasks.length} done
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveAspect('tasks')}
              className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-[#D6F53C] text-white hover:text-[#14151F] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              View all tasks
            </button>
          </div>

          {topOpenTasks.length === 0 ? (
            <div className="py-5">
              <p className="text-sm font-semibold text-white">All caught up</p>
              <p className="text-xs text-white/65 mt-1">
                No open tasks right now. Add a new one in the To-Do tab anytime.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {topOpenTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="w-5 h-5 rounded-full border border-white/35 group-hover:border-[#D6F53C] flex items-center justify-center shrink-0 transition-colors">
                      <Check
                        size={11}
                        className="opacity-0 group-hover:opacity-100 text-[#D6F53C]"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="text-sm font-medium text-white truncate">
                      {task.title}
                    </span>
                  </span>
                  <span className="text-[11px] text-white/60 capitalize shrink-0">
                    {task.aspect}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* CARD 5: FITNESS — Electric Lime Highlight Card with Session Capsules */}
        <div className="lg:col-span-6 rounded-[24px] bg-[#D6F53C] text-[#14151F] p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#14151F]/70">
                Fitness · Training
              </p>
              <h3 className="mt-1 text-lg font-bold">{fitness.metricLabel}</h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveAspect('fitness')}
              aria-label="Open Fitness tab"
              className="w-10 h-10 rounded-full bg-[#14151F] text-[#D6F53C] hover:bg-[#27293B] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Dumbbell size={17} aria-hidden="true" />
            </button>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-3xl sm:text-[34px] font-bold tabular-nums">
                {fitness.metricValue}{' '}
                <span className="text-base font-semibold text-[#14151F]/70">
                  of {fitness.metricTarget} {fitness.metricUnit}
                </span>
              </p>
              <span className="text-xs font-bold tabular-nums">
                {fitnessDoneCount}/{fitness.items.length} plan items
              </span>
            </div>

            {/* Session capsule bar */}
            <div className="mt-4 flex items-center gap-2">
              {Array.from({
                length: Math.max(1, Math.min(7, Math.round(fitness.metricTarget || 4))),
              }).map((_, idx) => {
                const filled = idx < Math.round(fitness.metricValue);
                return (
                  <span
                    key={idx}
                    className={`h-3 flex-1 rounded-full transition-colors ${
                      filled ? 'bg-[#14151F]' : 'bg-[#14151F]/15'
                    }`}
                  />
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 text-xs font-medium text-[#14151F]/80">
              <span className="truncate">{fitness.secondaryText}</span>
              <button
                type="button"
                onClick={() => setActiveAspect('fitness')}
                className="font-bold underline underline-offset-2 shrink-0 cursor-pointer"
              >
                Update log
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Row 3 — Learning (White + Tinted Footer Band) & Habits (Soft Lavender Streak Card) */}
      <section
        aria-label="Learning and habits summaries"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        {/* CARD 6: LEARNING — White Card with Soft Lavender Bottom Band (Screenshot-inspired) */}
        <div className="lg:col-span-6 rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] overflow-hidden flex flex-col justify-between">
          <div className="p-6 flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#6A6C7A] dark:text-[#A0A3B5]">
                Learning · Growth
              </p>
              <h3 className="mt-1 text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
                {learning.metricLabel}
              </h3>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                  {learning.metricValue}
                  {learning.metricUnit}
                </span>
                <span className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] truncate">
                  {learning.secondaryText}
                </span>
              </div>

              <div className="mt-3 h-2.5 rounded-full bg-[#EFEBFD] dark:bg-[#222436] overflow-hidden">
                <div
                  style={{ width: `${learningPct}%` }}
                  className="h-full rounded-full bg-[#5B3DF5] transition-all duration-300"
                />
              </div>
            </div>

            <span className="w-10 h-10 rounded-full bg-[#EFEBFD] dark:bg-[#222436] text-[#5B3DF5] dark:text-[#A996FF] flex items-center justify-center shrink-0">
              <BookOpen size={18} aria-hidden="true" />
            </span>
          </div>

          <div className="bg-[#EFEBFD] dark:bg-[#222436] border-t-2 border-[#5B3DF5] px-6 py-3.5 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#14151F]/80 dark:text-[#D5D3EB] tabular-nums">
              {learning.items.filter((i) => i.done).length} of {learning.items.length}{' '}
              milestones complete
            </span>
            <button
              type="button"
              onClick={() => setActiveAspect('learning')}
              className="px-5 py-2 rounded-full bg-white dark:bg-[#171823] hover:bg-[#D6F53C] text-[#14151F] dark:text-[#F4F4F8] hover:text-[#14151F] text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              Open Learning
            </button>
          </div>
        </div>

        {/* CARD 7: HABITS — Soft Lavender Streak & Routine Card */}
        <div className="lg:col-span-6 rounded-[24px] bg-[#EFEBFD] dark:bg-[#222436] border border-[#E4E0F7] dark:border-[#2C2E42] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#5B3DF5] dark:text-[#A996FF]">
                Habits · Daily Anchors
              </p>
              <h3 className="mt-1 text-lg font-bold text-[#14151F] dark:text-[#F4F4F8]">
                {habits.metricLabel}:{' '}
                <span className="tabular-nums">
                  {habits.metricValue} {habits.metricUnit}
                </span>
              </h3>
              <p className="mt-0.5 text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                {habits.secondaryText}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveAspect('habits')}
              aria-label="Open Habits tab"
              className="w-10 h-10 rounded-full bg-white dark:bg-[#171823] hover:bg-[#5B3DF5] text-[#5B3DF5] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Repeat size={17} aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {habits.items.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveAspect('habits')}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[14px] bg-white/85 dark:bg-[#171823]/90 text-left cursor-pointer hover:bg-white dark:hover:bg-[#171823] transition-colors"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    item.done ? 'bg-[#5B3DF5] dark:bg-[#D6F53C]' : 'bg-[#D0CCE8] dark:bg-[#3A3D58]'
                  }`}
                />
                <span
                  className={`text-xs font-semibold truncate ${
                    item.done
                      ? 'text-[#14151F] dark:text-[#F4F4F8]'
                      : 'text-[#6A6C7A] dark:text-[#A0A3B5]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs text-[#5B3DF5] dark:text-[#A996FF] font-semibold">
            <span className="tabular-nums">
              {habitsDoneCount} of {habits.items.length} anchors checked today
            </span>
            <button
              type="button"
              onClick={() => setActiveAspect('habits')}
              className="inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <span>Check in</span>
              <Activity size={13} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
