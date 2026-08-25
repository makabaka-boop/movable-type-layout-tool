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

// 旧版单方案数据结构，仅用于兼容迁移
export interface ProjectState {
  placedBlocks: PlacedBlock[];
  layout: LayoutSettings;
  name: string;
  savedAt: number;
}

// 单个排版方案
export interface Scheme {
  id: string;
  name: string;
  placedBlocks: PlacedBlock[];
  layout: LayoutSettings;
  createdAt: number;
  updatedAt: number;
}

// 全部方案的存储容器
export interface SchemeStore {
  version: number;
  schemes: Scheme[];
  currentSchemeId: string;
}

export interface Stats {
  totalChars: number;
  usedChars: number;
  emptySpaces: number;
  missingChars: string[];
  heatmap: number[][];
}
