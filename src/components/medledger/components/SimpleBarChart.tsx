import { useEffect, useRef, useState } from 'react';

export interface BarSeriesConfig {
  key: string;
  label: string;
  color: string;
  radiusTop?: number;
}

interface SimpleBarChartProps<T extends Record<string, string | number>> {
  data: T[];
  xKey: keyof T & string;
  series: BarSeriesConfig[];
  mode?: 'grouped' | 'stacked';
  gridColor?: string;
  axisColor?: string;
  tickColor?: string;
  tickFontFamily?: string;
  tooltipBorderColor?: string;
  tooltipFontFamily?: string;
  yAxisWidth?: number;
  maxBarSize?: number;
  barGap?: number;
  formatYTick?: (value: number) => string;
  formatTooltipValue?: (value: number, series: BarSeriesConfig) => string;
}

function niceMax(value: number): number {
  if (value <= 0) return 1000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
  const normalized = value / magnitude;
  if (normalized <= 1) return 1 * magnitude;
  if (normalized <= 2) return 2 * magnitude;
  if (normalized <= 2.5) return 2.5 * magnitude;
  if (normalized <= 5) return 5 * magnitude;
  return 10 * magnitude;
}

function roundedBarPath(x: number, y: number, w: number, h: number, r: number): string {
  if (h <= 0 || w <= 0) return '';
  const radius = Math.min(r, w / 2, h);
  if (radius <= 0) {
    return `M${x},${y}h${w}v${h}h${-w}Z`;
  }
  return [
    `M${x},${y + radius}`,
    `Q${x},${y} ${x + radius},${y}`,
    `H${x + w - radius}`,
    `Q${x + w},${y} ${x + w},${y + radius}`,
    `V${y + h}`,
    `H${x}`,
    'Z',
  ].join(' ');
}

