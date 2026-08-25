import { PlacedBlock, LayoutSettings, Stats } from '../types';

export const calculateStats = (
  placedBlocks: PlacedBlock[],
  layout: LayoutSettings,
  allChars: string[]
): Stats => {
  const gridCols = layout.columns;
  const charsPerCol = Math.floor(layout.pageHeight / (layout.charSize + layout.lineGap));
  const totalPositions = gridCols * charsPerCol;

  const usedPositions = placedBlocks.length;
  const emptySpaces = totalPositions - usedPositions;

  const usedCharSet = new Set(placedBlocks.map(b => b.char));
  const missingChars = allChars.filter(c => !usedCharSet.has(c)).slice(0, 10);

  const heatmapSize = 10;
  const heatmap: number[][] = Array(heatmapSize).fill(null).map(() => Array(heatmapSize).fill(0));

  placedBlocks.forEach(block => {
    const hx = Math.floor((block.x / layout.pageWidth) * heatmapSize);
    const hy = Math.floor((block.y / layout.pageHeight) * heatmapSize);
    if (hx >= 0 && hx < heatmapSize && hy >= 0 && hy < heatmapSize) {
      heatmap[hy][hx]++;
    }
  });

  return {
    totalChars: allChars.length,
    usedChars: usedPositions,
    emptySpaces: Math.max(0, emptySpaces),
    missingChars,
    heatmap,
  };
};
