import { ProjectState, PlacedBlock, LayoutSettings, Scheme, SchemeStore } from '../types';

// 新版多方案存储 key
const SCHEMES_KEY = 'movable-type-schemes';
// 旧版单方案存储 key（用于迁移）
const LEGACY_KEY = 'movable-type-project';
const STORE_VERSION = 1;

export const defaultLayout: LayoutSettings = {
  vertical: true,
  columns: 2,
  columnGap: 20,
  lineGap: 8,
  showColumnLine: true,
  pageWidth: 600,
  pageHeight: 800,
  charSize: 24,
};

const genId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export const createScheme = (
  name: string,
  placedBlocks: PlacedBlock[] = [],
  layout: LayoutSettings = defaultLayout
): Scheme => {
  const now = Date.now();
  return {
    id: genId('scheme'),
    name,
    placedBlocks,
    layout,
    createdAt: now,
    updatedAt: now,
  };
};

// 读取旧版单方案数据（仅迁移用）
const loadLegacyProject = (): ProjectState | null => {
  const data = localStorage.getItem(LEGACY_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

// 持久化整个方案存储
export const saveSchemeStore = (store: SchemeStore): void => {
  localStorage.setItem(SCHEMES_KEY, JSON.stringify(store));
};

// 加载方案存储；不存在时尝试从旧版数据迁移，仍无则创建默认方案
export const loadSchemeStore = (): SchemeStore => {
  const data = localStorage.getItem(SCHEMES_KEY);
  if (data) {
    try {
      const parsed = JSON.parse(data) as SchemeStore;
      if (parsed.schemes && parsed.schemes.length > 0) {
        // 保证 currentSchemeId 有效
        if (!parsed.schemes.some(s => s.id === parsed.currentSchemeId)) {
          parsed.currentSchemeId = parsed.schemes[0].id;
        }
        return parsed;
      }
    } catch {
      // 落到迁移/默认逻辑
    }
  }

  // 尝试迁移旧版单方案数据
  const legacy = loadLegacyProject();
  if (legacy) {
    const scheme = createScheme(
      legacy.name || '方案一',
      legacy.placedBlocks || [],
      legacy.layout || defaultLayout
    );
    if (legacy.savedAt) {
      scheme.createdAt = legacy.savedAt;
      scheme.updatedAt = legacy.savedAt;
    }
    const store: SchemeStore = {
      version: STORE_VERSION,
      schemes: [scheme],
      currentSchemeId: scheme.id,
    };
    saveSchemeStore(store);
    // 迁移完成后移除旧数据，避免重复迁移
    localStorage.removeItem(LEGACY_KEY);
    return store;
  }

  // 全新用户：创建默认方案
  const scheme = createScheme('方案一');
  const store: SchemeStore = {
    version: STORE_VERSION,
    schemes: [scheme],
    currentSchemeId: scheme.id,
  };
  saveSchemeStore(store);
  return store;
};

export const exportToJSON = (placedBlocks: PlacedBlock[], layout: LayoutSettings, name?: string): string => {
  const data = {
    name,
    blocks: placedBlocks,
    layout,
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
};

// 导出全部方案，便于备份/迁移
export const exportSchemeStoreJSON = (store: SchemeStore): string => {
  return JSON.stringify(store, null, 2);
};

// 从导入的 JSON 解析出方案数组（兼容单方案导出与整库导出两种格式）
export const parseImportedSchemes = (json: string): Scheme[] => {
  const parsed = JSON.parse(json);
  // 整库格式
  if (parsed && Array.isArray(parsed.schemes)) {
    return (parsed.schemes as Scheme[]).map(s => ({
      ...s,
      id: genId('scheme'),
    }));
  }
  // 单方案导出格式（blocks + layout）
  if (parsed && Array.isArray(parsed.blocks) && parsed.layout) {
    return [createScheme(parsed.name || '导入方案', parsed.blocks, parsed.layout)];
  }
  throw new Error('无法识别的方案 JSON 格式');
};

export const downloadJSON = (content: string, filename: string): void => {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const downloadSVG = (svgElement: SVGSVGElement, filename: string): void => {
  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(svgElement);
  const blob = new Blob([svgString], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const downloadPNG = (svgElement: SVGSVGElement, filename: string): void => {
  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(svgElement);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const img = new Image();

  canvas.width = svgElement.viewBox.baseVal.width || 800;
  canvas.height = svgElement.viewBox.baseVal.height || 1000;

  img.onload = () => {
    if (ctx) {
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
    }
  };

  img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgString)));
};
