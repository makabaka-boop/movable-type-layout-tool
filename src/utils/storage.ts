import { ProjectState, LayoutProject, ProjectStore, LayoutSettings } from '../types';

const LEGACY_STORAGE_KEY = 'movable-type-project';
const STORE_KEY = 'movable-type-projects';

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

export const generateProjectId = (): string =>
  `project-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export const createProject = (
  name: string,
  placedBlocks: LayoutProject['placedBlocks'] = [],
  layout: LayoutSettings = defaultLayout
): LayoutProject => {
  const now = Date.now();
  return {
    id: generateProjectId(),
    name,
    placedBlocks,
    layout: { ...layout },
    createdAt: now,
    updatedAt: now,
  };
};

// 兼容旧版本单方案数据：迁移为多方案存储结构
const migrateLegacyProject = (): ProjectStore | null => {
  const data = localStorage.getItem(LEGACY_STORAGE_KEY);
  if (!data) return null;
  try {
    const legacy: ProjectState = JSON.parse(data);
    const project = createProject(
      legacy.name || '默认方案',
      Array.isArray(legacy.placedBlocks) ? legacy.placedBlocks : [],
      { ...defaultLayout, ...legacy.layout }
    );
    if (legacy.savedAt) {
      project.updatedAt = legacy.savedAt;
    }
    return { projects: [project], activeProjectId: project.id };
  } catch {
    return null;
  }
};

export const loadStore = (): ProjectStore => {
  const data = localStorage.getItem(STORE_KEY);
  if (data) {
    try {
      const store: ProjectStore = JSON.parse(data);
      if (
        Array.isArray(store.projects) &&
        store.projects.length > 0 &&
        store.projects.some(p => p.id === store.activeProjectId)
      ) {
        return store;
      }
    } catch {
      // 数据损坏时走初始化逻辑
    }
  }
  const migrated = migrateLegacyProject();
  if (migrated) return migrated;
  const project = createProject('方案 1');
  return { projects: [project], activeProjectId: project.id };
};

export const saveStore = (store: ProjectStore): void => {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
};

export const exportToJSON = (project: LayoutProject): string => {
  const data = {
    name: project.name,
    blocks: project.placedBlocks,
    layout: project.layout,
    updatedAt: project.updatedAt,
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
};

// 从导出的 JSON 内容恢复为一个新方案
export const importFromJSON = (content: string): LayoutProject | null => {
  try {
    const data = JSON.parse(content);
    const blocks = data.blocks ?? data.placedBlocks;
    if (!Array.isArray(blocks) || !data.layout) return null;
    const project = createProject(
      typeof data.name === 'string' && data.name ? `${data.name}（导入）` : '导入方案',
      blocks,
      { ...defaultLayout, ...data.layout }
    );
    return project;
  } catch {
    return null;
  }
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
