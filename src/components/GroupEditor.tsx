// ============================================
// グループ編集パネルコンポーネント
// ============================================
import { useState, useEffect } from 'react'
import { ButtonGroup } from '../types'
import './GroupEditor.css'

interface GroupEditorProps {
  group: ButtonGroup;
  onUpdate: (group: ButtonGroup) => void;
  onClose: () => void;
  onDelete: () => void;
}

export function GroupEditor({
  group,
  onUpdate,
  onClose,
  onDelete,
}: GroupEditorProps) {

  const [name, setName] = useState(group.name);
  const [x, setX] = useState(group.x);
  const [y, setY] = useState(group.y);
  const [width, setWidth] = useState<number | ''>(group.width);
  const [height, setHeight] = useState<number | ''>(group.height);
  const [color, setColor] = useState(group.color || '#3a7ca5');

  // 値が変更されたら即座に更新
  useEffect(() => {
    if (width === '' || height === '') return;
    const updatedGroup: ButtonGroup = {
      ...group,
      name,
      x,
      y,
      width,
      height,
      color,
    };
    onUpdate(updatedGroup);
  }, [name, x, y, width, height, color]);

  return (
    <div className="group-editor">
      <div className="editor-header">
        <h2>グループ設定</h2>
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>

      <div className="editor-body">
        {/* グループ名 */}
        <div className="form-group">
          <label>グループ名</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="グループ名"
          />
        </div>

        {/* 位置 */}
        <div className="form-group">
          <label>位置</label>
          <div className="size-input-group">
            <div className="size-input">
              <span>X</span>
              <input
                type="number"
                value={x}
                onChange={(e) => setX(Number(e.target.value))}
              />
            </div>
            <div className="size-input">
              <span>Y</span>
              <input
                type="number"
                value={y}
                onChange={(e) => setY(Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        {/* サイズ */}
        <div className="form-group">
          <label>サイズ</label>
          <div className="size-input-group">
            <div className="size-input">
              <span>Width</span>
              <input
                type="number"
                value={width}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === '') {
                    setWidth('');
                  } else {
                    const num = Number(value);
                    setWidth(Math.max(num, 1));
                  }
                }}
                min="1"
              />
            </div>
            <div className="size-input">
              <span>Height</span>
              <input
                type="number"
                value={height}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === '') {
                    setHeight('');
                  } else {
                    const num = Number(value);
                    setHeight(Math.max(num, 1));
                  }
                }}
                min="1"
              />
            </div>
          </div>
        </div>

        {/* 色 */}
        <div className="form-group">
          <label>枠の色</label>
          <div className="color-picker-group">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
            <input
              type="text"
              className="color-text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="editor-footer">
        <button className="delete-btn" onClick={onDelete}>
          🗑️ 削除
        </button>
        <div className="footer-spacer"></div>
        <button className="cancel-btn" onClick={onClose}>
          閉じる
        </button>
      </div>
    </div>
  );
}
