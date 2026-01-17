import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Brush,
  ReferenceLine
} from 'recharts';
import { DataPoint, ReferenceLineData } from '../types';
import { PlusCircle, AlertCircle, RefreshCcw, Percent, Layers, MoveVertical, MoveHorizontal, MapPin, Image as ImageIcon, MousePointer2, X, ZoomIn, ZoomOut, Settings2 } from 'lucide-react';

interface AnalysisChartProps {
  data: DataPoint[];
  selectedColumns: string[];
  referenceLines: ReferenceLineData[];
  onAddReferenceLine: (x: number | string) => void;
  onRemoveReferenceLine: (id: string) => void;
  timeColumn: string;
}

const COLORS = [
  '#6366f1', // Indigo
  '#ef4444', // Red
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#84cc16', // Lime
];

// Recharts tick formatter - Standard ISO Time
const formatXAxis = (tickItem: number | string): string => {
  if (typeof tickItem === 'number' && tickItem > 1000000000000) {
    const date = new Date(tickItem);
    return date.toLocaleTimeString('en-GB', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  return String(tickItem);
};

const formatTooltipLabel = (label: number | string) => {
  if (typeof label === 'number' && label > 1000000000000) {
    const d = new Date(label);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  return label;
};

export const AnalysisChart: React.FC<AnalysisChartProps> = ({
  data,
  selectedColumns,
  referenceLines,
  onAddReferenceLine,
  onRemoveReferenceLine,
  timeColumn
}) => {
  const [zoomRange, setZoomRange] = useState<{ startIndex?: number; endIndex?: number }>({});
  const [isNormalized, setIsNormalized] = useState(false);
  const [yScale, setYScale] = useState(1);
  const chartContainerRef = useRef<HTMLDivElement>(null);

  // Customization State
  const [chartBg, setChartBg] = useState<string>('');
  const [activePalette, setActivePalette] = useState<string[]>([...COLORS]);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  const PALETTES = {
    Default: [...COLORS],
    Neon: ['#00f3ff', '#bc13fe', '#ccff00', '#ff0055', '#00ff9f'],
    Ocean: ['#0ea5e9', '#0284c7', '#0369a1', '#075985', '#0c4a6e'],
    Warm: ['#f97316', '#ea580c', '#c2410c', '#9a3412', '#7c2d12'],
    Monochrome: ['#94a3b8', '#64748b', '#475569', '#334155', '#1e293b']
  };

  const BG_PRESETS = [
    { name: 'Default', value: '' },
    { name: 'Pure Black', value: '#000000' },
    { name: 'Dark Blue', value: '#0f172a' },
    { name: 'Deep Gray', value: '#18181b' },
    { name: 'White', value: '#ffffff' },
    { name: 'Cream', value: '#ffffff' } // Duplicate white as placeholder or different shade
  ];

  useEffect(() => {
    // Initial Zoom Set
    if (data.length > 0 && zoomRange.startIndex === undefined) {
      setZoomRange({ startIndex: 0, endIndex: data.length - 1 });
    }
  }, [data]);

  useEffect(() => {
    setYScale(1);
  }, [selectedColumns, isNormalized]);

  const handleBrushChange = useCallback((range: { startIndex?: number; endIndex?: number }) => {
    setZoomRange(range);
  }, []);

  const resetZoom = () => {
    if (data.length > 0) {
      setZoomRange({ startIndex: 0, endIndex: data.length - 1 });
    }
    setYScale(1);
  };

  const handleScaleToggle = () => {
    setIsNormalized(prev => !prev);
    setYScale(1); // Reset vertical zoom when switching scales to prevent confusion
  };

  const handleManualZoom = (direction: 'in' | 'out') => {
    if (!data || data.length === 0) return;

    // Safely get current bounds, default to full range if not set
    const currentStart = zoomRange.startIndex ?? 0;
    const currentEnd = zoomRange.endIndex ?? data.length - 1;
    const totalPoints = data.length;
    const range = currentEnd - currentStart;

    // Zoom factor: 20%
    const zoomAmount = Math.max(Math.floor(range * 0.2), 1);

    let newStart = currentStart;
    let newEnd = currentEnd;

    if (direction === 'in') {
      // Stop if range is too small
      if (range < 20) return;
      newStart = currentStart + zoomAmount / 2;
      newEnd = currentEnd - zoomAmount / 2;
    } else {
      newStart = currentStart - zoomAmount / 2;
      newEnd = currentEnd + zoomAmount / 2;
    }

    // Bounds constraints
    if (newStart < 0) newStart = 0;
    if (newEnd >= totalPoints) newEnd = totalPoints - 1;

    // Ensure they are integers and valid
    newStart = Math.floor(newStart);
    newEnd = Math.floor(newEnd);

    if (newStart < newEnd) {
      setZoomRange({ startIndex: newStart, endIndex: newEnd });
    }
  };

  const jumpToTimestamp = (timestamp: number | string) => {
    if (data.length === 0) return;
    let targetIndex = -1;
    if (typeof timestamp === 'number') {
      targetIndex = data.findIndex(d => d[timeColumn] === timestamp);
    } else {
      targetIndex = data.findIndex(d => d[timeColumn] === timestamp);
    }
    if (targetIndex === -1) return;

    const currentStart = zoomRange.startIndex ?? 0;
    const currentEnd = zoomRange.endIndex ?? data.length - 1;
    let windowSize = currentEnd - currentStart;

    if (windowSize === data.length - 1 || windowSize <= 0) {
      windowSize = Math.floor(data.length * 0.2);
    }

    let newStart = Math.floor(targetIndex - windowSize / 2);
    let newEnd = Math.floor(targetIndex + windowSize / 2);

    if (newStart < 0) {
      newStart = 0;
      newEnd = Math.min(newStart + windowSize, data.length - 1);
    }
    if (newEnd >= data.length) {
      newEnd = data.length - 1;
      newStart = Math.max(newEnd - windowSize, 0);
    }

    setZoomRange({ startIndex: newStart, endIndex: newEnd });
  };

  // Improved Mouse Wheel Zoom logic
  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.shiftKey) {
        const scaleStep = 0.1;
        const delta = e.deltaY > 0 ? -1 : 1;
        setYScale(prev => {
          let next = prev + (delta * scaleStep);
          if (next < 0.1) next = 0.1;
          if (next > 50) next = 50;
          return next;
        });
      } else {
        // Delegate to existing logic via event direction
        handleManualZoom(e.deltaY > 0 ? 'out' : 'in');
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [data, zoomRange]); // Re-bind if data changes

  const globalYRange = useMemo(() => {
    if (data.length === 0 || selectedColumns.length === 0) return { min: 0, max: 100 };
    let min = Infinity;
    let max = -Infinity;

    for (const d of data) {
      for (const col of selectedColumns) {
        const dVal = d[col];
        if (typeof dVal === 'number') {
          if (dVal < min) min = dVal;
          if (dVal > max) max = dVal;
        }
      }
    }

    if (min === Infinity) return { min: 0, max: 100 };
    if (min === max) return { min: min - 10, max: max + 10 };
    return { min, max };
  }, [data, selectedColumns]);

  const chartData = useMemo(() => {
    if (!isNormalized || data.length === 0) return data;
    const ranges: Record<string, { min: number, max: number }> = {};
    selectedColumns.forEach(col => {
      let lMin = Infinity;
      let lMax = -Infinity;
      for (const p of data) {
        const val = p[col];
        if (typeof val === 'number') {
          if (val < lMin) lMin = val;
          if (val > lMax) lMax = val;
        }
      }
      ranges[col] = { min: lMin, max: lMax };
    });

    return data.map(point => {
      const newPoint: DataPoint = { ...point };
      selectedColumns.forEach(col => {
        const val = point[col];
        if (typeof val === 'number') {
          const { min, max } = ranges[col];
          if (max === min) {
            newPoint[col] = 50;
          } else {
            newPoint[col] = ((val - min) / (max - min)) * 100;
          }
        }
      });
      return newPoint;
    });
  }, [data, isNormalized, selectedColumns]);

  // Check if time column values are numeric
  const isTimeColumnNumeric = useMemo(() => {
    if (data.length === 0 || !timeColumn) return false;
    const firstVal = data[0]?.[timeColumn];
    return typeof firstVal === 'number';
  }, [data, timeColumn]);

  const yDomain = useMemo(() => {
    if (isNormalized) return [0, 100];
    const { min, max } = globalYRange;
    const range = max - min;
    const safeRange = range === 0 ? 10 : range;
    const center = min + safeRange / 2;
    const displayedRange = safeRange / yScale;
    return [center - displayedRange / 2, center + displayedRange / 2];
  }, [globalYRange, yScale, isNormalized]);

  // Rounder, cleaner tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const realDataPoint = data.find(d => d[timeColumn] === label);
      return (
        <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl p-4 backdrop-blur-md ring-1 ring-black/5 min-w-[200px]">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
            {formatTooltipLabel(label)}
          </p>
          <div className="space-y-2">
            {payload.map((entry: any, index: number) => {
              const colName = entry.dataKey;
              const realValue = realDataPoint ? realDataPoint[colName] : entry.value;
              const displayVal = typeof realValue === 'number'
                ? realValue.toLocaleString('en-US', { maximumFractionDigits: 2 })
                : realValue;

              return (
                <div key={index} className="flex items-center justify-between gap-6 text-sm group">
                  <div className="flex items-center gap-2.5">
                    <div className="w-2.5 h-2.5 rounded-full shadow-sm ring-2 ring-white dark:ring-slate-800" style={{ backgroundColor: entry.color }} />
                    <span className="font-medium text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">{colName}</span>
                  </div>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                    {displayVal}
                    {isNormalized && <span className="text-[10px] text-slate-400 ml-1 font-normal">%</span>}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    return null;
  };

  const handleChartClick = (state: any) => {
    if (state && state.activeLabel) {
      onAddReferenceLine(state.activeLabel);
    }
  };

  const downloadChart = () => {
    // Robustly find the SVG element
    if (!chartContainerRef.current) return;

    // Select specifically the SVG created by Recharts
    const svg = chartContainerRef.current.querySelector('svg.recharts-surface') as SVGSVGElement;

    if (!svg) {
      console.error("Chart SVG not found for export");
      return;
    }

    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svg);

    // Ensure namespace for standalone validity
    if (!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
      source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    const svgBlob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const rect = svg.getBoundingClientRect();
      // High resolution export (2x)
      const scale = 2;
      canvas.width = rect.width * scale;
      canvas.height = rect.height * scale;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Fill background based on theme (otherwise transparent)
        const isDark = document.documentElement.classList.contains('dark');
        ctx.fillStyle = isDark ? '#0f172a' : '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, rect.width * scale, rect.height * scale);

        const pngUrl = canvas.toDataURL("image/png");
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `VatcLog_Export_${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  if (!data.length || selectedColumns.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-white/20 dark:bg-black/20 rounded-3xl border border-slate-200/20 dark:border-slate-700/20 m-8 animate-in fade-in duration-500 backdrop-blur-sm">
        <div className="relative">
          <div className="absolute inset-0 bg-indigo-500 blur-2xl opacity-10 rounded-full"></div>
          <div className="relative p-8 bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-100 dark:border-slate-700 mb-6">
            <AlertCircle className="w-16 h-16 text-indigo-500 dark:text-indigo-400 stroke-1" />
          </div>
        </div>
        <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-3">Workspace Ready</h3>
        <p className="text-slate-500 dark:text-slate-400 text-center max-w-md mb-8 leading-relaxed text-sm">
          Select data sources from the sidebar to visualize telemetry.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/50 dark:border-slate-800/50 overflow-hidden ring-1 ring-black/5 relative">

      {/* Explicit Top Drag Bar - Separate from buttons */}
      <div className="absolute top-0 left-0 right-0 h-6 app-drag-region z-0 cursor-grab active:cursor-grabbing" />

      {/* Modern Floating Toolbar */}
      {/* Buttons MUST have z-50 and app-no-drag to override any background dragging */}
      <div className="absolute top-6 left-4 right-4 pr-32 z-50 flex items-center justify-between pointer-events-none">

        {/* Left Status Pill */}
        <div className="pointer-events-auto app-no-drag bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-2xl shadow-lg px-3 py-1.5 flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-[9px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse"></div>
              Live View
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 font-mono">
                {data.length.toLocaleString()} Pts
              </span>
              {yScale !== 1 && (
                <span className="text-[9px] bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-full font-bold border border-amber-200 dark:border-amber-500/20 flex items-center gap-1">
                  <MoveVertical size={10} /> {yScale.toFixed(1)}x
                </span>
              )}
            </div>
          </div>

          <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1">
            <button onClick={() => handleManualZoom('in')} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 transition-colors active:scale-95 cursor-pointer app-no-drag" title="Zoom In"><ZoomIn size={16} /></button>
            <button onClick={() => handleManualZoom('out')} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 transition-colors active:scale-95 cursor-pointer app-no-drag" title="Zoom Out"><ZoomOut size={16} /></button>
            <button onClick={resetZoom} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 transition-colors active:scale-95 cursor-pointer app-no-drag" title="Reset View"><RefreshCcw size={16} /></button>
          </div>
        </div>

        {/* Right Tools Pill */}
        <div className="pointer-events-auto app-no-drag flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-2xl shadow-lg p-1.5">
          <button
            type="button"
            onClick={handleScaleToggle}
            className={`flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-xl transition-all cursor-pointer app-no-drag ${isNormalized
              ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/30'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            title="Switch Axis Scale"
          >
            {isNormalized ? <Percent size={14} /> : <Layers size={14} />}
            <span className="hidden xl:inline">{isNormalized ? '0-100% (Norm)' : 'Original Scale'}</span>
          </button>

          <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1"></div>

          <button
            type="button"
            onClick={downloadChart}
            className="flex items-center gap-2 text-xs font-bold bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 px-4 py-2 rounded-xl transition-all shadow-md active:scale-95 cursor-pointer app-no-drag"
            title="Export PNG"
          >
            <ImageIcon size={14} />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </div>

      {/* Spacer to push chart down */}
      <div className="pt-16 w-full"></div>

      {/* Chart Canvas */}
      <div
        ref={chartContainerRef}
        id="main-chart-area"
        className="flex-1 w-full min-h-0 px-2 pb-2 relative cursor-crosshair z-10"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            onClick={handleChartClick}
            margin={{ top: 10, right: 30, left: 10, bottom: 0 }}
          >
            <defs>
              {COLORS.map((color, idx) => (
                <linearGradient key={idx} id={`gradient-${idx}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.15} />
                  <stop offset="95%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} className="dark:stroke-slate-800 opacity-50" />
            <XAxis
              dataKey={timeColumn}
              stroke="#94a3b8"
              tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
              minTickGap={60}
              tickFormatter={formatXAxis}
              type={isTimeColumnNumeric ? "number" : "category"}
              domain={isTimeColumnNumeric ? ['auto', 'auto'] : undefined}
              padding={{ left: 0, right: 0 }}
              axisLine={{ stroke: '#e2e8f0', strokeOpacity: 0.5 }}
              className="dark:axisLine-slate-800"
              height={40}
              tickMargin={10}
            />
            <YAxis
              stroke="#94a3b8"
              tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val) => isNormalized ? `${Math.round(val)}%` : val.toLocaleString('en-US', { maximumFractionDigits: 1 })}
              domain={yDomain}
              allowDataOverflow={true}
              width={45}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#6366f1', strokeWidth: 1.5, strokeDasharray: '4 4' }} isAnimationActive={false} />
            <Legend
              verticalAlign="top"
              align="right"
              height={30}
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: '12px', fontWeight: 600, color: '#64748b', opacity: 0.9, paddingRight: '20px' }}
            />

            {selectedColumns.map((col, idx) => (
              <Line
                key={col}
                type="monotone"
                dataKey={col}
                stroke={activePalette[idx % activePalette.length]}
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff', fill: activePalette[idx % activePalette.length] }}
                isAnimationActive={false}
                connectNulls={true}
                fill={`url(#gradient-${idx % activePalette.length})`}
              />
            ))}

            {referenceLines.map((ref) => (
              <ReferenceLine
                key={ref.id}
                x={ref.x}
                stroke={ref.color}
                strokeWidth={2}
                strokeDasharray="4 4"
                label={{
                  value: ref.label,
                  position: 'insideTopLeft',
                  fill: ref.color,
                  fontSize: 11,
                  fontWeight: 700,
                  className: 'bg-white/80 dark:bg-slate-900/80 px-2 py-1 rounded-lg'
                }}
              />
            ))}

            <Brush
              dataKey={timeColumn}
              height={40}
              stroke="#6366f1"
              fill="#1e293b"
              tickFormatter={() => ''}
              travellerWidth={10}
              gap={5}
              onChange={handleBrushChange}
              startIndex={zoomRange.startIndex}
              endIndex={zoomRange.endIndex}
              className="opacity-90 hover:opacity-100 transition-opacity"
            >
              <LineChart data={chartData}>
                <Line
                  type="monotone"
                  dataKey={selectedColumns[0]}
                  stroke="#94a3b8"
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </Brush>
          </LineChart>
        </ResponsiveContainer>

        {/* Helper Badge */}
        <div className="absolute top-4 left-6 pointer-events-none opacity-0 hover:opacity-100 transition-opacity flex items-center gap-2 text-[10px] text-slate-400 font-semibold bg-white/80 dark:bg-slate-900/80 px-3 py-1.5 rounded-full backdrop-blur border border-slate-100 dark:border-slate-800">
          <PlusCircle size={12} />
          Click Chart to Mark Event
        </div>
      </div>

      {/* Modern Event Cards */}
      {referenceLines.length > 0 && (
        <div className="h-32 bg-slate-50/50 dark:bg-slate-950/30 border-t border-slate-100 dark:border-slate-800 p-4 overflow-y-auto z-20">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1 bg-indigo-100 dark:bg-indigo-900/30 rounded">
              <MapPin size={12} className="text-indigo-600 dark:text-indigo-400" />
            </div>
            <h4 className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Marked Events</h4>
          </div>
          <div className="flex flex-wrap gap-3 pb-2">
            {referenceLines.map(ref => (
              <div
                key={ref.id}
                onClick={() => jumpToTimestamp(ref.x)}
                className="flex items-center gap-4 bg-white dark:bg-slate-800 pl-4 pr-2 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm transition-all hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-lg cursor-pointer group hover:-translate-y-0.5"
              >
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{ref.label}</span>
                  <span className="text-[10px] font-mono font-medium text-slate-400">{formatXAxis(ref.x)}</span>
                </div>

                <div className="h-6 w-px bg-slate-100 dark:bg-slate-700"></div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveReferenceLine(ref.id);
                  }}
                  className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all"
                  title="Remove Event"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};