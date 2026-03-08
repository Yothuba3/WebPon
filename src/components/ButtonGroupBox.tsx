// ============================================
// ボタングループの枠コンポーネント
// ============================================
import { CSSProperties } from 'react'
import { ButtonGroup } from '../types'
import './ButtonGroupBox.css'

interface ButtonGroupBoxProps {
  group: ButtonGroup;
  mode: 'edit' | 'play';
  onDragStart?: () => void;
  onDragEnd?: () => void;
  onEdit?: () => void;
  isDragging?: boolean;
}

export function ButtonGroupBox({
  group,
  mode,
  onDragStart,
  onDragEnd,
  onEdit,
  isDragging = false,
}: ButtonGroupBoxProps) {

  // グループの位置とサイズをCSSで指定する
  const GRID_SIZE = 60;
  const GAP = 4;
  const style: CSSProperties = {
    position: 'absolute',
    left: `${group.x * (GRID_SIZE + GAP)}px`,
    top: `${group.y * (GRID_SIZE + GAP)}px`,
    width: `${group.width * GRID_SIZE + (group.width - 1) * GAP}px`,
    height: `${group.height * GRID_SIZE + (group.height - 1) * GAP}px`,
    borderColor: group.color || '#3a7ca5',
    opacity: isDragging ? 0.5 : 1,
    pointerEvents: mode === 'play' ? 'none' : 'auto',
  };

  // クラス名の組み立て
  const classNames = [
    'button-group-box',
    mode === 'edit' ? 'editable' : '',
  ].filter(Boolean).join(' ');

  // クリック時の処理
  const handleClick = () => {
    if (mode === 'edit' && onEdit) {
      onEdit();
    }
  };

  return (
    <div
      className={classNames}
      style={style}
      onClick={handleClick}
      draggable={mode === 'edit'}
      onDragStart={(e) => {
        e.stopPropagation();
        onDragStart?.();
      }}
      onDragEnd={(e) => {
        e.stopPropagation();
        onDragEnd?.();
      }}
    >
      {/* グループ名のヘッダー */}
      <div className="group-header">
        {group.name}
      </div>
    </div>
  );
}
