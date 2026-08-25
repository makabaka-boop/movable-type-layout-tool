import React, { useState, useEffect, useCallback } from 'react';
import CharTray from './components/CharTray';
import LayoutArea from './components/LayoutArea';
import ControlPanel from './components/ControlPanel';
import SchemeManager from './components/SchemeManager';
import { charBlocks } from './data/characters';
import { PlacedBlock, LayoutSettings, CharBlock, Scheme } from './types';
import {
  loadSchemeStore,
  saveSchemeStore,
  createScheme,
  defaultLayout,
  exportToJSON,
  downloadJSON,
  downloadSVG,
  downloadPNG,
} from './utils/storage';
import { calculateStats } from './utils/stats';
import './App.css';

const App: React.FC = () => {
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [currentSchemeId, setCurrentSchemeId] = useState<string>('');
  const [draggingBlockId, setDraggingBlockId] = useState<string | null>(null);
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // 初始化：加载方案库（含旧数据迁移），恢复最近一次编辑的方案
  useEffect(() => {
    const store = loadSchemeStore();
    setSchemes(store.schemes);
    setCurrentSchemeId(store.currentSchemeId);
    setInitialized(true);
  }, []);

  // 自动保存：方案库或当前方案变化时持久化
  useEffect(() => {
    if (!initialized || schemes.length === 0) return;
    saveSchemeStore({ version: 1, schemes, currentSchemeId });
  }, [schemes, currentSchemeId, initialized]);

  const currentScheme = schemes.find(s => s.id === currentSchemeId);
  const placedBlocks: PlacedBlock[] = currentScheme?.placedBlocks ?? [];
  const layout: LayoutSettings = currentScheme?.layout ?? defaultLayout;

  // 更新当前方案的字块列表，并刷新更新时间
  const mutateBlocks = useCallback(
    (updater: (prev: PlacedBlock[]) => PlacedBlock[]) => {
      setSchemes(prev =>
        prev.map(s =>
          s.id === currentSchemeId
            ? { ...s, placedBlocks: updater(s.placedBlocks), updatedAt: Date.now() }
            : s
        )
      );
    },
    [currentSchemeId]
  );

  // 更新当前方案的版心布局
  const handleLayoutChange = useCallback(
    (newLayout: LayoutSettings) => {
      setSchemes(prev =>
        prev.map(s =>
          s.id === currentSchemeId
            ? { ...s, layout: newLayout, updatedAt: Date.now() }
            : s
        )
      );
    },
    [currentSchemeId]
  );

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
        mutateBlocks(prev => [...prev, newBlock]);
      } else if (draggingBlockId) {
        const pos = snapToGrid(x, y);
        mutateBlocks(prev => prev.map(b =>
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
      mutateBlocks(prev => [...prev, newBlock]);
    }
  };

  const handleRemoveBlock = (blockId: string) => {
    mutateBlocks(prev => prev.filter(b => b.id !== blockId));
  };

  const handleClear = () => {
    if (window.confirm('确定要清空当前方案的所有字块吗？')) {
      mutateBlocks(() => []);
    }
  };

  // ===== 方案管理操作 =====
  const handleCreateScheme = (name: string) => {
    const scheme = createScheme(name);
    setSchemes(prev => [...prev, scheme]);
    setCurrentSchemeId(scheme.id);
  };

  const handleDuplicateScheme = (id: string) => {
    const source = schemes.find(s => s.id === id);
    if (!source) return;
    const copy = createScheme(
      `${source.name} 副本`,
      // 深拷贝字块，避免引用共享
      source.placedBlocks.map(b => ({ ...b })),
      { ...source.layout }
    );
    setSchemes(prev => [...prev, copy]);
    setCurrentSchemeId(copy.id);
  };

  const handleRenameScheme = (id: string, name: string) => {
    setSchemes(prev => prev.map(s =>
      s.id === id ? { ...s, name, updatedAt: Date.now() } : s
    ));
  };

  const handleDeleteScheme = (id: string) => {
    if (schemes.length <= 1) return; // 至少保留一个方案
    const target = schemes.find(s => s.id === id);
    if (!window.confirm(`确定要删除方案「${target?.name ?? ''}」吗？此操作不可恢复。`)) return;
    setSchemes(prev => {
      const remaining = prev.filter(s => s.id !== id);
      if (id === currentSchemeId) {
        // 删除的是当前方案，切到更新时间最新的方案
        const next = [...remaining].sort((a, b) => b.updatedAt - a.updatedAt)[0];
        setCurrentSchemeId(next.id);
      }
      return remaining;
    });
  };

  const handleSwitchScheme = (id: string) => {
    if (id === currentSchemeId) return;
    // 当前方案的编辑已通过自动保存持久化，可安全切换
    setCurrentSchemeId(id);
    setDraggingBlockId(null);
    setIsManagerOpen(false);
  };

  const stats = calculateStats(placedBlocks, layout, charBlocks.map(b => b.char));

  const getSVGElement = (): SVGSVGElement | null => {
    return document.querySelector('.layout-svg') as SVGSVGElement;
  };

  const safeName = (currentScheme?.name ?? '活字排版').replace(/[\\/:*?"<>|]/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);

  const handleExportSVG = () => {
    const svg = getSVGElement();
    if (svg) {
      downloadSVG(svg, `${safeName}_${dateStr}.svg`);
    }
  };

  const handleExportPNG = () => {
    const svg = getSVGElement();
    if (svg) {
      downloadPNG(svg, `${safeName}_${dateStr}.png`);
    }
  };

  const handleExportJSON = () => {
    const content = exportToJSON(placedBlocks, layout, currentScheme?.name);
    downloadJSON(content, `${safeName}_${dateStr}.json`);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-top">
          <h1>木活字拣字与版心拼排练习工具</h1>
          <button
            className="scheme-entry"
            onClick={() => setIsManagerOpen(true)}
            title="管理作品方案"
          >
            <span className="scheme-entry-label">当前方案</span>
            <span className="scheme-entry-name">{currentScheme?.name ?? '—'}</span>
            <span className="scheme-entry-icon">▾</span>
          </button>
        </div>
        <p className="subtitle">拖拽字块到版心区域 | 拖拽已放置字块可移动 | 双击字块可移除</p>
      </header>

      <div className="main-content">
        <aside className="left-panel">
          <CharTray
            blocks={charBlocks}
            onDragStart={() => setDraggingBlockId(null)}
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
            onLayoutChange={handleLayoutChange}
            stats={stats}
            onExportSVG={handleExportSVG}
            onExportPNG={handleExportPNG}
            onExportJSON={handleExportJSON}
            onClear={handleClear}
            onOpenSchemeManager={() => setIsManagerOpen(true)}
          />
        </aside>
      </div>

      <SchemeManager
        schemes={schemes}
        currentSchemeId={currentSchemeId}
        isOpen={isManagerOpen}
        onClose={() => setIsManagerOpen(false)}
        onSwitch={handleSwitchScheme}
        onCreate={handleCreateScheme}
        onDuplicate={handleDuplicateScheme}
        onRename={handleRenameScheme}
        onDelete={handleDeleteScheme}
      />
    </div>
  );
};

export default App;
