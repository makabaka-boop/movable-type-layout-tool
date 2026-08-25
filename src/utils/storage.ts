import { Scheme, SchemeStore, PlacedBlock, LayoutSettings, ProjectState } from '../types';

const SCHEMES_KEY = 'movable-type-schemes';
const LEGACY_KEY = 'movable-type-project';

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

const generateId = (): string => {
  return `scheme-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

const createDefaultScheme = (): Scheme => ({
  id: generateId(),
  name: '默认方案',
  placedBlocks: [],
  layout: { ...defaultLayout },
  updatedAt: Date.now(),
  createdAt: Date.now(),
});

const migrateLegacyData = (): SchemeStore | null => {
  const legacyData = localStorage.getItem(LEGACY_KEY);
  if (!legacyData) return null;

  try {
    const parsed = JSON.parse(legacyData) as ProjectState;
    const now = Date.now();
    const scheme: Scheme = {
      id: generateId(),
      name: parsed.name || '默认方案',
      placedBlocks: parsed.placedBlocks || [],
      layout: parsed.layout || { ...defaultLayout },
      updatedAt: parsed.savedAt || now,
      createdAt: parsed.savedAt || now,
    };

    const store: SchemeStore = {
      schemes: [scheme],
      currentSchemeId: scheme.id,
      lastActiveSchemeId: scheme.id,
    };

    localStorage.setItem(SCHEMES_KEY, JSON.stringify(store));
    localStorage.removeItem(LEGACY_KEY);
    return store;
  } catch {
    return null;
  }
};

export const loadSchemeStore = (): SchemeStore => {
  const data = localStorage.getItem(SCHEMES_KEY);
  if (data) {
    try {
      const store = JSON.parse(data) as SchemeStore;
      if (store.schemes && store.schemes.length > 0) {
        return store;
      }
    } catch {
    }
  }

  const migrated = migrateLegacyData();
  if (migrated) return migrated;

  const defaultScheme = createDefaultScheme();
  const store: SchemeStore = {
    schemes: [defaultScheme],
    currentSchemeId: defaultScheme.id,
    lastActiveSchemeId: defaultScheme.id,
  };
  saveSchemeStore(store);
  return store;
};

export const saveSchemeStore = (store: SchemeStore): void => {
  localStorage.setItem(SCHEMES_KEY, JSON.stringify(store));
};

export const saveProject = (state: Omit<ProjectState, 'savedAt'>): void => {
  const fullState: ProjectState = {
    ...state,
    savedAt: Date.now(),
  };
  localStorage.setItem(LEGACY_KEY, JSON.stringify(fullState));
};

export const loadProject = (): ProjectState | null => {
  const data = localStorage.getItem(LEGACY_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export const createScheme = (store: SchemeStore, name?: string): SchemeStore => {
  const newScheme: Scheme = {
    id: generateId(),
    name: name || `方案 ${store.schemes.length + 1}`,
    placedBlocks: [],
    layout: { ...defaultLayout },
    updatedAt: Date.now(),
    createdAt: Date.now(),
  };

  const newStore: SchemeStore = {
    ...store,
    schemes: [...store.schemes, newScheme],
    currentSchemeId: newScheme.id,
    lastActiveSchemeId: store.currentSchemeId || newScheme.id,
  };

  saveSchemeStore(newStore);
  return newStore;
};

export const duplicateScheme = (store: SchemeStore, schemeId: string): SchemeStore | null => {
  const source = store.schemes.find(s => s.id === schemeId);
  if (!source) return null;

  const now = Date.now();
  const duplicate: Scheme = {
    id: generateId(),
    name: `${source.name} 副本`,
    placedBlocks: JSON.parse(JSON.stringify(source.placedBlocks)),
    layout: { ...source.layout },
    updatedAt: now,
    createdAt: now,
  };

  const newStore: SchemeStore = {
    ...store,
    schemes: [...store.schemes, duplicate],
    currentSchemeId: duplicate.id,
    lastActiveSchemeId: store.currentSchemeId,
  };

  saveSchemeStore(newStore);
  return newStore;
};

export const renameScheme = (store: SchemeStore, schemeId: string, name: string): SchemeStore | null => {
  const newSchemes = store.schemes.map(s =>
    s.id === schemeId ? { ...s, name, updatedAt: Date.now() } : s
  );

  const newStore = { ...store, schemes: newSchemes };
  saveSchemeStore(newStore);
  return newStore;
};

export const deleteScheme = (store: SchemeStore, schemeId: string): SchemeStore | null => {
  if (store.schemes.length <= 1) return null;

  const newSchemes = store.schemes.filter(s => s.id !== schemeId);
  let newCurrentId = store.currentSchemeId;
  let newLastActiveId = store.lastActiveSchemeId;

  if (store.currentSchemeId === schemeId) {
    newCurrentId = newSchemes[0].id;
  }
  if (store.lastActiveSchemeId === schemeId) {
    newLastActiveId = newSchemes[0].id;
  }

  const newStore: SchemeStore = {
    schemes: newSchemes,
    currentSchemeId: newCurrentId,
    lastActiveSchemeId: newLastActiveId,
  };

  saveSchemeStore(newStore);
  return newStore;
};

export const switchScheme = (store: SchemeStore, schemeId: string): SchemeStore | null => {
  if (!store.schemes.find(s => s.id === schemeId)) return null;

  const newStore: SchemeStore = {
    ...store,
    currentSchemeId: schemeId,
  };

  saveSchemeStore(newStore);
  return newStore;
};

export const updateCurrentScheme = (
  store: SchemeStore,
  updates: Partial<Pick<Scheme, 'placedBlocks' | 'layout' | 'name'>>
): SchemeStore => {
  if (!store.currentSchemeId) return store;

  const newSchemes = store.schemes.map(s =>
    s.id === store.currentSchemeId
      ? { ...s, ...updates, updatedAt: Date.now() }
      : s
  );

  const newStore = { ...store, schemes: newSchemes };
  saveSchemeStore(newStore);
  return newStore;
};

export const restoreLastActive = (store: SchemeStore): SchemeStore | null => {
  if (!store.lastActiveSchemeId || store.lastActiveSchemeId === store.currentSchemeId) {
    return null;
  }
  if (!store.schemes.find(s => s.id === store.lastActiveSchemeId)) return null;

  const newStore: SchemeStore = {
    ...store,
    currentSchemeId: store.lastActiveSchemeId,
  };

  saveSchemeStore(newStore);
  return newStore;
};

export const getCurrentScheme = (store: SchemeStore): Scheme | null => {
  if (!store.currentSchemeId) return null;
  return store.schemes.find(s => s.id === store.currentSchemeId) || null;
};

export const exportSchemeToJSON = (scheme: Scheme): string => {
  const data = {
    id: scheme.id,
    name: scheme.name,
    blocks: scheme.placedBlocks,
    layout: scheme.layout,
    exportedAt: new Date().toISOString(),
    createdAt: scheme.createdAt,
    updatedAt: scheme.updatedAt,
  };
  return JSON.stringify(data, null, 2);
};

export const exportToJSON = (placedBlocks: PlacedBlock[], layout: LayoutSettings): string => {
  const data = {
    blocks: placedBlocks,
    layout,
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
};

export const importSchemeFromJSON = (jsonString: string): Scheme | null => {
  try {
    const data = JSON.parse(jsonString);
    if (!data.blocks || !data.layout) return null;

    const now = Date.now();
    return {
      id: generateId(),
      name: data.name || '导入方案',
      placedBlocks: data.blocks,
      layout: data.layout,
      updatedAt: now,
      createdAt: now,
    };
  } catch {
    return null;
  }
};

export const addImportedScheme = (store: SchemeStore, scheme: Scheme): SchemeStore => {
  const newStore: SchemeStore = {
    ...store,
    schemes: [...store.schemes, scheme],
    currentSchemeId: scheme.id,
    lastActiveSchemeId: store.currentSchemeId,
  };
  saveSchemeStore(newStore);
  return newStore;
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

export const formatTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
