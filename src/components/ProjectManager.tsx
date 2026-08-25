import React, { useRef, useState } from 'react';
import { LayoutProject } from '../types';

interface ProjectManagerProps {
  projects: LayoutProject[];
  activeProjectId: string;
  onClose: () => void;
  onCreate: () => void;
  onRename: (id: string, name: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onSwitch: (id: string) => void;
  onImport: (content: string) => void;
}

const formatTime = (ts: number): string => {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const ProjectManager: React.FC<ProjectManagerProps> = ({
  projects,
  activeProjectId,
  onClose,
  onCreate,
  onRename,
  onDuplicate,
  onDelete,
  onSwitch,
  onImport,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sortedProjects = [...projects].sort((a, b) => b.updatedAt - a.updatedAt);

  const startRename = (project: LayoutProject) => {
    setEditingId(project.id);
    setEditingName(project.name);
  };

  const commitRename = () => {
    if (editingId) {
      const name = editingName.trim();
      if (name) onRename(editingId, name);
    }
    setEditingId(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImport(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal project-manager" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>作品方案管理</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-toolbar">
          <button className="btn btn-primary" onClick={onCreate}>新建方案</button>
          <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
            导入 JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
        </div>

        <div className="project-list">
          {sortedProjects.map(project => {
            const isActive = project.id === activeProjectId;
            const isEditing = project.id === editingId;
            return (
              <div
                key={project.id}
                className={`project-item${isActive ? ' active' : ''}`}
                onDoubleClick={() => !isActive && onSwitch(project.id)}
              >
                <div className="project-info">
                  {isEditing ? (
                    <input
                      className="project-name-input"
                      value={editingName}
                      autoFocus
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                    />
                  ) : (
                    <div className="project-name">
                      {project.name}
                      {isActive && <span className="active-badge">当前</span>}
                    </div>
                  )}
                  <div className="project-meta">
                    <span>更新于 {formatTime(project.updatedAt)}</span>
                    <span>{project.placedBlocks.length} 个字块</span>
                  </div>
                </div>
                <div className="project-actions">
                  {!isActive && (
                    <button className="btn-mini" onClick={() => onSwitch(project.id)}>切换</button>
                  )}
                  <button className="btn-mini" onClick={() => startRename(project)}>重命名</button>
                  <button className="btn-mini" onClick={() => onDuplicate(project.id)}>复制</button>
                  <button className="btn-mini btn-mini-danger" onClick={() => onDelete(project.id)}>
                    删除
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="modal-hint">双击方案可快速切换；所有修改都会自动保存到本地。</p>
      </div>
    </div>
  );
};

export default ProjectManager;
