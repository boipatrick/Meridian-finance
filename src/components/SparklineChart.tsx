import { useState } from 'react';
import { maskCurrency } from '../utils/calculations';

interface SparklinePoint {
  month: string;
  label: string;
  netWorth: number;
}

interface SparklineChartProps {
  data: SparklinePoint[];
  isMasked?: boolean;
}

export function SparklineChart({ data, isMasked = false }: SparklineChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) return null;

  const width = 320;
  const height = 88;
  const padX = 12;
  const padY = 14;

  const values = data.map((d) => d.netWorth);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;

  const points = data.map((d, i) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (i / (data.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((d.netWorth - minVal) / range) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[i - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
  }, '');

  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <div className="relative w-full">
      <div className="flex items-center justify-between text-xs text-white/80 mb-1">
        <span>Cycle trend</span>
        <span className="font-semibold text-[#D6F53C] tabular-nums">
          {activePoint.label}: {maskCurrency(activePoint.netWorth, isMasked)}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[88px] overflow-visible"
        role="img"
        aria-label="Net worth sparkline"
      >
        <defs>
          <linearGradient id="limeSparkFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D6F53C" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#D6F53C" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d={areaPath} fill="url(#limeSparkFill)" />

        <path
          d={linePath}
          fill="none"
          stroke="#D6F53C"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((pt, idx) => {
          const isActive = idx === (hoveredIdx ?? points.length - 1);
          return (
            <g key={pt.month}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 5 : 3}
                fill="#D6F53C"
                stroke="#5B3DF5"
                strokeWidth={isActive ? 2.5 : 0}
                className="transition-all duration-150"
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={14}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
              />
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-between text-[11px] text-white/75 mt-1 px-1">
        {data.map((d, idx) => (
          <span
            key={d.month}
            className={
              idx === (hoveredIdx ?? data.length - 1)
                ? 'text-[#D6F53C] font-semibold'
                : ''
            }
          >
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}
