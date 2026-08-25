import React from 'react';
import { PlacedBlock, LayoutSettings } from '../types';

interface LayoutAreaProps {
  placedBlocks: PlacedBlock[];
  layout: LayoutSettings;
  onDrop: (x: number, y: number, block: PlacedBlock | string) => void;
  onRemoveBlock: (blockId: string) => void;
  onDragOver: (e: React.DragEvent) => void;
  onBlockDragStart: (id: string) => void;
  onDropEmpty: (x: number, y: number) => void;
}

const LayoutArea: React.FC<LayoutAreaProps> = ({
  placedBlocks,
  layout,
  onDrop,
  onRemoveBlock,
  onDragOver,
  onBlockDragStart,
  onDropEmpty,
}) => {
  const handleDrop = (e: React.DragEvent<SVGSVGElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = layout.pageWidth / rect.width;
    const scaleY = layout.pageHeight / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const blockData = e.dataTransfer.getData('block');
    const existingBlockId = e.dataTransfer.getData('existingBlockId');
    
    if (existingBlockId) {
      onDrop(x, y, 'move');
    } else if (blockData) {
      const block = JSON.parse(blockData) as PlacedBlock;
      onDrop(x, y, block);
    }
  };

  const handleRightClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = layout.pageWidth / rect.width;
    const scaleY = layout.pageHeight / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    onDropEmpty(x, y);
  };

  const getColumnX = (colIndex: number): number => {
    const colWidth = (layout.pageWidth - (layout.columns - 1) * layout.columnGap) / layout.columns;
    return colIndex * (colWidth + layout.columnGap);
  };

  const colWidth = (layout.pageWidth - (layout.columns - 1) * layout.columnGap) / layout.columns;

  return (
    <div className="layout-area">
      <h3>版心区域 <span className="hint">(右键添加空白字块)</span></h3>
      <div className="svg-container">
        <svg
          viewBox={`0 0 ${layout.pageWidth} ${layout.pageHeight}`}
          className="layout-svg"
          onDrop={handleDrop}
          onDragOver={onDragOver}
          onContextMenu={handleRightClick}
        >
          <rect
            x="0"
            y="0"
            width={layout.pageWidth}
            height={layout.pageHeight}
            fill="#f5f0e6"
            stroke="#8b7355"
            strokeWidth="2"
          />

          {Array.from({ length: layout.columns }).map((_, i) => (
            <rect
              key={`col-${i}`}
              x={getColumnX(i)}
              y="10"
              width={colWidth}
              height={layout.pageHeight - 20}
              fill="none"
              stroke={layout.showColumnLine ? '#c4a77d' : 'transparent'}
              strokeWidth="1"
              strokeDasharray="4,2"
            />
          ))}

          {layout.showColumnLine && Array.from({ length: layout.columns - 1 }).map((_, i) => (
            <line
              key={`line-${i}`}
              x1={getColumnX(i + 1) - layout.columnGap / 2}
              y1="10"
              x2={getColumnX(i + 1) - layout.columnGap / 2}
              y2={layout.pageHeight - 10}
              stroke="#8b7355"
              strokeWidth="2"
            />
          ))}

          {placedBlocks.map(block => (
            <g key={block.id}>
              <foreignObject
                x={block.x - layout.charSize / 2 - 2}
                y={block.y - layout.charSize / 2 - 2}
                width={layout.charSize + 4}
                height={layout.charSize + 4}
                style={{ overflow: 'visible' }}
              >
                <div
                  xmlns="http://www.w3.org/1999/xhtml"
                  className="placed-block-wrapper"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('existingBlockId', block.id);
                    onBlockDragStart(block.id);
                  }}
                  onDoubleClick={() => onRemoveBlock(block.id)}
                  style={{
                    width: '100%',
                    height: '100%',
                    cursor: 'move',
                    transform: layout.vertical ? 'rotate(-90deg)' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: block.isEmpty ? '#e8ddd0' : '#d4c4a8',
                    border: `1px solid ${block.isEmpty ? '#b8a888' : '#6b5344'}`,
                    borderRadius: '2px',
                    borderStyle: block.isEmpty ? 'dashed' : 'solid',
                  }}
                >
                  {!block.isEmpty && (
                    <span
                      style={{
                        fontSize: `${layout.charSize * 0.8}px`,
                        color: '#2c1810',
                        fontFamily: 'SimSun, Songti SC, serif',
                      }}
                    >
                      {block.char}
                    </span>
                  )}
                </div>
              </foreignObject>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
};

export default LayoutArea;
