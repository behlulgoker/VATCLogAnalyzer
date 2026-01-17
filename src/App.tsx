import React, { useState, useEffect, useMemo } from 'react';
import { Sidebar } from './components/Sidebar';
import { AnalysisChart } from './components/AnalysisChart';
import { parseCSV, mergeDatasets, exportToCSV } from './utils/csvUtils';
import { ParsedDataset, ReferenceLineData, DataFilter, ColumnStats } from './types';
import { AlertTriangle, X } from 'lucide-react';

const App: React.FC = () => {
  const [isDark, setIsDark] = useState(true);
  // Default to slate-950 hex code
  const [themeColor, setThemeColor] = useState('#0f172a'); 
  
  const [datasets, setDatasets] = useState<ParsedDataset[]>([]);
  const [combinedData, setCombinedData] = useState<ParsedDataset | null>(null);
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [referenceLines, setReferenceLines] = useState<ReferenceLineData[]>([]);
  const [filters, setFilters] = useState<DataFilter[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Sync theme with body class for text colors (Dark/Light Mode)
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark(!isDark);
  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  // Auto-detect the timestamp column
  const timeColumn = useMemo(() => {
     return combinedData?.columns.find(c => /time|date|timestamp|süre|zaman|saat/i.test(c)) || combinedData?.columns[0] || '';
  }, [combinedData]);

  const handleFileUpload = async (files: FileList) => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Fire off all parsing tasks at once
      const filePromises = Array.from(files).map(file => parseCSV(file));
      const newDatasets = await Promise.all(filePromises);
      
      setDatasets(prev => {
        const updated = [...prev, ...newDatasets];
        const merged = mergeDatasets(updated);
        setCombinedData(merged);
        return updated;
      });

    } catch (err: any) {
      setError(err.message || 'Error occurred while processing files.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportData = () => {
    if (combinedData) {
      exportToCSV(combinedData);
    }
  };

  const handleRemoveDataset = (filename: string) => {
    setDatasets(prev => {
      const updated = prev.filter(d => d.filename !== filename);
      const merged = mergeDatasets(updated);
      setCombinedData(merged);
      
      if (merged) {
        setSelectedColumns(cols => cols.filter(c => merged.columns.includes(c)));
      } else {
        setSelectedColumns([]);
      }
      return updated;
    });
  };

  const handleToggleColumn = (col: string) => {
    setSelectedColumns(prev => 
      prev.includes(col) ? prev.filter(c => c !== col) : [...prev, col]
    );
  };

  const handleClearSelection = () => {
    setSelectedColumns([]);
  };

  const handleAddReferenceLine = (x: number | string) => {
    const newRef: ReferenceLineData = {
      id: Date.now().toString(),
      x,
      label: `Event ${referenceLines.length + 1}`,
      color: '#ef4444'
    };
    setReferenceLines(prev => [...prev, newRef]);
  };

  const handleRemoveReferenceLine = (id: string) => {
    setReferenceLines(prev => prev.filter(r => r.id !== id));
  };

  const handleAddFilter = (filter: DataFilter) => {
    setFilters(prev => [...prev, filter]);
  };

  const handleRemoveFilter = (id: string) => {
    setFilters(prev => prev.filter(f => f.id !== id));
  };

  // Heavy lifting: Filtering data based on user criteria
  const filteredData = useMemo(() => {
    if (!combinedData) return [];
    if (filters.length === 0) return combinedData.data;

    return combinedData.data.filter(point => {
      return filters.every(filter => {
        const val = point[filter.column];
        if (typeof val !== 'number') return true; 

        switch (filter.operator) {
          case '>': return val > filter.value1;
          case '<': return val < filter.value1;
          case '=': return val === filter.value1;
          case 'range': 
            return val >= filter.value1 && val <= (filter.value2 ?? filter.value1);
          default: return true;
        }
      });
    });
  }, [combinedData, filters]);

  // Calculate stats
  const columnStats = useMemo(() => {
    if (!filteredData.length || selectedColumns.length === 0) return {};
    const stats: Record<string, ColumnStats> = {};
    selectedColumns.forEach(col => {
      let min = Infinity;
      let max = -Infinity;
      let sum = 0;
      let count = 0;
      for (const row of filteredData) {
        const val = row[col];
        if (typeof val === 'number') {
          if (val < min) min = val;
          if (val > max) max = val;
          sum += val;
          count++;
        }
      }
      if (count > 0) {
        stats[col] = { min, max, avg: sum / count, count };
      }
    });
    return stats;
  }, [filteredData, selectedColumns]);

  const availableColumns = combinedData 
    ? combinedData.columns.filter(c => c !== timeColumn)
    : [];
  
  const allColumns = combinedData ? combinedData.columns : [];

  return (
    <div 
      className="flex h-screen w-full overflow-hidden text-slate-900 dark:text-slate-100 font-sans transition-colors duration-500"
      style={{ backgroundColor: themeColor }}
    >
      
      <Sidebar
        datasets={datasets}
        onFileUpload={handleFileUpload}
        onRemoveDataset={handleRemoveDataset}
        onExportData={handleExportData}
        availableColumns={availableColumns}
        selectedColumns={selectedColumns}
        onToggleColumn={handleToggleColumn}
        onClearSelection={handleClearSelection}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        allColumns={allColumns}
        filters={filters}
        onAddFilter={handleAddFilter}
        onRemoveFilter={handleRemoveFilter}
        timeColumn={timeColumn}
        columnStats={columnStats}
        isOpen={isSidebarOpen}
        toggleSidebar={toggleSidebar}
        themeColor={themeColor}
        setThemeColor={setThemeColor}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 p-4 relative overflow-hidden">
        {error && (
          <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 pl-4 pr-2 py-3 rounded-xl flex items-center gap-3 shadow-2xl animate-in slide-in-from-top-4 max-w-md w-full ring-1 ring-black/5">
            <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-full">
               <AlertTriangle size={18} />
            </div>
            <div className="flex-1 text-sm font-medium">{error}</div>
            <button onClick={() => setError(null)} className="p-1.5 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors text-gray-400 hover:text-gray-600">
                <X size={16} />
            </button>
          </div>
        )}

        {isLoading && (
          <div className="absolute inset-0 z-40 bg-white/60 dark:bg-slate-950/60 flex items-center justify-center backdrop-blur-sm transition-all duration-300">
            <div className="flex flex-col items-center bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 animate-in zoom-in-95">
               <div className="relative mb-4">
                  <div className="w-16 h-16 border-4 border-slate-100 dark:border-slate-800 rounded-full"></div>
                  <div className="absolute top-0 left-0 w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
               </div>
               <span className="text-lg font-bold text-gray-800 dark:text-slate-200">Analyzing Log File</span>
               <p className="text-sm text-gray-500 mt-1">Parsing timestamps and sensor data...</p>
            </div>
          </div>
        )}

        <div className="flex-1 min-h-0 w-full relative">
           <AnalysisChart 
             data={filteredData}
             selectedColumns={selectedColumns}
             referenceLines={referenceLines}
             onAddReferenceLine={handleAddReferenceLine}
             onRemoveReferenceLine={handleRemoveReferenceLine}
             timeColumn={timeColumn}
           />
        </div>
      </main>
    </div>
  );
};

export default App;