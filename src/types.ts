export interface CharBlock {
  id: string;
  char: string;
  radical: string;
  frequency: number;
  wearLevel: number;
  fontSize: number;
}

export interface PlacedBlock extends CharBlock {
  x: number;
  y: number;
  column: number;
  isEmpty?: boolean;
}

export interface LayoutSettings {
  vertical: boolean;
  columns: number;
  columnGap: number;
  lineGap: number;
  showColumnLine: boolean;
  pageWidth: number;
  pageHeight: number;
  charSize: number;
}

export interface ProjectState {
  placedBlocks: PlacedBlock[];
  layout: LayoutSettings;
  name: string;
  savedAt: number;
}

export interface LayoutProject {
  id: string;
  name: string;
  placedBlocks: PlacedBlock[];
  layout: LayoutSettings;
  createdAt: number;
  updatedAt: number;
}

export interface ProjectStore {
  projects: LayoutProject[];
  activeProjectId: string;
}

export interface Stats {
  totalChars: number;
  usedChars: number;
  emptySpaces: number;
  missingChars: string[];
  heatmap: number[][];
}
