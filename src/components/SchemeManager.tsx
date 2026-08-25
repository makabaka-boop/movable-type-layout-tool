import React, { useState } from 'react';
import { Scheme } from '../types';

interface SchemeManagerProps {
  schemes: Scheme[];
  activeSchemeId: string;
  onClose: () => void;
  onSwitch: (id: string) => void;
  onCreate: () => void;
  onDuplicate: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onImport: (file: File) => void;
}

export const formatSchemeTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const SchemeManager: React.FC<SchemeManagerProps> = ({
  schemes,
  activeSchemeId,
  onClose,
  onSwitch,
  onCreate,
  onDuplicate,
  onRename,
  onDelete,
  onImport,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const sortedSchemes = [...schemes].sort((a, b) => b.updatedAt - a.updatedAt);

  const startRename = (scheme: Scheme) => {
    setEditingId(scheme.id);
    setEditValue(scheme.name);
  };

  const confirmRename = () => {
    const trimmed = editValue.trim();
    if (trimmed && editingId) {
      onRename(editingId, trimmed);
    }
    setEditingId(null);
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditValue('');
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImport(file);
    }
    e.target.value = '';
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="scheme-modal">
        <div className="scheme-modal-header">
          <h3>作品方案管理</h3>
          <button className="modal-close" onClick={onClose} title="关闭">×</button>
        </div>

        <div className="scheme-toolbar">
          <button className="btn btn-primary" onClick={onCreate}>+ 新建方案</button>
          <label className="btn btn-secondary scheme-import-label">
            导入方案
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </label>
          <span className="scheme-toolbar-hint">共 {schemes.length} 个方案，按最近更新排序</span>
        </div>

        <div className="scheme-list">
          {sortedSchemes.map(scheme => {
            const isActive = scheme.id === activeSchemeId;
            const isEditing = editingId === scheme.id;
            return (
              <div
                key={scheme.id}
                className={`scheme-item${isActive ? ' scheme-item-active' : ''}`}
              >
                <div className="scheme-item-info">
                  {isEditing ? (
                    <input
                      className="scheme-rename-input"
                      type="text"
                      value={editValue}
                      autoFocus
                      maxLength={30}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={confirmRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') confirmRename();
                        if (e.key === 'Escape') cancelRename();
                      }}
                    />
                  ) : (
                    <div className="scheme-item-name" title={scheme.name}>
                      <span className="scheme-item-name-text">{scheme.name}</span>
                      {isActive && <span className="scheme-badge">当前</span>}
                    </div>
                  )}
                  <div className="scheme-item-meta">
                    <span>{scheme.placedBlocks.length} 个字块</span>
                    <span className="scheme-meta-dot">·</span>
                    <span>更新于 {formatSchemeTime(scheme.updatedAt)}</span>
                  </div>
                </div>
                {!isEditing && (
                  <div className="scheme-item-actions">
                    {isActive ? (
                      <span className="scheme-using-tag">使用中</span>
                    ) : (
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => onSwitch(scheme.id)}
                      >
                        切换
                      </button>
                    )}
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => onDuplicate(scheme.id)}
                      title="复制此方案"
                    >
                      复制
                    </button>
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => startRename(scheme)}
                      title="重命名"
                    >
                      重命名
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => onDelete(scheme.id)}
                      title="删除"
                      disabled={schemes.length <= 1}
                    >
                      删除
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="scheme-modal-footer">
          <span className="scheme-footer-hint">切换方案前会自动保存当前修改</span>
          <button className="btn btn-secondary" onClick={onClose}>关闭</button>
        </div>
      </div>
    </div>
  );
};

export default SchemeManager;
