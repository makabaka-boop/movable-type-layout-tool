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

export interface Scheme {
  id: string;
  name: string;
  placedBlocks: PlacedBlock[];
  layout: LayoutSettings;
  updatedAt: number;
  createdAt: number;
}

export interface SchemeStore {
  schemes: Scheme[];
  currentSchemeId: string | null;
  lastActiveSchemeId: string | null;
}

export interface ProjectState {
  placedBlocks: PlacedBlock[];
  layout: LayoutSettings;
  name: string;
  savedAt: number;
}

export interface Stats {
  totalChars: number;
  usedChars: number;
  emptySpaces: number;
  missingChars: string[];
  heatmap: number[][];
}
