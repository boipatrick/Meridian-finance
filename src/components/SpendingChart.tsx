import { useState } from 'react';
import { formatCompactCurrency, maskCurrency } from '../utils/calculations';

export interface SpendingBarItem {
  cycleId: string;
  label: string;
  expenses: number;
  isSelected: boolean;
}

interface SpendingChartProps {
  data: SpendingBarItem[];
  onSelectCycle?: (cycleId: string) => void;
  isMasked?: boolean;
}

export function SpendingChart({
  data,
  onSelectCycle,
  isMasked = false,
}: SpendingChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(...data.map((d) => d.expenses), 100);
  const selectedIdx = data.findIndex((d) => d.isSelected);
  const activeIdx =
    hoveredIdx !== null ? hoveredIdx : selectedIdx >= 0 ? selectedIdx : data.length - 1;

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="relative pt-8 pb-2">
        <div
          className="grid gap-2.5 sm:gap-3 items-end h-[168px]"
          style={{ gridTemplateColumns: `repeat(${Math.max(data.length, 1)}, minmax(0, 1fr))` }}
        >
          {data.map((bar, idx) => {
            const heightPct = bar.expenses > 0 ? Math.max((bar.expenses / maxVal) * 100, 12) : 8;
            const isHighlighted = idx === activeIdx;

            return (
              <div
                key={bar.cycleId}
                className="relative flex flex-col items-center justify-end h-full group"
              >
                {isHighlighted && (
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-[#14151F] dark:bg-[#D6F53C] text-white dark:text-[#14151F] text-[11px] font-semibold tabular-nums whitespace-nowrap shadow-sm z-10 pointer-events-none transition-all duration-150">
                    {maskCurrency(bar.expenses, isMasked, false)}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onSelectCycle?.(bar.cycleId)}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  aria-label={`${bar.label} spending ${maskCurrency(bar.expenses, isMasked)}`}
                  style={{ height: `${heightPct}%` }}
                  className={`w-full max-w-[44px] rounded-t-[12px] rounded-b-[8px] transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B3DF5] ${
                    bar.isSelected || idx === hoveredIdx
                      ? 'bg-[#5B3DF5]'
                      : 'bg-[#ECECF6] dark:bg-[#27293B] hover:bg-[#D6CEF9] dark:hover:bg-[#3A3268]'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* X-axis cycle labels */}
        <div
          className="grid gap-2.5 sm:gap-3 mt-3"
          style={{ gridTemplateColumns: `repeat(${Math.max(data.length, 1)}, minmax(0, 1fr))` }}
        >
          {data.map((bar, idx) => {
            const isHighlighted = idx === activeIdx;
            return (
              <div
                key={bar.cycleId}
                className={`text-center text-xs transition-colors ${
                  isHighlighted
                    ? 'font-bold text-[#14151F] dark:text-[#F4F4F8]'
                    : 'font-medium text-[#6A6C7A] dark:text-[#A0A3B5]'
                }`}
              >
                {bar.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary footer */}
      <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#ECECF4] dark:border-[#27293B] text-xs text-[#6A6C7A] dark:text-[#A0A3B5]">
        <span>Cycle average</span>
        <span className="font-semibold text-[#14151F] dark:text-[#F4F4F8] tabular-nums">
          {formatCompactCurrency(
            data.reduce((sum, d) => sum + d.expenses, 0) / (data.length || 1),
            isMasked
          )}
          /cycle
        </span>
      </div>
    </div>
  );
}