export function SimpleBarChart<T extends Record<string, string | number>>({
  data,
  xKey,
  series,
  mode = 'grouped',
  gridColor = '#E2E8F0',
  axisColor = 'transparent',
  tickColor = '#5A6270',
  tickFontFamily,
  tooltipBorderColor = '#E2E8F0',
  tooltipFontFamily,
  yAxisWidth = 56,
  maxBarSize = 42,
  barGap = 4,
  formatYTick = (v) => (v >= 1000 ? `₱${Math.round(v / 1000)}k` : `₱${v}`),
  formatTooltipValue = (v) => String(v),
}: SimpleBarChartProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 520, height: 240 });
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const margin = { top: 10, right: 10, bottom: 26, left: yAxisWidth };
  const innerW = Math.max(40, size.width - margin.left - margin.right);
  const innerH = Math.max(40, size.height - margin.top - margin.bottom);

  const rawMax = data.reduce((acc, row) => {
    if (mode === 'stacked') {
      const total = series.reduce((sum, s) => sum + Math.max(0, Number(row[s.key]) || 0), 0);
      return Math.max(acc, total);
    }
    const rowMax = series.reduce((m, s) => Math.max(m, Math.max(0, Number(row[s.key]) || 0)), 0);
    return Math.max(acc, rowMax);
  }, 0);

  const yMax = niceMax(rawMax);
  const tickCount = 4;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => (yMax / tickCount) * i);

  const catCount = Math.max(1, data.length);
  const slotW = innerW / catCount;

  const hoveredRow = hoveredIdx !== null ? data[hoveredIdx] : null;
  const tooltipLeft =
    hoveredIdx !== null ? Math.min(Math.max(margin.left + slotW * (hoveredIdx + 0.5), 88), size.width - 88) : 0;

  return (
    <div ref={containerRef} className="relative h-full w-full select-none">
      <svg width={size.width} height={size.height} className="overflow-visible">
        <g transform={`translate(${margin.left},${margin.top})`}>
          {/* Horizontal grid lines and Y ticks */}
          {ticks.map((t) => {
            const y = innerH - (t / yMax) * innerH;
            return (
              <g key={t}>
                <line
                  x1={0}
                  x2={innerW}
                  y1={y}
                  y2={y}
                  stroke={gridColor}
                  strokeDasharray={t === 0 && axisColor !== 'transparent' ? undefined : '3 3'}
                />
                <text
                  x={-8}
                  y={y + 4}
                  textAnchor="end"
                  fill={tickColor}
                  fontSize={11}
                  style={tickFontFamily ? { fontFamily: tickFontFamily } : undefined}
                >
                  {formatYTick(t)}
                </text>
              </g>
            );
          })}

          {/* Optional baseline axis */}
          {axisColor !== 'transparent' && (
            <line x1={0} x2={innerW} y1={innerH} y2={innerH} stroke={axisColor} />
          )}

          {/* Hover band */}
          {hoveredIdx !== null && (
            <rect
              x={hoveredIdx * slotW + 2}
              y={0}
              width={Math.max(0, slotW - 4)}
              height={innerH}
              fill="#0F172A"
              opacity={0.04}
              rx={4}
            />
          )}

          {/* Bars */}
          {data.map((row, idx) => {
            const slotX = idx * slotW;
            const center = slotX + slotW / 2;

            if (mode === 'stacked') {
              const barW = Math.min(maxBarSize, slotW * 0.62);
              const bx = center - barW / 2;
              let cursorY = innerH;
              const nonZeroKeys = series.filter((s) => (Number(row[s.key]) || 0) > 0);
              const topKey = nonZeroKeys[nonZeroKeys.length - 1]?.key;

              return (
                <g
                  key={String(row[xKey])}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect x={slotX} y={0} width={slotW} height={innerH + margin.bottom} fill="transparent" />
                  {series.map((s) => {
                    const val = Math.max(0, Number(row[s.key]) || 0);
                    const bh = (val / yMax) * innerH;
                    if (bh <= 0) return null;
                    const by = cursorY - bh;
                    cursorY = by;
                    const r = s.key === topKey ? (s.radiusTop ?? 4) : 0;
                    return <path key={s.key} d={roundedBarPath(bx, by, barW, bh, r)} fill={s.color} />;
                  })}
                  <text
                    x={center}
                    y={innerH + 18}
                    textAnchor="middle"
                    fill={tickColor}
                    fontSize={12}
                    style={tickFontFamily ? { fontFamily: tickFontFamily } : undefined}
                  >
                    {String(row[xKey])}
                  </text>
                </g>
              );
            }

            // Grouped bars
            const count = series.length;
            const usableW = Math.min(slotW * 0.72, count * maxBarSize + Math.max(0, count - 1) * barGap);
            const barW = Math.max(4, (usableW - Math.max(0, count - 1) * barGap) / count);
            const startX = center - (count * barW + Math.max(0, count - 1) * barGap) / 2;

            return (
              <g
                key={String(row[xKey])}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect x={slotX} y={0} width={slotW} height={innerH + margin.bottom} fill="transparent" />
                {series.map((s, sIdx) => {
                  const val = Math.max(0, Number(row[s.key]) || 0);
                  const bh = (val / yMax) * innerH;
                  const bx = startX + sIdx * (barW + barGap);
                  const by = innerH - bh;
                  return (
                    <path
                      key={s.key}
                      d={roundedBarPath(bx, by, barW, bh, s.radiusTop ?? 4)}
                      fill={s.color}
                    />
                  );
                })}
                <text
                  x={center}
                  y={innerH + 18}
                  textAnchor="middle"
                  fill={tickColor}
                  fontSize={12}
                  style={tickFontFamily ? { fontFamily: tickFontFamily } : undefined}
                >
                  {String(row[xKey])}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {hoveredRow && (
        <div
          className="pointer-events-none absolute top-1 z-10 min-w-[168px] -translate-x-1/2 rounded-lg bg-white px-3 py-2 text-xs shadow-md"
          style={{
            left: tooltipLeft,
            border: `1px solid ${tooltipBorderColor}`,
            fontFamily: tooltipFontFamily,
          }}
        >
          <p className="mb-1 font-semibold text-slate-900">{String(hoveredRow[xKey])}</p>
          <div className="space-y-1">
            {series.map((s) => (
              <div key={s.key} className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <span className="h-2 w-2 rounded-xs" style={{ backgroundColor: s.color }} />
                  {s.label}
                </span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatTooltipValue(Number(hoveredRow[s.key]) || 0, s)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
