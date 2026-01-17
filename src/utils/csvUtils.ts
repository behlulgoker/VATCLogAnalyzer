import { DataPoint, ParsedDataset } from '../types';

// Trying to parse DD/MM/YYYY HH:mm:ss because some loggers use this weird format
const parseCustomDate = (dateStr: string): number | null => {
  if (!dateStr) return null;
  // strict regex check to avoid false positives
  const match = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{1,2}):(\d{1,2})$/);
  if (match) {
    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1; // JS months are 0-indexed, classic trap
    const year = parseInt(match[3], 10);
    const hour = parseInt(match[4], 10);
    const minute = parseInt(match[5], 10);
    const second = parseInt(match[6], 10);
    return new Date(year, month, day, hour, minute, second).getTime();
  }
  
  // if regex fails, let the browser try its best
  const fallback = Date.parse(dateStr);
  return isNaN(fallback) ? null : fallback;
};

// We need a clean date string for the CSV export
const formatExportDate = (timestamp: number): string => {
  const d = new Date(timestamp);
  const pad = (n: number) => n.toString().padStart(2, '0');
  // ISO Format YYYY-MM-DD HH:mm:ss
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

// Handle potential comma decimals from European locales
const parseNumber = (val: string): number => {
  if (!val || val.trim() === '') return NaN;
  const cleaned = val.trim().replace(',', '.'); 
  return Number(cleaned);
};

interface ColumnMapping {
  name: string;
  index: number;
}

export const parseCSV = async (file: File): Promise<ParsedDataset> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) {
        reject(new Error("File is empty"));
        return;
      }

      // Split by newline, handle Windows/Unix styles
      const allLines = text.split(/\r\n|\n/).filter(l => l.trim().length > 0);
      if (allLines.length === 0) {
        reject(new Error("No data found in file"));
        return;
      }

      let subHeaderIndex = -1;
      let delimiter = ',';

      // Quick scan to detect delimiter (semicolon vs comma) and if it's a TCMS log with subheaders
      for (let i = 0; i < Math.min(20, allLines.length); i++) {
        if (allLines[i].includes('Raw Value')) {
          subHeaderIndex = i;
        }
        const line = allLines[i];
        const commaCount = (line.match(/,/g) || []).length;
        const semiCount = (line.match(/;/g) || []).length;
        delimiter = semiCount > commaCount ? ';' : ',';
        if (subHeaderIndex !== -1) break;
      }

      let columnMappings: ColumnMapping[] = [];
      let dataStartIndex = 0;
      let headers: string[] = [];

      if (subHeaderIndex > 0) {
        // --- Complex TCMS Logic ---
        // These logs are messy: Main header on line N, sub-header (units/types) on line N+1
        const mainHeaderLine = allLines[subHeaderIndex - 1];
        const subHeaderLine = allLines[subHeaderIndex];
        const splitLine = (l: string, d: string) => l.split(d).map(c => c.trim().replace(/^"|"$/g, ''));

        const mainColsRaw = splitLine(mainHeaderLine, delimiter);
        const subCols = splitLine(subHeaderLine, delimiter);
        
        const mainColsFilled: string[] = [];
        let lastMain = "Unknown";
        const loopLen = Math.max(mainColsRaw.length, subCols.length);

        // Fill merged cells (e.g., "Motor 1" might span 3 cols in Excel)
        for (let i = 0; i < loopLen; i++) {
          const val = mainColsRaw[i];
          if (val && val.length > 0) lastMain = val;
          mainColsFilled.push(lastMain);
        }

        for (let i = 0; i < loopLen; i++) {
          const main = mainColsFilled[i] || "";
          const sub = subCols[i] || "";
          // flexible regex for time columns
          const isTime = /date|time|tarih|zaman/i.test(main);
          const isRawValue = sub === 'Raw Value';

          // We usually only care about the 'Raw Value' column or the timestamp
          if (isRawValue || (isTime && (!sub || sub === ''))) {
            let finalName = main;
            let count = 1;
            // prevent duplicate column names
            while (columnMappings.find(m => m.name === finalName)) {
              finalName = `${main}_${count++}`;
            }
            columnMappings.push({ name: finalName, index: i });
          }
        }
        dataStartIndex = subHeaderIndex + 1;
      } else {
        // --- Standard CSV Logic ---
        // Just grab the first row as headers
        const line = allLines[0];
        const rawHeaders = line.split(delimiter).map(h => h.trim().replace(/^"|"$/g, ''));
        rawHeaders.forEach((h, i) => {
           let finalName = h || `Column_${i}`;
           let count = 1;
           while (columnMappings.find(m => m.name === finalName)) {
             finalName = `${h || `Column_${i}`}_${count++}`;
           }
           columnMappings.push({ name: finalName, index: i });
        });
        dataStartIndex = 1;
      }

      headers = columnMappings.map(m => m.name);
      const parsedData: DataPoint[] = [];
      const timeColName = headers.find(h => /date|time|tarih|zaman/i.test(h)) || 'Time';

      // Parsing the actual rows
      for (let i = dataStartIndex; i < allLines.length; i++) {
        const line = allLines[i];
        if (!line.trim()) continue;

        const values = line.split(delimiter);
        const point: DataPoint = {};
        let hasData = false;

        columnMappings.forEach(mapping => {
           if (mapping.index < values.length) {
             let val = values[mapping.index].trim();
             if (mapping.name === timeColName) {
               const ts = parseCustomDate(val);
               point[mapping.name] = ts !== null ? ts : val;
               hasData = true;
             } else {
               const num = parseNumber(val);
               point[mapping.name] = isNaN(num) ? val : num;
               if (!isNaN(num)) hasData = true;
             }
           }
        });

        if (hasData) parsedData.push(point);
      }

      // Sort just to be safe, sometimes logs are out of order
      if (timeColName) {
        parsedData.sort((a, b) => {
          const valA = a[timeColName];
          const valB = b[timeColName];
          if (typeof valA === 'number' && typeof valB === 'number') return valA - valB;
          return 0;
        });
      }

      resolve({
        filename: file.name,
        data: parsedData,
        columns: headers,
        rowCount: parsedData.length
      });
    };

    reader.onerror = () => reject(new Error(`Could not read file: ${file.name}`));
    reader.readAsText(file);
  });
};

