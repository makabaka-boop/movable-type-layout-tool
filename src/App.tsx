import React, { useState, useEffect, useRef } from 'react';
import CharTray from './components/CharTray';
import LayoutArea from './components/LayoutArea';
import ControlPanel from './components/ControlPanel';
import SchemeManager from './components/SchemeManager';
import { charBlocks } from './data/characters';
import { Scheme, PlacedBlock, LayoutSettings, CharBlock } from './types';
import {
  defaultLayout,
  loadSchemeStore,
  saveSchemeStore,
  createScheme,
  duplicateScheme,
  getNextSchemeName,
  parseSchemeJSON,
  exportSchemeToJSON,
  downloadJSON,
  downloadSVG,
  downloadPNG,
} from './utils/storage';
import { calculateStats } from './utils/stats';
import './App.css';

const App: React.FC = () => {
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [activeSchemeId, setActiveSchemeId] = useState<string>('');
  const [draggingBlockId, setDraggingBlockId] = useState<string | null>(null);
  const [managerOpen, setManagerOpen] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [ready, setReady] = useState(false);

  const saveTimer = useRef<number | null>(null);
  const skipDirtyRef = useRef(false);
  const firstRunRef = useRef(true);

  useEffect(() => {
    const store = loadSchemeStore();
    setSchemes(store.schemes);
    setActiveSchemeId(store.activeSchemeId);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (firstRunRef.current) {
      firstRunRef.current = false;
      saveSchemeStore({ schemes, activeSchemeId });
      return;
    }
    if (!skipDirtyRef.current) {
      setIsDirty(true);
    }
    skipDirtyRef.current = false;
    if (saveTimer.current) {
      window.clearTimeout(saveTimer.current);
    }
    saveTimer.current = window.setTimeout(() => {
      saveSchemeStore({ schemes, activeSchemeId });
      setIsDirty(false);
      saveTimer.current = null;
    }, 500);
    return () => {
      if (saveTimer.current) {
        window.clearTimeout(saveTimer.current);
      }
    };
  }, [schemes, activeSchemeId, ready]);

  useEffect(() => {
    const handler = () => {
      saveSchemeStore({ schemes, activeSchemeId });
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [schemes, activeSchemeId]);

  const activeScheme = schemes.find(s => s.id === activeSchemeId) ?? null;
  const placedBlocks = activeScheme?.placedBlocks ?? [];
  const layout = activeScheme?.layout ?? defaultLayout;

  const flushSave = () => {
    if (saveTimer.current) {
      window.clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    saveSchemeStore({ schemes, activeSchemeId });
    setIsDirty(false);
  };

  const updateActiveContent = (patch: {
    blocks?: PlacedBlock[] | ((prev: PlacedBlock[]) => PlacedBlock[]);
    layout?: LayoutSettings | ((prev: LayoutSettings) => LayoutSettings);
  }) => {
    setSchemes(prev => prev.map(s => {
      if (s.id !== activeSchemeId) return s;
      const blocks = patch.blocks === undefined
        ? s.placedBlocks
        : typeof patch.blocks === 'function'
          ? (patch.blocks as (p: PlacedBlock[]) => PlacedBlock[])(s.placedBlocks)
          : patch.blocks;
      const nextLayout = patch.layout === undefined
        ? s.layout
        : typeof patch.layout === 'function'
          ? (patch.layout as (p: LayoutSettings) => LayoutSettings)(s.layout)
          : patch.layout;
      return { ...s, placedBlocks: blocks, layout: nextLayout, updatedAt: Date.now() };
    }));
  };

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
        updateActiveContent({ blocks: prev => [...prev, newBlock] });
      } else if (draggingBlockId) {
        const pos = snapToGrid(x, y);
        const movingId = draggingBlockId;
        updateActiveContent({
          blocks: prev => prev.map(b =>
            b.id === movingId
              ? { ...b, x: pos.x, y: pos.y, column: pos.column }
              : b
          ),
        });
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
      updateActiveContent({ blocks: prev => [...prev, newBlock] });
    }
  };

  const handleRemoveBlock = (blockId: string) => {
    updateActiveContent({ blocks: prev => prev.filter(b => b.id !== blockId) });
  };

  const handleClear = () => {
    if (window.confirm('确定要清空所有字块吗？')) {
      updateActiveContent({ blocks: [] });
    }
  };

  const handleLayoutChange = (newLayout: LayoutSettings) => {
    updateActiveContent({ layout: newLayout });
  };

  const confirmBeforeSwitch = (targetName: string, actionLabel: string): boolean => {
    if (!isDirty) return true;
    return window.confirm(
      `当前方案「${activeScheme?.name ?? ''}」有未保存的修改，${actionLabel}前将自动保存。\n\n确定要${actionLabel}${targetName ? `「${targetName}」` : ''}吗？`
    );
  };

  const handleSwitchScheme = (targetId: string) => {
    if (targetId === activeSchemeId) {
      setManagerOpen(false);
      return;
    }
    const target = schemes.find(s => s.id === targetId);
    if (!target) return;
    if (!confirmBeforeSwitch(target.name, '切换到方案')) return;
    flushSave();
    skipDirtyRef.current = true;
    setActiveSchemeId(targetId);
    setDraggingBlockId(null);
    setManagerOpen(false);
  };

  const handleCreateScheme = () => {
    if (!confirmBeforeSwitch('', '新建方案')) return;
    flushSave();
    const scheme = createScheme(getNextSchemeName(schemes));
    skipDirtyRef.current = true;
    setSchemes(prev => [...prev, scheme]);
    setActiveSchemeId(scheme.id);
    setDraggingBlockId(null);
    setManagerOpen(false);
  };

  const handleDuplicateScheme = (id: string) => {
    const source = schemes.find(s => s.id === id);
    if (!source) return;
    if (isDirty && id === activeSchemeId) {
      flushSave();
    }
    const existingNames = new Set(schemes.map(s => s.name));
    let name = `${source.name} 副本`;
    let suffix = 2;
    while (existingNames.has(name)) {
      name = `${source.name} 副本${suffix}`;
      suffix++;
    }
    const copy = duplicateScheme(source);
    copy.name = name;
    skipDirtyRef.current = true;
    setSchemes(prev => [...prev, copy]);
    setActiveSchemeId(copy.id);
    setDraggingBlockId(null);
  };

  const handleRenameScheme = (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSchemes(prev => prev.map(s =>
      s.id === id ? { ...s, name: trimmed, updatedAt: Date.now() } : s
    ));
  };

  const handleDeleteScheme = (id: string) => {
    const target = schemes.find(s => s.id === id);
    if (!target) return;
    if (schemes.length <= 1) {
      window.alert('至少需要保留一个方案');
      return;
    }
    if (!window.confirm(
      `确定删除方案「${target.name}」吗？\n该方案包含 ${target.placedBlocks.length} 个字块，删除后不可恢复。`
    )) {
      return;
    }
    const remaining = schemes.filter(s => s.id !== id);
    if (id === activeSchemeId) {
      const next = [...remaining].sort((a, b) => b.updatedAt - a.updatedAt)[0];
      skipDirtyRef.current = true;
      setActiveSchemeId(next.id);
      setDraggingBlockId(null);
    }
    setSchemes(remaining);
  };

  const handleImportScheme = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = parseSchemeJSON(String(reader.result));
        flushSave();
        const scheme = createScheme(imported.name, imported.placedBlocks, imported.layout);
        skipDirtyRef.current = true;
        setSchemes(prev => [...prev, scheme]);
        setActiveSchemeId(scheme.id);
        setDraggingBlockId(null);
        setManagerOpen(false);
      } catch {
        window.alert('导入失败：文件格式不正确，请选择本工具导出的方案 JSON 文件。');
      }
    };
    reader.onerror = () => {
      window.alert('导入失败：无法读取文件。');
    };
    reader.readAsText(file);
  };

  const stats = calculateStats(placedBlocks, layout, charBlocks.map(b => b.char));

  const getSVGElement = (): SVGSVGElement | null => {
    return document.querySelector('.layout-svg') as SVGSVGElement;
  };

  const getExportFileBase = (): string => {
    const safeName = (activeScheme?.name ?? '活字排版').replace(/[\\/:*?"<>|]/g, '_');
    const dateStr = new Date().toISOString().slice(0, 10);
    return `活字排版_${safeName}_${dateStr}`;
  };

  const handleExportSVG = () => {
    const svg = getSVGElement();
    if (svg) {
      downloadSVG(svg, `${getExportFileBase()}.svg`);
    }
  };

  const handleExportPNG = () => {
    const svg = getSVGElement();
    if (svg) {
      downloadPNG(svg, `${getExportFileBase()}.png`);
    }
  };

  const handleExportJSON = () => {
    if (!activeScheme) return;
    const content = exportSchemeToJSON(activeScheme);
    downloadJSON(content, `${getExportFileBase()}.json`);
  };

  if (!ready || !activeScheme) {
    return (
      <div className="app app-loading">
        <div className="loading-text">正在加载方案…</div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>木活字拣字与版心拼排练习工具</h1>
        <p className="subtitle">拖拽字块到版心区域 | 拖拽已放置字块可移动 | 双击字块可移除</p>
        <div className="scheme-entry-row">
          <button className="scheme-entry" onClick={() => setManagerOpen(true)} title="点击管理作品方案">
            <span className="scheme-entry-icon">▦</span>
            <span className="scheme-entry-label">当前方案：</span>
            <span className="scheme-entry-name">{activeScheme.name}</span>
            {isDirty && <span className="dirty-dot dirty-dot-light" title="有未保存的修改">●</span>}
            <span className="scheme-entry-manage">方案管理 ▾</span>
          </button>
        </div>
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
            schemeName={activeScheme.name}
            schemeCount={schemes.length}
            isDirty={isDirty}
            blockCount={placedBlocks.length}
            onRenameScheme={(name) => handleRenameScheme(activeSchemeId, name)}
            onNewScheme={handleCreateScheme}
            onOpenManager={() => setManagerOpen(true)}
          />
        </aside>
      </div>

      {managerOpen && (
        <SchemeManager
          schemes={schemes}
          activeSchemeId={activeSchemeId}
          onClose={() => setManagerOpen(false)}
          onSwitch={handleSwitchScheme}
          onCreate={handleCreateScheme}
          onDuplicate={handleDuplicateScheme}
          onRename={handleRenameScheme}
          onDelete={handleDeleteScheme}
          onImport={handleImportScheme}
        />
      )}
    </div>
  );
};

export default App;
