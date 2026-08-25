import React, { useState, useEffect } from 'react';
import CharTray from './components/CharTray';
import LayoutArea from './components/LayoutArea';
import ControlPanel from './components/ControlPanel';
import ProjectManager from './components/ProjectManager';
import { charBlocks } from './data/characters';
import { PlacedBlock, LayoutProject, ProjectStore, CharBlock } from './types';
import {
  loadStore,
  saveStore,
  createProject,
  exportToJSON,
  importFromJSON,
  downloadJSON,
  downloadSVG,
  downloadPNG,
} from './utils/storage';
import { calculateStats } from './utils/stats';
import './App.css';

const App: React.FC = () => {
  const [store, setStore] = useState<ProjectStore>(() => loadStore());
  const [draggingBlockId, setDraggingBlockId] = useState<string | null>(null);
  const [showProjectManager, setShowProjectManager] = useState(false);

  const activeProject =
    store.projects.find(p => p.id === store.activeProjectId) ?? store.projects[0];
  const placedBlocks = activeProject.placedBlocks;
  const layout = activeProject.layout;

  // 自动保存：任何方案数据变化都立即写入本地存储
  useEffect(() => {
    saveStore(store);
  }, [store]);

  const updateActiveProject = (updater: (p: LayoutProject) => Partial<LayoutProject>) => {
    setStore(prev => ({
      ...prev,
      projects: prev.projects.map(p =>
        p.id === prev.activeProjectId ? { ...p, ...updater(p), updatedAt: Date.now() } : p
      ),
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
        updateActiveProject(p => ({ placedBlocks: [...p.placedBlocks, newBlock] }));
      } else if (draggingBlockId) {
        const pos = snapToGrid(x, y);
        updateActiveProject(p => ({
          placedBlocks: p.placedBlocks.map(b =>
            b.id === draggingBlockId ? { ...b, x: pos.x, y: pos.y, column: pos.column } : b
          ),
        }));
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
      updateActiveProject(p => ({ placedBlocks: [...p.placedBlocks, newBlock] }));
    }
  };

  const handleRemoveBlock = (blockId: string) => {
    updateActiveProject(p => ({ placedBlocks: p.placedBlocks.filter(b => b.id !== blockId) }));
  };

  const handleClear = () => {
    if (window.confirm('确定要清空所有字块吗？')) {
      updateActiveProject(() => ({ placedBlocks: [] }));
    }
  };

  // ---------- 方案管理 ----------

  const handleCreateProject = () => {
    const project = createProject(`方案 ${store.projects.length + 1}`);
    setStore(prev => ({ projects: [...prev.projects, project], activeProjectId: project.id }));
  };

  const handleRenameProject = (id: string, name: string) => {
    setStore(prev => ({
      ...prev,
      projects: prev.projects.map(p =>
        p.id === id ? { ...p, name, updatedAt: Date.now() } : p
      ),
    }));
  };

  const handleDuplicateProject = (id: string) => {
    const source = store.projects.find(p => p.id === id);
    if (!source) return;
    const copy = createProject(
      `${source.name} 副本`,
      source.placedBlocks.map(b => ({ ...b })),
      source.layout
    );
    setStore(prev => ({ projects: [...prev.projects, copy], activeProjectId: copy.id }));
  };

  const handleDeleteProject = (id: string) => {
    const target = store.projects.find(p => p.id === id);
    if (!target) return;
    if (!window.confirm(`确定要删除方案「${target.name}」吗？此操作不可恢复。`)) return;
    setStore(prev => {
      let projects = prev.projects.filter(p => p.id !== id);
      if (projects.length === 0) {
        projects = [createProject('方案 1')];
      }
      // 删除当前方案时，恢复切换到最近一次编辑的方案
      const activeProjectId =
        prev.activeProjectId === id
          ? [...projects].sort((a, b) => b.updatedAt - a.updatedAt)[0].id
          : prev.activeProjectId;
      return { projects, activeProjectId };
    });
  };

  const handleSwitchProject = (id: string) => {
    if (id === store.activeProjectId) return;
    // 切换前先把当前（含未自动保存间隙的）状态落盘，再切换
    saveStore(store);
    setStore(prev => ({ ...prev, activeProjectId: id }));
    setShowProjectManager(false);
    setDraggingBlockId(null);
  };

  const handleImportProject = (content: string) => {
    const project = importFromJSON(content);
    if (!project) {
      window.alert('导入失败：JSON 格式不正确');
      return;
    }
    setStore(prev => ({ projects: [...prev.projects, project], activeProjectId: project.id }));
  };

  // ---------- 导出 ----------

  const stats = calculateStats(placedBlocks, layout, charBlocks.map(b => b.char));

  const getSVGElement = (): SVGSVGElement | null => {
    return document.querySelector('.layout-svg') as SVGSVGElement;
  };

  const exportFileName = (ext: string) =>
    `活字排版_${activeProject.name}_${new Date().toISOString().slice(0, 10)}.${ext}`;

  const handleExportSVG = () => {
    const svg = getSVGElement();
    if (svg) {
      downloadSVG(svg, exportFileName('svg'));
    }
  };

  const handleExportPNG = () => {
    const svg = getSVGElement();
    if (svg) {
      downloadPNG(svg, exportFileName('png'));
    }
  };

  const handleExportJSON = () => {
    const content = exportToJSON(activeProject);
    downloadJSON(content, exportFileName('json'));
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-row">
          <div className="header-title">
            <h1>木活字拣字与版心拼排练习工具</h1>
            <p className="subtitle">拖拽字块到版心区域 | 拖拽已放置字块可移动 | 双击字块可移除</p>
          </div>
          <button className="project-entry" onClick={() => setShowProjectManager(true)}>
            <span className="project-entry-label">当前方案</span>
            <span className="project-entry-name">{activeProject.name}</span>
          </button>
        </div>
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
            onLayoutChange={(newLayout) => updateActiveProject(() => ({ layout: newLayout }))}
            stats={stats}
            onExportSVG={handleExportSVG}
            onExportPNG={handleExportPNG}
            onExportJSON={handleExportJSON}
            onClear={handleClear}
          />
        </aside>
      </div>

      {showProjectManager && (
        <ProjectManager
          projects={store.projects}
          activeProjectId={store.activeProjectId}
          onClose={() => setShowProjectManager(false)}
          onCreate={handleCreateProject}
          onRename={handleRenameProject}
          onDuplicate={handleDuplicateProject}
          onDelete={handleDeleteProject}
          onSwitch={handleSwitchProject}
          onImport={handleImportProject}
        />
      )}
    </div>
  );
};

export default App;
