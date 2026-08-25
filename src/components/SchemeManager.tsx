import React, { useState, useRef } from 'react';
import { Scheme, SchemeStore } from '../types';
import { formatTime } from '../utils/storage';

interface SchemeManagerProps {
  store: SchemeStore;
  visible: boolean;
  onClose: () => void;
  onCreate: (name?: string) => void;
  onDuplicate: (schemeId: string) => void;
  onRename: (schemeId: string, name: string) => void;
  onDelete: (schemeId: string) => void;
  onSwitch: (schemeId: string) => void;
  onRestoreLast: () => void;
  onImport: (file: File) => void;
  onExportScheme: (scheme: Scheme) => void;
}

const SchemeManager: React.FC<SchemeManagerProps> = ({
  store,
  visible,
  onClose,
  onCreate,
  onDuplicate,
  onRename,
  onDelete,
  onSwitch,
  onRestoreLast,
  onImport,
  onExportScheme,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!visible) return null;

  const startRename = (scheme: Scheme) => {
    setEditingId(scheme.id);
    setEditingName(scheme.name);
  };

  const confirmRename = () => {
    if (editingId && editingName.trim()) {
      onRename(editingId, editingName.trim());
    }
    setEditingId(null);
    setEditingName('');
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') confirmRename();
    if (e.key === 'Escape') cancelRename();
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImport(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const canRestoreLast = store.lastActiveSchemeId &&
    store.lastActiveSchemeId !== store.currentSchemeId &&
    store.schemes.find(s => s.id === store.lastActiveSchemeId);

  return (
    <div className="scheme-modal-overlay" onClick={onClose}>
      <div className="scheme-modal" onClick={(e) => e.stopPropagation()}>
        <div className="scheme-modal-header">
          <h3>作品方案管理</h3>
          <button className="scheme-modal-close" onClick={onClose}>×</button>
        </div>

        <div className="scheme-modal-toolbar">
          <button className="btn btn-primary btn-sm" onClick={() => onCreate()}>
            + 新建方案
          </button>
          <button className="btn btn-secondary btn-sm" onClick={handleImportClick}>
            导入方案
          </button>
          {canRestoreLast && (
            <button className="btn btn-secondary btn-sm" onClick={onRestoreLast}>
              恢复上次编辑
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
        </div>

        <div className="scheme-list">
          {store.schemes
            .slice()
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .map((scheme) => (
              <div
                key={scheme.id}
                className={`scheme-item ${scheme.id === store.currentSchemeId ? 'active' : ''}`}
              >
                <div className="scheme-item-info">
                  {editingId === scheme.id ? (
                    <input
                      type="text"
                      className="scheme-rename-input"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={confirmRename}
                      onKeyDown={handleKeyDown}
                      autoFocus
                    />
                  ) : (
                    <div className="scheme-name" onDoubleClick={() => startRename(scheme)}>
                      {scheme.name}
                      {scheme.id === store.currentSchemeId && (
                        <span className="scheme-current-badge">当前</span>
                      )}
                    </div>
                  )}
                  <div className="scheme-meta">
                    <span>{formatTime(scheme.updatedAt)}</span>
                    <span className="scheme-block-count">{scheme.placedBlocks.length} 字块</span>
                  </div>
                </div>
                <div className="scheme-item-actions">
                  {scheme.id !== store.currentSchemeId && (
                    <button
                      className="btn btn-sm btn-switch"
                      onClick={() => onSwitch(scheme.id)}
                      title="切换到此方案"
                    >
                      切换
                    </button>
                  )}
                  <button
                    className="btn btn-sm btn-duplicate"
                    onClick={() => onDuplicate(scheme.id)}
                    title="复制方案"
                  >
                    复制
                  </button>
                  <button
                    className="btn btn-sm btn-export"
                    onClick={() => onExportScheme(scheme)}
                    title="导出方案"
                  >
                    导出
                  </button>
                  <button
                    className="btn btn-sm btn-rename"
                    onClick={() => startRename(scheme)}
                    title="重命名"
                  >
                    重命名
                  </button>
                  {store.schemes.length > 1 && (
                    <button
                      className="btn btn-sm btn-delete"
                      onClick={() => onDelete(scheme.id)}
                      title="删除方案"
                    >
                      删除
                    </button>
                  )}
                </div>
              </div>
            ))}
        </div>

        <div className="scheme-modal-footer">
          <span className="scheme-total-count">共 {store.schemes.length} 个方案</span>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>关闭</button>
        </div>
      </div>
    </div>
  );
};

export default SchemeManager;
