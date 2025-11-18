// ============================================
// ボタン設定編集パネル
// ============================================
import { useState } from 'react'
import { PonButton } from '../types'
import './ButtonEditor.css'

// 📚 React解説：
// - このコンポーネントは、選択されたボタンの設定を編集するためのパネルです
// - 親コンポーネント(App)から受け取ったボタンデータを編集して、
//   親に変更内容を返します

interface ButtonEditorProps {
  button: PonButton | null;  // 編集中のボタン（nullの場合は何も表示しない）
  onUpdate: (button: PonButton) => void;  // 更新を親に通知する関数
  onClose: () => void;  // パネルを閉じる関数
  onCopy?: (button: PonButton) => void;  // コピーボタンを押した時の関数
}

export function ButtonEditor({ button, onUpdate, onClose, onCopy }: ButtonEditorProps) {
  // 編集中のボタンがない場合は何も表示しない
  if (!button) return null;

  // ローカルの編集用state（一時的な編集内容を保持）
  const [label, setLabel] = useState(button.label);
  const [color, setColor] = useState(button.color);
  const [width, setWidth] = useState(button.width);
  const [height, setHeight] = useState(button.height);
  const [oscAddress, setOscAddress] = useState(button.oscAddress);
  const [oscValue, setOscValue] = useState(button.oscValue);

  // 保存ボタンを押した時の処理
  const handleSave = () => {
    // サイズの最小値チェック（最小1マス）
    const validWidth = Math.max(1, Math.min(width, 12));  // 最大12マス
    const validHeight = Math.max(1, Math.min(height, 8)); // 最大8マス

    // 編集した内容で新しいボタンオブジェクトを作成
    const updatedButton: PonButton = {
      ...button,  // 既存のプロパティをコピー（id, x, y）
      label,
      color,
      width: validWidth,
      height: validHeight,
      oscAddress,
      oscValue,
    };
    onUpdate(updatedButton);  // 親コンポーネントに変更を通知
    onClose();  // パネルを閉じる
  };

  return (
    <div className="button-editor">
      <div className="editor-header">
        <h2>ボタン設定</h2>
        <button className="close-btn" onClick={onClose}>
          ✕
        </button>
      </div>

      <div className="editor-body">
        {/* ラベル入力 */}
        <div className="form-group">
          <label>ラベル</label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="ボタンの表示名"
          />
        </div>

        {/* 色選択 */}
        <div className="form-group">
          <label>色</label>
          <div className="color-picker-group">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="#4CAF50"
              className="color-text"
            />
          </div>
        </div>

        {/* サイズ設定 */}
        <div className="form-group">
          <label>サイズ（グリッド単位）</label>
          <div className="size-input-group">
            <div className="size-input">
              <span>幅:</span>
              <input
                type="number"
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                min="1"
                max="12"
              />
            </div>
            <div className="size-input">
              <span>高さ:</span>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                min="1"
                max="8"
              />
            </div>
          </div>
        </div>

        {/* OSCアドレス */}
        <div className="form-group">
          <label>OSC アドレス</label>
          <input
            type="text"
            value={oscAddress}
            onChange={(e) => setOscAddress(e.target.value)}
            placeholder="/button/1"
          />
        </div>

        {/* OSC値 */}
        <div className="form-group">
          <label>OSC 値</label>
          <input
            type="text"
            value={oscValue}
            onChange={(e) => {
              const val = e.target.value;
              // 空文字の場合はそのまま保存（バックスペースで消せるように）
              if (val === '') {
                setOscValue('');
                return;
              }
              // 数値として解釈できる場合は number 型で保存
              const numVal = Number(val);
              if (!isNaN(numVal) && val.trim() !== '') {
                setOscValue(numVal);
              } else {
                // それ以外は文字列として保存
                setOscValue(val);
              }
            }}
            placeholder="例: 1 または Hello"
          />
        </div>

        {/* 位置情報表示 */}
        <div className="info-group">
          <div className="info-item">
            <span>グリッド位置:</span>
            <span>X: {button.x}, Y: {button.y}</span>
          </div>
          <div className="info-hint">
            ドラッグ&ドロップで位置を変更できます
          </div>
        </div>
      </div>

      <div className="editor-footer">
        <button
          className="copy-btn"
          onClick={() => {
            onCopy?.(button);
            onClose();
          }}
          title="このボタンをコピー"
        >
          📋 コピー
        </button>
        <div className="footer-spacer"></div>
        <button className="cancel-btn" onClick={onClose}>
          キャンセル
        </button>
        <button className="save-btn" onClick={handleSave}>
          保存
        </button>
      </div>
    </div>
  );
}