export const mergeDatasets = (datasets: ParsedDataset[]): ParsedDataset | null => {
  if (datasets.length === 0) return null;
  if (datasets.length === 1) return datasets[0];

  // Simply stack the data arrays
  let combinedData = datasets.flatMap(d => d.data);
  const allHeaders = Array.from(new Set(datasets.flatMap(d => d.columns)));
  
  const timeColName = allHeaders.find(h => /date|time|tarih|zaman/i.test(h));

  // Global Sort needed after merging multiple files
  if (timeColName) {
    combinedData.sort((a, b) => {
      const valA = a[timeColName];
      const valB = b[timeColName];
      if (typeof valA === 'number' && typeof valB === 'number') return valA - valB;
      return 0;
    });
  }

  return {
    filename: `Consolidated_Dataset_${datasets.length}_Files`,
    data: combinedData,
    columns: allHeaders,
    rowCount: combinedData.length
  };
};

export const exportToCSV = (dataset: ParsedDataset) => {
  if (!dataset || dataset.data.length === 0) return;

  const delimiter = ';';
  const headers = dataset.columns;
  const timeColName = headers.find(h => /date|time|tarih|zaman/i.test(h));

  const csvRows = [
    headers.join(delimiter),
    ...dataset.data.map(row => {
      return headers.map(header => {
        let val = row[header];
        // Ensure dates look nice in Excel
        if (header === timeColName && typeof val === 'number') {
          return `"${formatExportDate(val)}"`;
        }
        // Escape quotes
        if (typeof val === 'string' && (val.includes(delimiter) || val.includes('"'))) {
          return `"${val.replace(/"/g, '""')}"`;
        }
        return val !== undefined && val !== null ? val : '';
      }).join(delimiter);
    })
  ];

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${dataset.filename}_Export.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};