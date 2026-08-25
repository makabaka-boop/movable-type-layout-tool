import React, { useState } from 'react';
import { LayoutSettings, Stats } from '../types';

interface ControlPanelProps {
  layout: LayoutSettings;
  onLayoutChange: (layout: LayoutSettings) => void;
  stats: Stats;
  onExportSVG: () => void;
  onExportPNG: () => void;
  onExportJSON: () => void;
  onClear: () => void;
  schemeName: string;
  schemeCount: number;
  isDirty: boolean;
  blockCount: number;
  onRenameScheme: (name: string) => void;
  onNewScheme: () => void;
  onOpenManager: () => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  layout,
  onLayoutChange,
  stats,
  onExportSVG,
  onExportPNG,
  onExportJSON,
  onClear,
  schemeName,
  schemeCount,
  isDirty,
  blockCount,
  onRenameScheme,
  onNewScheme,
  onOpenManager,
}) => {
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(schemeName);

  const getHeatColor = (value: number): string => {
    if (value === 0) return 'rgba(255,255,255,0.1)';
    const intensity = Math.min(value / 3, 1);
    return `rgba(255, ${Math.floor(150 * (1 - intensity))}, 0, ${0.3 + intensity * 0.4})`;
  };

  const startRename = () => {
    setNameDraft(schemeName);
    setRenaming(true);
  };

  const confirmRename = () => {
    const trimmed = nameDraft.trim();
    if (trimmed) {
      onRenameScheme(trimmed);
    }
    setRenaming(false);
  };

  return (
    <div className="control-panel">
      <div className="panel-section">
        <h4>作品方案</h4>
        {renaming ? (
          <div className="scheme-rename-row">
            <input
              className="scheme-rename-input"
              type="text"
              value={nameDraft}
              autoFocus
              maxLength={30}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={confirmRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') confirmRename();
                if (e.key === 'Escape') setRenaming(false);
              }}
            />
          </div>
        ) : (
          <div className="current-scheme-row" onClick={startRename} title="点击重命名当前方案">
            <span className="current-scheme-name">{schemeName}</span>
            {isDirty && <span className="dirty-dot" title="有未保存的修改">●</span>}
            <span className="scheme-rename-hint">重命名</span>
          </div>
        )}
        <div className="scheme-meta-row">
          {blockCount} 个字块 · 共 {schemeCount} 个方案
        </div>
        <div className="button-group">
          <button className="btn btn-secondary" onClick={onNewScheme}>+ 新建方案</button>
          <button className="btn btn-primary" onClick={onOpenManager}>方案管理</button>
        </div>
      </div>

      <div className="panel-section">
        <h4>排版设置</h4>
        <div className="control-row">
          <label>
            <input
              type="checkbox"
              checked={layout.vertical}
              onChange={(e) => onLayoutChange({ ...layout, vertical: e.target.checked })}
            />
            竖排
          </label>
        </div>
        <div className="control-row">
          <label>
            <input
              type="checkbox"
              checked={layout.showColumnLine}
              onChange={(e) => onLayoutChange({ ...layout, showColumnLine: e.target.checked })}
            />
            栏间线
          </label>
        </div>
        <div className="control-row">
          <label>
            栏数: {layout.columns}
            <input
              type="range"
              min="1"
              max="4"
              value={layout.columns}
              onChange={(e) => onLayoutChange({ ...layout, columns: parseInt(e.target.value) })}
            />
          </label>
        </div>
        <div className="control-row">
          <label>
            栏间距: {layout.columnGap}px
            <input
              type="range"
              min="5"
              max="50"
              value={layout.columnGap}
              onChange={(e) => onLayoutChange({ ...layout, columnGap: parseInt(e.target.value) })}
            />
          </label>
        </div>
        <div className="control-row">
          <label>
            行距: {layout.lineGap}px
            <input
              type="range"
              min="0"
              max="30"
              value={layout.lineGap}
              onChange={(e) => onLayoutChange({ ...layout, lineGap: parseInt(e.target.value) })}
            />
          </label>
        </div>
        <div className="control-row">
          <label>
            字号: {layout.charSize}px
            <input
              type="range"
              min="16"
              max="40"
              value={layout.charSize}
              onChange={(e) => onLayoutChange({ ...layout, charSize: parseInt(e.target.value) })}
            />
          </label>
        </div>
      </div>

      <div className="panel-section">
        <h4>统计信息</h4>
        <div className="stat-row">
          <span>已用字块:</span>
          <span className="stat-value">{stats.usedChars}</span>
        </div>
        <div className="stat-row">
          <span>留白位置:</span>
          <span className="stat-value">{stats.emptySpaces}</span>
        </div>
        <div className="stat-row">
          <span>字库总量:</span>
          <span className="stat-value">{stats.totalChars}</span>
        </div>
        {stats.missingChars.length > 0 && (
          <div className="missing-chars">
            <div className="missing-title">常用缺字:</div>
            <div className="missing-list">
              {stats.missingChars.map((char, i) => (
                <span key={i} className="missing-char">{char}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="panel-section">
        <h4>留白热区</h4>
        <div className="heatmap">
          {stats.heatmap.map((row, y) => (
            <div key={y} className="heatmap-row">
              {row.map((value, x) => (
                <div
                  key={x}
                  className="heatmap-cell"
                  style={{ backgroundColor: getHeatColor(value) }}
                  title={value > 0 ? `${value} 个字` : '空白'}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="panel-section">
        <h4>导出</h4>
        <div className="button-group">
          <button className="btn btn-primary" onClick={onExportSVG}>导出 SVG</button>
          <button className="btn btn-primary" onClick={onExportPNG}>导出 PNG</button>
          <button className="btn btn-secondary" onClick={onExportJSON}>导出 JSON</button>
        </div>
        <button className="btn btn-danger" onClick={onClear}>清空版心</button>
      </div>
    </div>
  );
};

export default ControlPanel;
