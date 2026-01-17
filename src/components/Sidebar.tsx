import React, { useRef, useState, useEffect } from 'react';
import { Upload, FileText, CheckSquare, Trash2, Activity, XCircle, Plus, Download, Calculator, Search, ChevronDown, ChevronUp, X, Info, Filter, Menu, ChevronLeft, Palette } from 'lucide-react';
import { ParsedDataset, DataFilter, FilterOperator, ColumnStats } from '../types';

const CHART_COLORS = [
    '#6366f1', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16',
];

const THEME_PRESETS = [
    { name: 'Slate', color: '#0f172a' },
    { name: 'Pure Black', color: '#000000' },
    { name: 'Ocean', color: '#0c4a6e' },
    { name: 'Forest', color: '#064e3b' },
    { name: 'Berry', color: '#4a044e' },
    { name: 'Light Gray', color: '#f1f5f9' },
    { name: 'White', color: '#ffffff' },
];

interface SidebarProps {
    datasets: ParsedDataset[];
    onFileUpload: (files: FileList) => void;
    onRemoveDataset: (filename: string) => void;
    onExportData: () => void;
    availableColumns: string[];
    selectedColumns: string[];
    onToggleColumn: (col: string) => void;
    onClearSelection: () => void;
    isDark: boolean;
    onToggleTheme: () => void;
    allColumns: string[];
    filters: DataFilter[];
    onAddFilter: (filter: DataFilter) => void;
    onRemoveFilter: (id: string) => void;
    timeColumn: string;
    columnStats?: Record<string, ColumnStats>;
    isOpen: boolean;
    toggleSidebar: () => void;
    themeColor: string;
    setThemeColor: (color: string) => void;
}

const InfoBubble: React.FC<{ text: string }> = ({ text }) => (
    <div className="group relative inline-flex ml-2 cursor-help align-middle">
        <div className="p-1 rounded-full hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors">
            <Info size={14} className="text-slate-400 hover:text-indigo-500 transition-colors" />
        </div>
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-64 p-3 bg-slate-800/95 dark:bg-slate-800 text-slate-100 text-[11px] font-medium leading-relaxed rounded-2xl shadow-2xl border border-slate-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50 pointer-events-none text-center transform group-hover:translate-y-0 translate-y-2 backdrop-blur-sm">
            {text}
            <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] border-8 border-transparent border-t-slate-800/95 dark:border-t-slate-800"></div>
        </div>
    </div>
);

