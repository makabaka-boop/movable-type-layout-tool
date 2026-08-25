import { Scheme, SchemeStore, ProjectState, PlacedBlock, LayoutSettings } from '../types';

const SCHEMES_KEY = 'movable-type-schemes';
const LEGACY_KEY = 'movable-type-project';
const STORE_VERSION = 2;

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

export const generateId = (): string => {
  return `scheme-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export const createScheme = (
  name: string,
  placedBlocks: PlacedBlock[] = [],
  layout: LayoutSettings = defaultLayout
): Scheme => {
  const now = Date.now();
  return {
    id: generateId(),
    name,
    placedBlocks: JSON.parse(JSON.stringify(placedBlocks)),
    layout: { ...defaultLayout, ...layout },
    createdAt: now,
    updatedAt: now,
  };
};

export const duplicateScheme = (source: Scheme): Scheme => {
  const now = Date.now();
  return {
    id: generateId(),
    name: `${source.name} 副本`,
    placedBlocks: JSON.parse(JSON.stringify(source.placedBlocks)),
    layout: { ...source.layout },
    createdAt: now,
    updatedAt: now,
  };
};

export const getNextSchemeName = (schemes: Scheme[]): string => {
  const names = new Set(schemes.map(s => s.name));
  let index = schemes.length + 1;
  while (names.has(`方案${index}`)) {
    index++;
  }
  return `方案${index}`;
};

const normalizeLayout = (layout: Partial<LayoutSettings> | undefined): LayoutSettings => {
  return { ...defaultLayout, ...(layout || {}) };
};

const normalizeScheme = (raw: unknown): Scheme | null => {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<Scheme>;
  if (!Array.isArray(data.placedBlocks)) return null;
  const now = Date.now();
  return {
    id: typeof data.id === 'string' && data.id ? data.id : generateId(),
    name: typeof data.name === 'string' && data.name.trim() ? data.name : '未命名方案',
    placedBlocks: data.placedBlocks as PlacedBlock[],
    layout: normalizeLayout(data.layout),
    createdAt: typeof data.createdAt === 'number' ? data.createdAt : now,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : now,
  };
};

const normalizeStore = (raw: unknown): SchemeStore | null => {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<SchemeStore>;
  if (!Array.isArray(data.schemes)) return null;
  const schemes = data.schemes
    .map(normalizeScheme)
    .filter((s): s is Scheme => s !== null);
  if (schemes.length === 0) return null;
  const activeSchemeId =
    typeof data.activeSchemeId === 'string' &&
    schemes.some(s => s.id === data.activeSchemeId)
      ? data.activeSchemeId
      : schemes[0].id;
  return {
    version: STORE_VERSION,
    schemes,
    activeSchemeId,
  };
};

const migrateLegacyStore = (): SchemeStore | null => {
  const data = localStorage.getItem(LEGACY_KEY);
  if (!data) return null;
  try {
    const old = JSON.parse(data) as ProjectState;
    if (!old || !Array.isArray(old.placedBlocks)) return null;
    const scheme = createScheme(
      old.name && old.name !== '当前项目' ? old.name : '默认方案',
      old.placedBlocks,
      normalizeLayout(old.layout)
    );
    if (typeof old.savedAt === 'number') {
      scheme.createdAt = old.savedAt;
      scheme.updatedAt = old.savedAt;
    }
    const store: SchemeStore = {
      version: STORE_VERSION,
      schemes: [scheme],
      activeSchemeId: scheme.id,
    };
    saveSchemeStore(store);
    return store;
  } catch {
    return null;
  }
};

export const loadSchemeStore = (): SchemeStore => {
  const raw = localStorage.getItem(SCHEMES_KEY);
  if (raw) {
    try {
      const store = normalizeStore(JSON.parse(raw));
      if (store) return store;
    } catch {
      // fall through to legacy migration
    }
  }

  const migrated = migrateLegacyStore();
  if (migrated) return migrated;

  const scheme = createScheme('方案一');
  const store: SchemeStore = {
    version: STORE_VERSION,
    schemes: [scheme],
    activeSchemeId: scheme.id,
  };
  saveSchemeStore(store);
  return store;
};

export const saveSchemeStore = (store: Omit<SchemeStore, 'version'>): void => {
  try {
    const fullStore: SchemeStore = { version: STORE_VERSION, ...store };
    localStorage.setItem(SCHEMES_KEY, JSON.stringify(fullStore));
  } catch {
    // storage full or unavailable; fail silently to keep editing usable
  }
};

export interface ImportedSchemeData {
  name: string;
  placedBlocks: PlacedBlock[];
  layout: LayoutSettings;
}

export const parseSchemeJSON = (text: string): ImportedSchemeData => {
  const data = JSON.parse(text);
  if (data && data.scheme && Array.isArray(data.scheme.placedBlocks)) {
    return {
      name: typeof data.scheme.name === 'string' && data.scheme.name.trim()
        ? data.scheme.name
        : '导入的方案',
      placedBlocks: data.scheme.placedBlocks as PlacedBlock[],
      layout: normalizeLayout(data.scheme.layout),
    };
  }
  if (data && Array.isArray(data.blocks)) {
    return {
      name: '导入的方案',
      placedBlocks: data.blocks as PlacedBlock[],
      layout: normalizeLayout(data.layout),
    };
  }
  throw new Error('无法识别的方案文件格式');
};

export const exportSchemeToJSON = (scheme: Scheme): string => {
  const data = {
    app: 'movable-type-layout-tool',
    format: 'scheme',
    version: STORE_VERSION,
    scheme: {
      name: scheme.name,
      placedBlocks: scheme.placedBlocks,
      layout: scheme.layout,
    },
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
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
