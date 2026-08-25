import React, { useState, useEffect } from 'react';
import CharTray from './components/CharTray';
import LayoutArea from './components/LayoutArea';
import ControlPanel from './components/ControlPanel';
import { charBlocks } from './data/characters';
import { PlacedBlock, LayoutSettings, CharBlock } from './types';
import { saveProject, loadProject, defaultLayout, exportToJSON, downloadJSON, downloadSVG, downloadPNG } from './utils/storage';
import { calculateStats } from './utils/stats';
import './App.css';

const App: React.FC = () => {
  const [placedBlocks, setPlacedBlocks] = useState<PlacedBlock[]>([]);
  const [layout, setLayout] = useState<LayoutSettings>(defaultLayout);
  const [draggingBlockId, setDraggingBlockId] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadProject();
    if (saved) {
      setPlacedBlocks(saved.placedBlocks);
      setLayout(saved.layout);
    }
  }, []);

  useEffect(() => {
    saveProject({
      placedBlocks,
      layout,
      name: '当前项目',
    });
  }, [placedBlocks, layout]);

  const snapToGrid = (x: number, y: number) => {
    const colWidth = (layout.pageWidth - (layout.columns - 1) * layout.columnGap) / layout.columns;
    let column = 0;
    let currentX = 0;
    
    for (let i = 0; i < layout.columns; i++) {
      currentX = i * (colWidth + layout.columnGap);
      if (x < currentX + colWidth) {
        column = i;
        break;
      }
    }

    const snapX = currentX + colWidth / 2;
    const gridSize = layout.charSize + layout.lineGap;
    const snapY = Math.round(y / gridSize) * gridSize + layout.charSize / 2 + 10;

    return {
      x: Math.max(layout.charSize, Math.min(layout.pageWidth - layout.charSize, snapX)),
      y: Math.max(layout.charSize, Math.min(layout.pageHeight - layout.charSize, snapY)),
      column,
    };
  };

  const handleDrop = (x: number, y: number, block: CharBlock | string) => {
    if (typeof block === 'string') {
      if (block === 'empty') {
        const pos = snapToGrid(x, y);
        const newBlock: PlacedBlock = {
          id: `empty-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          char: '',
          radical: '空白',
          frequency: 0,
          wearLevel: 0,
          fontSize: layout.charSize,
          x: pos.x,
          y: pos.y,
          column: pos.column,
          isEmpty: true,
        };
        setPlacedBlocks(prev => [...prev, newBlock]);
      } else if (draggingBlockId) {
        const pos = snapToGrid(x, y);
        setPlacedBlocks(prev => prev.map(b => 
          b.id === draggingBlockId 
            ? { ...b, x: pos.x, y: pos.y, column: pos.column }
            : b
        ));
        setDraggingBlockId(null);
      }
    } else {
      const pos = snapToGrid(x, y);
      const newBlock: PlacedBlock = {
        ...block,
        id: `placed-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        x: pos.x,
        y: pos.y,
        column: pos.column,
      };
      setPlacedBlocks(prev => [...prev, newBlock]);
    }
  };

  const handleRemoveBlock = (blockId: string) => {
    setPlacedBlocks(prev => prev.filter(b => b.id !== blockId));
  };

  const handleClear = () => {
    if (window.confirm('确定要清空所有字块吗？')) {
      setPlacedBlocks([]);
    }
  };

  const stats = calculateStats(placedBlocks, layout, charBlocks.map(b => b.char));

  const getSVGElement = (): SVGSVGElement | null => {
    return document.querySelector('.layout-svg') as SVGSVGElement;
  };

  const handleExportSVG = () => {
    const svg = getSVGElement();
    if (svg) {
      downloadSVG(svg, `活字排版_${new Date().toISOString().slice(0, 10)}.svg`);
    }
  };

  const handleExportPNG = () => {
    const svg = getSVGElement();
    if (svg) {
      downloadPNG(svg, `活字排版_${new Date().toISOString().slice(0, 10)}.png`);
    }
  };

  const handleExportJSON = () => {
    const content = exportToJSON(placedBlocks, layout);
    downloadJSON(content, `活字排版_${new Date().toISOString().slice(0, 10)}.json`);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>木活字拣字与版心拼排练习工具</h1>
        <p className="subtitle">拖拽字块到版心区域 | 拖拽已放置字块可移动 | 双击字块可移除</p>
      </header>

      <div className="main-content">
        <aside className="left-panel">
          <CharTray
            blocks={charBlocks}
            onDragStart={() => setIsNewBlock(true)}
          />
        </aside>

        <main className="center-panel">
          <LayoutArea
            placedBlocks={placedBlocks}
            layout={layout}
            onDrop={handleDrop}
            onRemoveBlock={handleRemoveBlock}
            onDragOver={(e) => e.preventDefault()}
            onBlockDragStart={(id) => setDraggingBlockId(id)}
            onDropEmpty={(x, y) => handleDrop(x, y, 'empty')}
          />
        </main>

        <aside className="right-panel">
          <ControlPanel
            layout={layout}
            onLayoutChange={setLayout}
            stats={stats}
            onExportSVG={handleExportSVG}
            onExportPNG={handleExportPNG}
            onExportJSON={handleExportJSON}
            onClear={handleClear}
          />
        </aside>
      </div>
    </div>
  );
};

export default App;