const formatDateISO = (val: number): string => {
    const d = new Date(val);
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export const Sidebar: React.FC<SidebarProps> = ({
    datasets,
    onFileUpload,
    onRemoveDataset,
    onExportData,
    availableColumns,
    selectedColumns,
    onToggleColumn,
    onClearSelection,
    isDark,
    onToggleTheme,
    allColumns,
    filters,
    onAddFilter,
    onRemoveFilter,
    timeColumn,
    columnStats = {},
    isOpen,
    toggleSidebar,
    themeColor,
    setThemeColor
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const signalButtonRef = useRef<HTMLButtonElement>(null);
    const filterButtonRef = useRef<HTMLButtonElement>(null);
    const [isPaletteOpen, setIsPaletteOpen] = useState(false);

    // Local state
    const [newFilterCol, setNewFilterCol] = useState<string>('');
    const [filterSearchTerm, setFilterSearchTerm] = useState('');
    const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
    const [newFilterOp, setNewFilterOp] = useState<FilterOperator>('range');
    const [newFilterVal1, setNewFilterVal1] = useState<string>('');
    const [newFilterVal2, setNewFilterVal2] = useState<string>('');

    const [isSignalMenuOpen, setIsSignalMenuOpen] = useState(false);
    const [signalSearchTerm, setSignalSearchTerm] = useState('');

    // Dropdown Positioning State
    const [dropdownCoords, setDropdownCoords] = useState<{ top: number, left: number, width: number } | null>(null);
    const [filterDropdownCoords, setFilterDropdownCoords] = useState<{ top: number, left: number, width: number } | null>(null);

    // Update dropdown position when opening
    useEffect(() => {
        if (isSignalMenuOpen && signalButtonRef.current) {
            const rect = signalButtonRef.current.getBoundingClientRect();
            setDropdownCoords({
                top: rect.bottom + 8, // 8px spacing
                left: rect.left,
                width: Math.max(rect.width, 300) // Min width 300px for wide menu
            });
        }
    }, [isSignalMenuOpen, isOpen]);

    useEffect(() => {
        if (isFilterMenuOpen && filterButtonRef.current) {
            const rect = filterButtonRef.current.getBoundingClientRect();
            setFilterDropdownCoords({
                top: rect.bottom + 8,
                left: rect.left,
                width: Math.max(rect.width, 250)
            });
        }
    }, [isFilterMenuOpen, isOpen]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            onFileUpload(e.target.files);
        }
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleAddFilterClick = () => {
        const colToUse = newFilterCol || timeColumn;
        const isTime = colToUse === timeColumn;

        const parseInput = (val: string) => {
            if (!val) return 0;
            if (isTime) {
                return new Date(val).getTime();
            }
            return parseFloat(val);
        };

        const val1 = parseInput(newFilterVal1);
        const val2 = newFilterOp === 'range' ? parseInput(newFilterVal2) : undefined;

        if (isNaN(val1)) return;

        const filter: DataFilter = {
            id: Date.now().toString(),
            column: colToUse,
            operator: newFilterOp,
            value1: val1,
            value2: val2
        };

        onAddFilter(filter);
        setNewFilterVal1('');
        setNewFilterVal2('');
    };

    const formatFilterValue = (col: string, val: number | undefined) => {
        if (val === undefined) return '';
        if (col === timeColumn) return formatDateISO(val);
        return val;
    };

    const formatStat = (val: number) => {
        if (Math.abs(val) < 0.01 && val !== 0) return val.toExponential(2);
        return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
    };

    const isTimeFilter = (!newFilterCol && timeColumn) || newFilterCol === timeColumn;
    const filteredColumns = availableColumns.filter(col =>
        col.toLowerCase().includes(signalSearchTerm.toLowerCase())
    );

    return (
        <>
            {/* Mobile/Collapsed Overlay - Moved down to avoid Live View toolbar */}
            {!isOpen && (
                <div className="absolute top-20 left-6 z-50">
                    <button
                        onClick={toggleSidebar}
                        className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-95 app-no-drag"
                    >
                        <Menu size={20} className="text-slate-600 dark:text-slate-300" />
                    </button>
                </div>
            )}

            {/* Floating Dropdown Menu (Fixed Position to avoid clipping) */}
            {isSignalMenuOpen && dropdownCoords && (
                <>
                    {/* Backdrop to close */}
                    <div className="fixed inset-0 z-[9998]" onClick={() => setIsSignalMenuOpen(false)}></div>

                    {/* The Dropdown */}
                    <div
                        className="fixed z-[9999] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-200"
                        style={{
                            top: dropdownCoords.top,
                            left: dropdownCoords.left,
                            width: dropdownCoords.width,
                            maxHeight: '300px'
                        }}
                    >
                        <div className="p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur">
                            <div className="relative">
                                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    autoFocus
                                    type="text"
                                    placeholder="Search signals..."
                                    value={signalSearchTerm}
                                    onChange={(e) => setSignalSearchTerm(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                                />
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
                            {filteredColumns.length === 0 ? (
                                <div className="p-8 text-center text-xs text-slate-400 italic">No matching signals found</div>
                            ) : (
                                filteredColumns.map((col) => {
                                    const isSelected = selectedColumns.includes(col);
                                    const colorIndex = selectedColumns.indexOf(col);
                                    const dotColor = colorIndex >= 0 ? CHART_COLORS[colorIndex % CHART_COLORS.length] : null;

                                    return (
                                        <button
                                            key={col}
                                            onClick={() => onToggleColumn(col)}
                                            title={col}
                                            className={`w-full flex items-start gap-3 px-3 py-2 text-left text-xs transition-all rounded-lg group ${isSelected
                                                ? 'bg-indigo-50 dark:bg-indigo-900/20'
                                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                                }`}
                                        >
                                            <div className={`mt-0.5 w-4 h-4 min-w-[1rem] rounded-md flex items-center justify-center border transition-all ${isSelected
                                                ? 'bg-indigo-500 border-indigo-500 scale-100'
                                                : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 group-hover:border-indigo-300'
                                                }`}>
                                                {isSelected && <CheckSquare size={10} className="text-white" />}
                                            </div>

                                            <span className={`flex-1 break-words line-clamp-3 leading-snug ${isSelected ? 'font-bold text-indigo-700 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-300'}`}>
                                                {col}
                                            </span>

                                            {isSelected && dotColor && (
                                                <div className="mt-1.5 w-2.5 h-2.5 min-w-[0.625rem] rounded-full shadow-sm ring-2 ring-white dark:ring-slate-900" style={{ backgroundColor: dotColor }}></div>
                                            )}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* Floating Dropdown Menu for Filters */}
            {isFilterMenuOpen && filterDropdownCoords && (
                <>
                    <div className="fixed inset-0 z-[9998]" onClick={() => setIsFilterMenuOpen(false)}></div>
                    <div
                        className="fixed z-[9999] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-200"
                        style={{
                            top: filterDropdownCoords.top,
                            left: filterDropdownCoords.left,
                            width: filterDropdownCoords.width,
                            maxHeight: '300px'
                        }}
                    >
                        <div className="p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur">
                            <div className="relative">
                                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    autoFocus
                                    type="text"
                                    placeholder="Search columns..."
                                    value={filterSearchTerm}
                                    onChange={(e) => setFilterSearchTerm(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
                                />
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
                            {/* Time column always first */}
                            {timeColumn && (
                                <button
                                    key={timeColumn}
                                    onClick={() => {
                                        setNewFilterCol(timeColumn);
                                        setIsFilterMenuOpen(false);
                                    }}
                                    className={`w-full text-left px-3 py-2 text-xs rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 ${newFilterCol === timeColumn ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-600 dark:text-slate-300'}`}
                                >
                                    📅 {timeColumn} (Time)
                                </button>
                            )}
                            {/* Separator */}
                            {timeColumn && selectedColumns.length > 0 && (
                                <div className="border-t border-slate-100 dark:border-slate-800 my-1"></div>
                            )}
                            {/* Selected signals only */}
                            {selectedColumns
                                .filter(c => c.toLowerCase().includes(filterSearchTerm.toLowerCase()))
                                .map((col) => (
                                    <button
                                        key={col}
                                        onClick={() => {
                                            setNewFilterCol(col);
                                            setIsFilterMenuOpen(false);
                                        }}
                                        className={`w-full text-left px-3 py-2 text-xs rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 ${newFilterCol === col ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-600 dark:text-slate-300'}`}
                                    >
                                        {col}
                                    </button>
                                ))}
                            {selectedColumns.length === 0 && (
                                <div className="p-4 text-center text-xs text-slate-400 italic">
                                    Select signals first to filter them
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}

            <div
                className={`flex-shrink-0 border-r border-slate-200/20 dark:border-slate-800/50 flex flex-col h-full shadow-2xl z-40 transition-all duration-300 ease-in-out ${isOpen ? 'w-80 translate-x-0' : 'w-0 -translate-x-full opacity-0 overflow-hidden'
                    }`}
                style={{ backgroundColor: themeColor, filter: 'brightness(0.95)' }}
            >

                {/* Header - Fixed */}
                <div className="flex-shrink-0 p-3 border-b border-slate-200/10 dark:border-slate-700/20 flex items-center justify-between app-drag-region bg-white/5 dark:bg-black/5 backdrop-blur-sm">
                    <div className="flex items-center gap-2">
                        <div className="p-1 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-500/20">
                            <Activity className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <h1 className="font-extrabold text-sm tracking-wide text-slate-800 dark:text-slate-100 leading-none uppercase">VATCLogAnalyzer</h1>
                        </div>
                    </div>
                    <div className="flex items-center gap-1 app-no-drag">
                        <div className="relative">
                            <button
                                onClick={() => setIsPaletteOpen(!isPaletteOpen)}
                                className="p-2 rounded-xl hover:bg-white/20 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition-all"
                                title="Change Background Color"
                            >
                                <Palette size={16} />
                            </button>
                            {isPaletteOpen && (
                                <div className="absolute top-full right-0 mt-2 bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 grid grid-cols-4 gap-2 w-48 z-50">
                                    {THEME_PRESETS.map(t => (
                                        <button
                                            key={t.name}
                                            className={`w-8 h-8 rounded-full border-2 ${themeColor === t.color ? 'border-indigo-500 scale-110' : 'border-slate-200 dark:border-slate-700 hover:scale-105'} transition-all shadow-sm`}
                                            style={{ backgroundColor: t.color }}
                                            onClick={() => {
                                                setThemeColor(t.color);
                                                if (['#ffffff', '#f1f5f9'].includes(t.color) && isDark) onToggleTheme();
                                                if (!['#ffffff', '#f1f5f9'].includes(t.color) && !isDark) onToggleTheme();
                                                setIsPaletteOpen(false);
                                            }}
                                            title={t.name}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        <button
                            onClick={toggleSidebar}
                            className="p-2 rounded-xl hover:bg-white/20 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition-all"
                        >
                            <ChevronLeft size={16} />
                        </button>
                    </div>
                </div>

                {/* Content Area - Split Scroll */}
                <div className="flex-1 flex flex-col min-h-0">

                    {/* Non-scrolling part */}
                    <div className="flex-shrink-0 p-3 space-y-2">
                        {/* File Upload */}
                        <section>
                            <div className="flex items-center justify-between mb-2 px-1">
                                <h2 className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-1.5">
                                    <FileText size={12} /> Sources
                                </h2>
                                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded-md">{datasets.length}</span>
                            </div>

                            <input
                                type="file"
                                multiple
                                accept=".csv,.txt"
                                ref={fileInputRef}
                                className="hidden"
                                onChange={handleFileChange}
                            />

                            {datasets.length === 0 ? (
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className="border border-dashed border-slate-300 dark:border-slate-600/50 rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-white/20 dark:hover:bg-white/5 transition-all group"
                                >
                                    <Upload size={18} className="text-indigo-500 dark:text-indigo-400 mb-1 group-hover:scale-110 transition-transform" />
                                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Add Log</span>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => fileInputRef.current?.click()}
                                            className="flex-1 py-1.5 px-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 text-slate-700 dark:text-slate-200 rounded-lg text-[10px] font-semibold transition-all shadow-sm"
                                        >
                                            + Source
                                        </button>
                                        <button
                                            onClick={onExportData}
                                            className="flex-1 py-1.5 px-2 bg-emerald-50 dark:bg-emerald-900/10 hover:bg-emerald-100 dark:hover:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 rounded-lg text-[10px] font-semibold transition-all flex items-center justify-center gap-1"
                                        >
                                            <Download size={10} /> Export CSV
                                        </button>
                                    </div>

                                    <div className="space-y-1.5">
                                        {datasets.map((ds) => (
                                            <div key={ds.filename} className="group flex items-center justify-between p-2 rounded-lg border border-slate-200/50 dark:border-slate-700/50 bg-white/40 dark:bg-white/5 hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-all">
                                                <span className="text-[10px] font-medium truncate text-slate-700 dark:text-slate-300 flex-1" title={ds.filename}>{ds.filename}</span>
                                                <button
                                                    onClick={() => onRemoveDataset(ds.filename)}
                                                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all"
                                                >
                                                    <Trash2 size={10} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </section>

                        {/* Filters */}
                        {datasets.length > 0 && (
                            <section>
                                <div className="flex items-center justify-between mb-2 px-1">
                                    <h2 className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-1.5">
                                        <Filter size={12} /> Filters
                                    </h2>
                                    <InfoBubble text="Use 'Between' to filter range." />
                                </div>

                                <div className="space-y-2">
                                    {/* Column selector dropdown */}
                                    <button
                                        ref={filterButtonRef}
                                        onClick={() => setIsFilterMenuOpen(!isFilterMenuOpen)}
                                        className={`w-full flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 border transition-all rounded-xl shadow-sm text-left group ${isFilterMenuOpen ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                                            }`}
                                    >
                                        <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate">
                                            {newFilterCol || 'Time (Default)'}
                                        </span>
                                        <ChevronDown size={14} className={`text-slate-400 transition-transform ${isFilterMenuOpen ? 'rotate-180' : ''}`} />
                                    </button>

                                    {/* Operator and Value Inputs */}
                                    <div className="flex gap-2">
                                        <select
                                            value={newFilterOp}
                                            onChange={(e) => setNewFilterOp(e.target.value as FilterOperator)}
                                            className="flex-shrink-0 w-24 p-2 text-[10px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 outline-none focus:border-indigo-500"
                                        >
                                            <option value="range">Between</option>
                                            <option value=">">&gt; Greater</option>
                                            <option value="<">&lt; Less</option>
                                            <option value="=">=  Equals</option>
                                        </select>
                                        <input
                                            type={isTimeFilter ? "datetime-local" : "number"}
                                            value={newFilterVal1}
                                            onChange={(e) => setNewFilterVal1(e.target.value)}
                                            placeholder={isTimeFilter ? "" : "Min"}
                                            className="flex-1 p-2 text-[10px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 outline-none focus:border-indigo-500"
                                        />
                                        {newFilterOp === 'range' && (
                                            <input
                                                type={isTimeFilter ? "datetime-local" : "number"}
                                                value={newFilterVal2}
                                                onChange={(e) => setNewFilterVal2(e.target.value)}
                                                placeholder={isTimeFilter ? "" : "Max"}
                                                className="flex-1 p-2 text-[10px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 outline-none focus:border-indigo-500"
                                            />
                                        )}
                                    </div>

                                    {/* Add Filter Button */}
                                    <button
                                        onClick={handleAddFilterClick}
                                        className="w-full py-2 px-3 bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1.5"
                                    >
                                        <Plus size={12} /> Add Filter
                                    </button>

                                    {filters.length > 0 && (
                                        <div className="space-y-1.5">
                                            {filters.map(f => (
                                                <div key={f.id} className="group flex items-center justify-between p-2 rounded-lg border border-slate-200/50 dark:border-slate-700/50 bg-white/40 dark:bg-white/5">
                                                    <div className="text-[10px] font-medium text-slate-700 dark:text-slate-300 flex-1 truncate">
                                                        <strong className="font-bold">{f.column}</strong> {f.operator} <span className="font-mono bg-black/5 dark:bg-white/5 px-1 py-0.5 rounded">{formatFilterValue(f.column, f.value1)}</span>
                                                        {f.value2 !== undefined && <> & <span className="font-mono bg-black/5 dark:bg-white/5 px-1 py-0.5 rounded">{formatFilterValue(f.column, f.value2)}</span></>}
                                                    </div>
                                                    <button onClick={() => onRemoveFilter(f.id)} className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all">
                                                        <XCircle size={10} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}

                        {/* Signals */}
                        {datasets.length > 0 && (
                            <section>
                                <div className="flex items-center justify-between mb-2 px-1">
                                    <h2 className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-1.5">
                                        <CheckSquare size={12} /> Signals
                                    </h2>
                                    <div className="flex items-center gap-1">
                                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded-md">{selectedColumns.length}/{availableColumns.length}</span>
                                        {selectedColumns.length > 0 && (
                                            <button onClick={onClearSelection} className="text-[9px] font-bold text-red-500 hover:text-red-600 px-1.5 py-0.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-all" title="Clear All Signals">
                                                Clear All
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <button
                                    ref={signalButtonRef}
                                    onClick={() => setIsSignalMenuOpen(!isSignalMenuOpen)}
                                    className={`w-full flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 border transition-all rounded-xl shadow-sm text-left group ${isSignalMenuOpen ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                                        }`}
                                >
                                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                        {selectedColumns.length === 0 ? 'Select signals to display' : `${selectedColumns.length} signals selected`}
                                    </span>
                                    <ChevronDown size={14} className={`text-slate-400 transition-transform ${isSignalMenuOpen ? 'rotate-180' : ''}`} />
                                </button>
                            </section>
                        )}
                    </div>

                    {/* Live Statistics - Independent Scroll */}
                    {datasets.length > 0 && selectedColumns.length > 0 && (
                        <div className="flex-1 flex flex-col min-h-0 border-t border-slate-200/10 dark:border-slate-700/20">
                            <div className="flex-shrink-0 p-3">
                                <h2 className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-1.5">
                                    <Calculator size={12} /> Live Statistics
                                </h2>
                            </div>
                            <div className="flex-1 overflow-y-auto custom-scrollbar px-3 pb-3 space-y-2">
                                {selectedColumns.map((col, i) => {
                                    const stats = columnStats[col];
                                    const color = CHART_COLORS[i % CHART_COLORS.length];
                                    return (
                                        <div key={col} className="group p-2.5 rounded-xl border border-slate-200/50 dark:border-slate-700/50 bg-white/40 dark:bg-black/10 hover:border-slate-300 dark:hover:border-slate-600 transition-all">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }}></div>
                                                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate" title={col}>{col}</span>
                                                </div>
                                                <button
                                                    onClick={() => onToggleColumn(col)}
                                                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all flex-shrink-0"
                                                    title="Remove signal"
                                                >
                                                    <Trash2 size={12} />
                                                </button>
                                            </div>
                                            <div className="grid grid-cols-3 gap-2 text-center">
                                                <div>
                                                    <div className="text-[9px] text-slate-500 dark:text-slate-400">MIN</div>
                                                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{stats ? formatStat(stats.min) : '-'}</div>
                                                </div>
                                                <div>
                                                    <div className="text-[9px] text-slate-500 dark:text-slate-400">AVG</div>
                                                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{stats ? formatStat(stats.avg) : '-'}</div>
                                                </div>
                                                <div>
                                                    <div className="text-[9px] text-slate-500 dark:text-slate-400">MAX</div>
                                                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{stats ? formatStat(stats.max) : '-'}</div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div >
            </div >
        </>
    );
};
