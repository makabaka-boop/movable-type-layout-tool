import React, { useState } from 'react';
import { Scheme } from '../types';

interface SchemeManagerProps {
  schemes: Scheme[];
  currentSchemeId: string;
  isOpen: boolean;
  onClose: () => void;
  onSwitch: (id: string) => void;
  onCreate: (name: string) => void;
  onDuplicate: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}

const formatTime = (ts: number): string => {
  const d = new Date(ts);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const SchemeManager: React.FC<SchemeManagerProps> = ({
  schemes,
  currentSchemeId,
  isOpen,
  onClose,
  onSwitch,
  onCreate,
  onDuplicate,
  onRename,
  onDelete,
}) => {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  if (!isOpen) return null;

  // 按更新时间倒序展示
  const sortedSchemes = [...schemes].sort((a, b) => b.updatedAt - a.updatedAt);

  const handleCreate = () => {
    const name = newName.trim() || `方案 ${schemes.length + 1}`;
    onCreate(name);
    setNewName('');
  };

  const startEdit = (scheme: Scheme) => {
    setEditingId(scheme.id);
    setEditingName(scheme.name);
  };

  const commitEdit = () => {
    if (editingId) {
      const name = editingName.trim();
      if (name) onRename(editingId, name);
    }
    setEditingId(null);
    setEditingName('');
  };

  return (
    <div className="scheme-modal-overlay" onClick={onClose}>
      <div className="scheme-modal" onClick={(e) => e.stopPropagation()}>
        <div className="scheme-modal-header">
          <h3>作品方案管理</h3>
          <button className="scheme-close-btn" onClick={onClose} title="关闭">×</button>
        </div>

        <div className="scheme-create-row">
          <input
            type="text"
            className="scheme-name-input"
            placeholder="新方案名称"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          />
          <button className="btn btn-primary scheme-create-btn" onClick={handleCreate}>
            新建方案
          </button>
        </div>

        <div className="scheme-list">
          {sortedSchemes.map((scheme) => {
            const isCurrent = scheme.id === currentSchemeId;
            const charCount = scheme.placedBlocks.filter(b => !b.isEmpty).length;
            return (
              <div
                key={scheme.id}
                className={`scheme-item${isCurrent ? ' scheme-item-current' : ''}`}
              >
                <div className="scheme-item-main">
                  {editingId === scheme.id ? (
                    <input
                      type="text"
                      className="scheme-name-input scheme-edit-input"
                      value={editingName}
                      autoFocus
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={commitEdit}
                      onKeyDown={(e) => e.key === 'Enter' && commitEdit()}
                    />
                  ) : (
                    <div className="scheme-item-name">
                      {scheme.name}
                      {isCurrent && <span className="scheme-current-tag">当前</span>}
                    </div>
                  )}
                  <div className="scheme-item-meta">
                    <span>字块 {charCount}</span>
                    <span>更新 {formatTime(scheme.updatedAt)}</span>
                  </div>
                </div>
                <div className="scheme-item-actions">
                  {!isCurrent && (
                    <button className="scheme-action-btn" onClick={() => onSwitch(scheme.id)}>
                      切换
                    </button>
                  )}
                  <button className="scheme-action-btn" onClick={() => startEdit(scheme)}>
                    重命名
                  </button>
                  <button className="scheme-action-btn" onClick={() => onDuplicate(scheme.id)}>
                    复制
                  </button>
                  <button
                    className="scheme-action-btn scheme-action-danger"
                    onClick={() => onDelete(scheme.id)}
                    disabled={schemes.length <= 1}
                    title={schemes.length <= 1 ? '至少保留一个方案' : '删除方案'}
                  >
                    删除
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SchemeManager;
