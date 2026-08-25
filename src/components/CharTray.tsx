import React from 'react';
import { CharBlock } from '../types';

interface CharTrayProps {
  blocks: CharBlock[];
  onDragStart: () => void;
}

const CharTray: React.FC<CharTrayProps> = ({ blocks, onDragStart }) => {
  const groupedBlocks = blocks.reduce((acc, block) => {
    if (!acc[block.radical]) {
      acc[block.radical] = [];
    }
    acc[block.radical].push(block);
    return acc;
  }, {} as Record<string, CharBlock[]>);

  const getWearOpacity = (level: number): number => {
    return 1 - (level * 0.15);
  };

  const getWearBorder = (level: number): string => {
    const darkness = 80 - level * 15;
    return `rgb(${darkness}%, ${darkness - 5}%, ${darkness - 10}%)`;
  };

  return (
    <div className="char-tray">
      <h3>字盘</h3>
      <div className="tray-content">
        {Object.entries(groupedBlocks).map(([radical, groupBlocks]) => (
          <div key={radical} className="radical-group">
            <div className="radical-title">{radical}</div>
            <div className="char-grid">
              {groupBlocks.map(block => (
                <div
                  key={block.id}
                  className="char-block"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('block', JSON.stringify(block));
                    onDragStart();
                  }}
                  style={{
                    opacity: getWearOpacity(block.wearLevel),
                    borderColor: getWearBorder(block.wearLevel),
                    fontSize: `${block.fontSize}px`,
                  }}
                  title={`${block.char} - 磨损度: ${block.wearLevel}/4`}
                >
                  {block.char}
                  <div className="wear-indicator" style={{ width: `${(4 - block.wearLevel) * 25}%` }} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CharTray;
