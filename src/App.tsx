import React, { useState, useEffect, useRef, useCallback } from 'react';
import CharTray from './components/CharTray';
import LayoutArea from './components/LayoutArea';
import ControlPanel from './components/ControlPanel';
import SchemeManager from './components/SchemeManager';
import { charBlocks } from './data/characters';
import { PlacedBlock, LayoutSettings, CharBlock, Scheme, SchemeStore } from './types';
import {
  defaultLayout,
  loadSchemeStore,
  createScheme,
  duplicateScheme,
  renameScheme,
  deleteScheme,
  switchScheme,
  updateCurrentScheme,
  restoreLastActive,
  getCurrentScheme,
  exportSchemeToJSON,
  importSchemeFromJSON,
  addImportedScheme,
  downloadJSON,
  downloadSVG,
  downloadPNG,
} from './utils/storage';
import { calculateStats } from './utils/stats';
import './App.css';

const App: React.FC = () => {
  const [schemeStore, setSchemeStore] = useState<SchemeStore>(() => loadSchemeStore());
  const [draggingBlockId, setDraggingBlockId] = useState<string | null>(null);
  const [schemeManagerVisible, setSchemeManagerVisible] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const currentScheme = getCurrentScheme(schemeStore);
  const placedBlocks = currentScheme?.placedBlocks || [];
  const layout = currentScheme?.layout || defaultLayout;

  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialLoadRef = useRef(true);

  const persistCurrentScheme = useCallback((blocks: PlacedBlock[], lay: LayoutSettings) => {
    if (!schemeStore.currentSchemeId) return;

    setSchemeStore(prev => {
      const updated = updateCurrentScheme(prev, { placedBlocks: blocks, layout: lay });
      return updated;
    });
    setHasUnsavedChanges(false);
  }, [schemeStore.currentSchemeId]);

  const scheduleAutoSave = useCallback((blocks: PlacedBlock[], lay: LayoutSettings) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(() => {
      persistCurrentScheme(blocks, lay);
    }, 500);
  }, [persistCurrentScheme]);

  useEffect(() => {
    if (initialLoadRef.current) {
      initialLoadRef.current = false;
      return;
    }
    setHasUnsavedChanges(true);
    scheduleAutoSave(placedBlocks, layout);
  }, [placedBlocks, layout, scheduleAutoSave]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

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
        setSchemeStore(prev =>
          updateCurrentScheme(prev, {
            placedBlocks: [...(getCurrentScheme(prev)?.placedBlocks || []), newBlock],
          })
        );
      } else if (draggingBlockId) {
        const pos = snapToGrid(x, y);
        setSchemeStore(prev => {
          const scheme = getCurrentScheme(prev);
          if (!scheme) return prev;
          return updateCurrentScheme(prev, {
            placedBlocks: scheme.placedBlocks.map(b =>
              b.id === draggingBlockId
                ? { ...b, x: pos.x, y: pos.y, column: pos.column }
                : b
            ),
          });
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
      setSchemeStore(prev => {
        const scheme = getCurrentScheme(prev);
        if (!scheme) return prev;
        return updateCurrentScheme(prev, {
          placedBlocks: [...scheme.placedBlocks, newBlock],
        });
      });
    }
  };

  const handleRemoveBlock = (blockId: string) => {
    setSchemeStore(prev => {
      const scheme = getCurrentScheme(prev);
      if (!scheme) return prev;
      return updateCurrentScheme(prev, {
        placedBlocks: scheme.placedBlocks.filter(b => b.id !== blockId),
      });
    });
  };

  const handleClear = () => {
    if (window.confirm('确定要清空所有字块吗？')) {
      setSchemeStore(prev => updateCurrentScheme(prev, { placedBlocks: [] }));
    }
  };

  const handleLayoutChange = (newLayout: LayoutSettings) => {
    setSchemeStore(prev => updateCurrentScheme(prev, { layout: newLayout }));
  };

  const confirmSwitchScheme = (): boolean => {
    if (hasUnsavedChanges) {
      return window.confirm('当前方案有未保存的修改，切换后将自动保存。是否继续？');
    }
    return true;
  };

  const handleCreateScheme = (name?: string) => {
    if (hasUnsavedChanges) {
      persistCurrentScheme(placedBlocks, layout);
    }
    setSchemeStore(prev => createScheme(prev, name));
    setHasUnsavedChanges(false);
  };

  const handleDuplicateScheme = (schemeId: string) => {
    if (hasUnsavedChanges) {
      persistCurrentScheme(placedBlocks, layout);
    }
    const result = duplicateScheme(schemeStore, schemeId);
    if (result) {
      setSchemeStore(result);
      setHasUnsavedChanges(false);
    }
  };

  const handleRenameScheme = (schemeId: string, name: string) => {
    const result = renameScheme(schemeStore, schemeId, name);
    if (result) setSchemeStore(result);
  };

  const handleDeleteScheme = (schemeId: string) => {
    const scheme = schemeStore.schemes.find(s => s.id === schemeId);
    if (!scheme) return;
    if (!window.confirm(`确定要删除方案"${scheme.name}"吗？此操作不可撤销。`)) return;

    const result = deleteScheme(schemeStore, schemeId);
    if (result) setSchemeStore(result);
  };

  const handleSwitchScheme = (schemeId: string) => {
    if (!confirmSwitchScheme()) return;

    if (hasUnsavedChanges) {
      persistCurrentScheme(placedBlocks, layout);
    }

    const updatedStore = switchScheme(schemeStore, schemeId);
    if (updatedStore) {
      setSchemeStore(updatedStore);
      setHasUnsavedChanges(false);
      setSchemeManagerVisible(false);
    }
  };

  const handleRestoreLast = () => {
    if (!schemeStore.lastActiveSchemeId) return;
    if (hasUnsavedChanges) {
      persistCurrentScheme(placedBlocks, layout);
    }
    const result = restoreLastActive(schemeStore);
    if (result) {
      setSchemeStore(result);
      setHasUnsavedChanges(false);
    }
  };

  const handleImportScheme = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const importedScheme = importSchemeFromJSON(content);
      if (importedScheme) {
        if (hasUnsavedChanges) {
          persistCurrentScheme(placedBlocks, layout);
        }
        setSchemeStore(prev => addImportedScheme(prev, importedScheme));
        setHasUnsavedChanges(false);
        setSchemeManagerVisible(false);
      } else {
        alert('导入失败：文件格式不正确');
      }
    };
    reader.readAsText(file);
  };

  const handleExportScheme = (scheme: Scheme) => {
    const content = exportSchemeToJSON(scheme);
    const safeName = scheme.name.replace(/[^\w\u4e00-\u9fa5]/g, '_');
    downloadJSON(content, `活字排版_${safeName}_${new Date().toISOString().slice(0, 10)}.json`);
  };

  const stats = calculateStats(placedBlocks, layout, charBlocks.map(b => b.char));

  const getSVGElement = (): SVGSVGElement | null => {
    return document.querySelector('.layout-svg') as SVGSVGElement;
  };

  const handleExportSVG = () => {
    const svg = getSVGElement();
    if (svg) {
      const name = currentScheme?.name || '活字排版';
      downloadSVG(svg, `${name}_${new Date().toISOString().slice(0, 10)}.svg`);
    }
  };

  const handleExportPNG = () => {
    const svg = getSVGElement();
    if (svg) {
      const name = currentScheme?.name || '活字排版';
      downloadPNG(svg, `${name}_${new Date().toISOString().slice(0, 10)}.png`);
    }
  };

  const handleExportJSON = () => {
    if (!currentScheme) return;
    const content = exportSchemeToJSON(currentScheme);
    const safeName = currentScheme.name.replace(/[^\w\u4e00-\u9fa5]/g, '_');
    downloadJSON(content, `活字排版_${safeName}_${new Date().toISOString().slice(0, 10)}.json`);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-top">
          <h1>木活字拣字与版心拼排练习工具</h1>
          <div
            className="scheme-entry"
            onClick={() => setSchemeManagerVisible(true)}
            title="点击管理作品方案"
          >
            <span className="scheme-entry-icon">📋</span>
            <span className="scheme-entry-name">{currentScheme?.name || '未命名方案'}</span>
            {hasUnsavedChanges && <span className="scheme-unsaved-dot" title="有未保存的修改" />}
            <span className="scheme-entry-arrow">▾</span>
          </div>
        </div>
        <p className="subtitle">拖拽字块到版心区域 | 拖拽已放置字块可移动 | 双击字块可移除</p>
      </header>

      <div className="main-content">
        <aside className="left-panel">
          <CharTray
            blocks={charBlocks}
            onDragStart={() => {}}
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
            currentSchemeName={currentScheme?.name}
            onOpenSchemeManager={() => setSchemeManagerVisible(true)}
          />
        </aside>
      </div>

      <SchemeManager
        store={schemeStore}
        visible={schemeManagerVisible}
        onClose={() => setSchemeManagerVisible(false)}
        onCreate={handleCreateScheme}
        onDuplicate={handleDuplicateScheme}
        onRename={handleRenameScheme}
        onDelete={handleDeleteScheme}
        onSwitch={handleSwitchScheme}
        onRestoreLast={handleRestoreLast}
        onImport={handleImportScheme}
        onExportScheme={handleExportScheme}
      />
    </div>
  );
};

export default App;
