// ============================================
// グリッド上のボタンコンポーネント
// ============================================
import { CSSProperties } from 'react'
import { PonButton } from '../types'
import './GridButton.css'

// 📚 React解説：
// - Props（プロパティ）: 親コンポーネントから子コンポーネントにデータを渡す仕組み
// - このコンポーネントは、ボタン1つ分の表示と動作を担当します

interface GridButtonProps {
  button: PonButton;           // ボタンのデータ
  mode: 'edit' | 'play';       // 現在のモード
  onDelete?: () => void;       // ボタンを削除する時の関数
  onOscSend?: () => void;      // OSCを送信する時の関数
  onEdit?: () => void;         // Editモードでクリックした時の関数
  onDragStart?: () => void;    // ドラッグ開始時の関数
  onDragEnd?: () => void;      // ドラッグ終了時の関数
  isDragging?: boolean;        // このボタンがドラッグ中かどうか
}

export function GridButton({
  button,
  mode,
  onDelete,
  onOscSend,
  onEdit,
  onDragStart,
  onDragEnd,
  isDragging = false,
}: GridButtonProps) {

  // ボタンの位置とサイズをCSSで指定する
  // CSS Grid Layout を使って配置します
  const style: CSSProperties = {
    gridColumn: `${button.x + 1} / span ${button.width}`,
    gridRow: `${button.y + 1} / span ${button.height}`,
    backgroundColor: button.color,
    opacity: isDragging ? 0.5 : 1,  // ドラッグ中は半透明に
  };

  // ボタンがクリックされた時の処理
  const handleClick = () => {
    if (mode === 'play' && onOscSend) {
      // Playモード: OSCを送信
      onOscSend();
    } else if (mode === 'edit' && onEdit) {
      // Editモード: 編集パネルを開く
      onEdit();
    }
  };

  return (
    <div
      className={`grid-button ${mode === 'edit' ? 'editable' : ''}`}
      style={style}
      onClick={handleClick}
      draggable={mode === 'edit'}  // Editモードの時だけドラッグ可能
      onDragStart={(e) => {
        e.stopPropagation();
        onDragStart?.();
      }}
      onDragEnd={(e) => {
        e.stopPropagation();
        onDragEnd?.();
      }}
    >
      {/* ボタンのラベル */}
      <span className="button-label">{button.label}</span>

      {/* Editモードの時だけ表示される編集ボタン */}
      {mode === 'edit' && (
        <div className="edit-controls">
          <button
            className="delete-btn"
            onClick={(e) => {
              e.stopPropagation(); // 親要素へのクリック伝播を防ぐ
              onDelete?.();
            }}
            title="削除"
          >
            🗑️
          </button>
        </div>
      )}

      {/* Editモードの時にOSCアドレスを表示 */}
      {mode === 'edit' && (
        <div className="button-info">
          {button.oscAddress}
        </div>
      )}
    </div>
  );
}
