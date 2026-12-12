import { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Dumbbell,
  Minus,
  Plus,
  Repeat,
  Salad,
  Trash2,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useLife } from '../context/LifeContext';
import { LifePillarAspect } from '../types/finance';

const PILLAR_META: Record<
  LifePillarAspect,
  {
    title: string;
    subtitle: string;
    step: number;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }
> = {
  health: {
    title: 'Health',
    subtitle: 'Sleep quality, vitals, checkups, and wellness notes.',
    step: 0.5,
    icon: Activity,
  },
  nutrition: {
    title: 'Nutrition',
    subtitle: 'Daily hydration, balanced meals, and mindful fuel habits.',
    step: 0.25,
    icon: Salad,
  },
  fitness: {
    title: 'Fitness',
    subtitle: 'Weekly training sessions, cardio, and mobility goals.',
    step: 1,
    icon: Dumbbell,
  },
  learning: {
    title: 'Learning',
    subtitle: 'Books, technical skill progress, and distilled study notes.',
    step: 5,
    icon: BookOpen,
  },
  habits: {
    title: 'Habits',
    subtitle: 'Daily anchors, active streaks, and consistency tracking.',
    step: 1,
    icon: Repeat,
  },
};

export function LifePillarPage({ aspect }: { aspect: LifePillarAspect }) {
  const { setActiveAspect } = useFinance();
  const {
    pillars,
    tasks,
    toggleTask,
    updatePillar,
    togglePillarItem,
    addPillarItem,
    deletePillarItem,
  } = useLife();

  const pillar = pillars[aspect];
  const meta = PILLAR_META[aspect];
  const Icon = meta.icon;

  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemDetail, setNewItemDetail] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const aspectTasks = tasks.filter((t) => t.aspect === aspect);
  const pct =
    pillar.metricTarget > 0
      ? Math.min(100, Math.round((pillar.metricValue / pillar.metricTarget) * 100))
      : 0;

  const adjustMetric = (delta: number) => {
    updatePillar(aspect, (curr) => ({
      ...curr,
      metricValue: Math.max(
        0,
        Math.round((curr.metricValue + delta) * 100) / 100
      ),
    }));
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemLabel.trim()) return;
    addPillarItem(aspect, newItemLabel, newItemDetail);
    setNewItemLabel('');
    setNewItemDetail('');
  };

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 space-y-6">
      {/* Header Banner */}
      <div className="rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-3.5">
          <span className="w-12 h-12 rounded-2xl bg-[#EFEBFD] dark:bg-[#222436] text-[#5B3DF5] dark:text-[#A996FF] flex items-center justify-center shrink-0">
            <Icon size={22} aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-[#6A6C7A] dark:text-[#A0A3B5]">
              Live Summary Source · Syncs automatically to Overview
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#14151F] dark:text-[#F4F4F8]">
              {meta.title}
            </h1>
            <p className="mt-1 text-sm text-[#6A6C7A] dark:text-[#A0A3B5]">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveAspect('overview')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F7F7FB] dark:bg-[#222436] hover:bg-[#EFEBFD] text-[#14151F] dark:text-[#F4F4F8] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveAspect('tasks')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#D6F53C] hover:bg-[#cceb2e] text-[#14151F] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            <span>Open To-Do</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Top Row: Live Summary Metric Controls + Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Primary Metric & Subtitle Control (powers Overview card) */}
        <div className="lg:col-span-5 rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-6 flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-semibold text-[#5B3DF5] dark:text-[#A996FF]">
              Primary Overview Metric
            </p>
            <input
              type="text"
              aria-label="Metric title"
              value={pillar.metricLabel}
              onChange={(e) =>
                updatePillar(aspect, (curr) => ({
                  ...curr,
                  metricLabel: e.target.value,
                }))
              }
              className="mt-1 w-full bg-transparent text-lg font-bold text-[#14151F] dark:text-[#F4F4F8] focus:outline-none border-b border-transparent focus:border-[#5B3DF5]"
            />

            <div className="mt-5 flex items-center justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold tabular-nums text-[#14151F] dark:text-[#F4F4F8]">
                  {pillar.metricValue}
                </span>
                <span className="text-sm font-semibold text-[#6A6C7A] dark:text-[#A0A3B5]">
                  / {pillar.metricTarget} {pillar.metricUnit}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustMetric(-meta.step)}
                  aria-label={`Decrease ${pillar.metricLabel}`}
                  className="w-10 h-10 rounded-full bg-[#F7F7FB] dark:bg-[#222436] border border-[#ECECF4] dark:border-[#2C2E42] hover:border-[#5B3DF5] text-[#14151F] dark:text-[#F4F4F8] flex items-center justify-center cursor-pointer"
                >
                  <Minus size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustMetric(meta.step)}
                  aria-label={`Increase ${pillar.metricLabel}`}
                  className="w-10 h-10 rounded-full bg-[#5B3DF5] hover:bg-[#4B2EE0] text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4 h-2.5 rounded-full bg-[#EFEBFD] dark:bg-[#222436] overflow-hidden">
              <div
                style={{ width: `${pct}%` }}
                className="h-full rounded-full bg-[#5B3DF5] transition-all duration-200"
              />
            </div>
            <p className="mt-2 text-xs text-[#6A6C7A] dark:text-[#A0A3B5] tabular-nums">
              {pct}% of target reached
            </p>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#ECECF4] dark:border-[#27293B]">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                  Target ({pillar.metricUnit})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={pillar.metricTarget}
                  onChange={(e) =>
                    updatePillar(aspect, (curr) => ({
                      ...curr,
                      metricTarget: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full rounded-[12px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2 text-sm tabular-nums text-[#14151F] dark:text-[#F4F4F8]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                  Unit
                </label>
                <input
                  type="text"
                  value={pillar.metricUnit}
                  onChange={(e) =>
                    updatePillar(aspect, (curr) => ({
                      ...curr,
                      metricUnit: e.target.value,
                    }))
                  }
                  className="w-full rounded-[12px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2 text-sm text-[#14151F] dark:text-[#F4F4F8]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#6A6C7A] dark:text-[#A0A3B5] mb-1">
                Summary note (shown on Overview card)
              </label>
              <input
                type="text"
                value={pillar.secondaryText}
                onChange={(e) =>
                  updatePillar(aspect, (curr) => ({
                    ...curr,
                    secondaryText: e.target.value,
                  }))
                }
                className="w-full rounded-[12px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
              />
            </div>
          </div>
        </div>

        {/* Right: Daily / Routine Checklist */}
        <div className="lg:col-span-7 rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
                {meta.title} tracker items
              </h2>
              <span className="text-xs font-semibold text-[#5B3DF5] dark:text-[#A996FF] tabular-nums">
                {pillar.items.filter((i) => i.done).length} of {pillar.items.length} done
              </span>
            </div>

            <div className="divide-y divide-[#ECECF4] dark:divide-[#27293B]">
              {pillar.items.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => togglePillarItem(aspect, item.id)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <span
                      className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                        item.done
                          ? 'bg-[#5B3DF5] border-[#5B3DF5] text-white'
                          : 'border-[#C8C8DA] dark:border-[#3A3D58]'
                      }`}
                    >
                      {item.done && <Check size={13} aria-hidden="true" />}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-sm font-semibold truncate ${
                          item.done
                            ? 'line-through text-[#6A6C7A] dark:text-[#A0A3B5]'
                            : 'text-[#14151F] dark:text-[#F4F4F8]'
                        }`}
                      >
                        {item.label}
                      </span>
                      <span className="block text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                        {item.detail}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => deletePillarItem(aspect, item.id)}
                    aria-label={`Remove ${item.label}`}
                    className="p-1.5 rounded-full text-[#6A6C7A] hover:text-[#C2410C] cursor-pointer shrink-0"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleAddChecklistItem}
            className="pt-3 border-t border-[#ECECF4] dark:border-[#27293B] flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
              placeholder={`Add ${meta.title.toLowerCase()} item...`}
              className="flex-1 min-w-[160px] rounded-[12px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
            />
            <input
              type="text"
              value={newItemDetail}
              onChange={(e) => setNewItemDetail(e.target.value)}
              placeholder="Target / detail"
              className="w-36 rounded-[12px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] px-3 py-2 text-xs text-[#14151F] dark:text-[#F4F4F8]"
            />
            <button
              type="submit"
              disabled={pillar.items.length >= 12}
              className="px-4 py-2 rounded-[12px] bg-[#D6F53C] hover:bg-[#cceb2e] disabled:opacity-50 text-[#14151F] text-xs font-semibold cursor-pointer"
            >
              Add item
            </button>
          </form>
        </div>
      </div>

      {/* Bottom Row: Linked To-Do Tasks + Personal Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
              {meta.title} tasks
            </h2>
            <button
              type="button"
              onClick={() => setActiveAspect('tasks')}
              className="text-xs font-semibold text-[#5B3DF5] dark:text-[#A996FF] hover:underline cursor-pointer"
            >
              Manage in To-Do
            </button>
          </div>

          {aspectTasks.length === 0 ? (
            <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5] py-4">
              No tasks tagged to {meta.title} yet. Add one in the To-Do tab to see it here.
            </p>
          ) : (
            <div className="divide-y divide-[#ECECF4] dark:divide-[#27293B]">
              {aspectTasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleTask(t.id)}
                  className="w-full py-2.5 flex items-center gap-3 text-left cursor-pointer"
                >
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      t.completed
                        ? 'bg-[#5B3DF5] border-[#5B3DF5] text-white'
                        : 'border-[#C8C8DA] dark:border-[#3A3D58]'
                    }`}
                  >
                    {t.completed && <Check size={12} aria-hidden="true" />}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      t.completed
                        ? 'line-through text-[#6A6C7A]'
                        : 'text-[#14151F] dark:text-[#F4F4F8]'
                    }`}
                  >
                    {t.title}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-[24px] bg-white dark:bg-[#171823] border border-[#ECECF4] dark:border-[#27293B] p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold text-[#14151F] dark:text-[#F4F4F8]">
                Notes & future ideas for {meta.title}
              </h2>
              <p className="text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
                Auto-saves as you type so we can build out deeper tools later.
              </p>
            </div>
            {savedNotice && (
              <span className="text-xs font-semibold text-[#5B3DF5] dark:text-[#D6F53C]">
                Saved
              </span>
            )}
          </div>

          <textarea
            rows={4}
            value={pillar.notes}
            onChange={(e) => {
              const val = e.target.value;
              updatePillar(aspect, (curr) => ({ ...curr, notes: val }));
              setSavedNotice(true);
              setTimeout(() => setSavedNotice(false), 1200);
            }}
            placeholder={`Write any ${meta.title.toLowerCase()} goals, metrics, or feature ideas here...`}
            className="w-full rounded-[16px] bg-[#F7F7FB] dark:bg-[#1E202E] border border-[#ECECF4] dark:border-[#27293B] p-3.5 text-sm text-[#14151F] dark:text-[#F4F4F8] placeholder:text-[#6A6C7A]/70 focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]"
          />
        </div>
      </div>
    </div>
  );
}
