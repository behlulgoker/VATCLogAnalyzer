
export interface DataPoint {
  [key: string]: number | string;
}

export interface ParsedDataset {
  filename: string;
  data: DataPoint[];
  columns: string[];
  rowCount: number;
}

export interface ReferenceLineData {
  id: string;
  x: number | string;
  label: string;
  color: string;
}

export interface ThemeContextType {
  isDark: boolean;
  toggleTheme: () => void;
}

export enum FileStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export type FilterOperator = '>' | '<' | '=' | 'range';

export interface DataFilter {
  id: string;
  column: string;
  operator: FilterOperator;
  value1: number;
  value2?: number; // Only for 'range'
}

export interface ColumnStats {
  min: number;
  max: number;
  avg: number;
  count: number;
}
