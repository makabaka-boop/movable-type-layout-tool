import { ProjectState, PlacedBlock, LayoutSettings } from '../types';

const STORAGE_KEY = 'movable-type-project';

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

export const saveProject = (state: Omit<ProjectState, 'savedAt'>): void => {
  const fullState: ProjectState = {
    ...state,
    savedAt: Date.now(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fullState));
};

export const loadProject = (): ProjectState | null => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export const exportToJSON = (placedBlocks: PlacedBlock[], layout: LayoutSettings): string => {
  const data = {
    blocks: placedBlocks,
    layout,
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
