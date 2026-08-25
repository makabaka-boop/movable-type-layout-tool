import { CharBlock } from '../types';

const radicals = [
  { name: '氵', chars: ['江', '河', '湖', '海', '波', '浪', '流', '清', '深', '浅'] },
  { name: '亻', chars: ['人', '他', '们', '你', '我', '作', '做', '休', '体', '何'] },
  { name: '艹', chars: ['花', '草', '茶', '菜', '苗', '英', '芳', '若', '茂', '蓝'] },
  { name: '口', chars: ['口', '吃', '喝', '叫', '听', '叶', '古', '可', '右', '号'] },
  { name: '木', chars: ['木', '林', '森', '树', '枝', '根', '桃', '李', '杏', '松'] },
  { name: '扌', chars: ['打', '把', '拉', '推', '提', '找', '招', '接', '抱', '拾'] },
  { name: '女', chars: ['女', '好', '如', '她', '妈', '妹', '姐', '娘', '姓', '始'] },
  { name: '心', chars: ['心', '思', '想', '念', '意', '志', '忘', '忽', '怎', '总'] },
];

const highFreq = ['的', '一', '是', '在', '不', '了', '有', '和', '人', '这', '中', '大', '为', '上', '个', '国', '我', '以', '要', '他', '时', '来', '用', '们', '生', '到', '作', '地', '于', '出'];

const mediumFreq = ['就', '分', '对', '成', '会', '可', '主', '发', '年', '动', '同', '工', '也', '能', '下', '过', '子', '说', '产', '种', '面', '而', '方', '后', '多', '定', '行', '学', '法', '所'];

export const generateCharBlocks = (): CharBlock[] => {
  const blocks: CharBlock[] = [];
  let id = 0;

  radicals.forEach(rad => {
    rad.chars.forEach(char => {
      blocks.push({
        id: `rad-${id++}`,
        char,
        radical: rad.name,
        frequency: 2,
        wearLevel: Math.floor(Math.random() * 5),
        fontSize: 16 + Math.floor(Math.random() * 3) * 2,
      });
    });
  });

  highFreq.forEach((char, index) => {
    blocks.push({
      id: `hf-${id++}`,
      char,
      radical: '高频',
      frequency: 3,
      wearLevel: Math.min(4, Math.floor(index / 6) + Math.floor(Math.random() * 2)),
      fontSize: 18,
    });
  });

  mediumFreq.forEach((char) => {
    blocks.push({
      id: `mf-${id++}`,
      char,
      radical: '中频',
      frequency: 2,
      wearLevel: Math.floor(Math.random() * 3),
      fontSize: 16 + Math.floor(Math.random() * 2) * 2,
    });
  });

  return blocks;
};

export const charBlocks = generateCharBlocks();
