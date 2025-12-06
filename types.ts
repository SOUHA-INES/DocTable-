export enum ProcessingStatus {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  PROCESSING = 'PROCESSING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export interface TableData {
  title: string;
  headers: string[];
  rows: string[][];
  sourceFileName?: string;
}

export interface ExtractionResult {
  tables: TableData[];
}

export interface FileWithPreview extends File {
  preview?: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  name: string; // Display name based on original files
  fileCount: number;
  data: ExtractionResult;
}