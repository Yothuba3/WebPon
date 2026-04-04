// ============================================
// グリッド上のボタンコンポーネント
// ============================================
import { CSSProperties, useState } from 'react'
import { PonButton } from '../types'
import './GridButton.css'

// 📚 React解説：
// - Props（プロパティ）: 親コンポーネントから子コンポーネントにデータを渡す仕組み
// - このコンポーネントは、ボタン1つ分の表示と動作を担当します

interface GridButtonProps {
  button: PonButton;           // ボタンのデータ
  mode: 'edit' | 'play';       // 現在のモード
  isSelected?: boolean;        // このボタンが選択されているかどうか
  onDelete?: () => void;       // ボタンを削除する時の関数
  onOscSend?: () => void;      // OSCを送信する時の関数（左クリック）
  onRightClick?: () => void;   // 右クリック時の関数
  onEdit?: (e: React.MouseEvent) => void; // Editモードでクリックした時の関数（タスク2.2: イベントを渡す）
  onDragStart?: () => void;    // ドラッグ開始時の関数
  onDragEnd?: () => void;      // ドラッグ終了時の関数
  isDragging?: boolean;        // このボタンがドラッグ中かどうか
  enableRightClickResend?: boolean; // 右クリック再送信が有効かどうか
  midiAssignMode?: boolean;    // MIDIアサインモードが有効かどうか
  onMidiAssignClick?: () => void; // MIDIアサインモードでクリックした時の関数
  gridSize?: number;           // グリッドサイズ（デフォルト: 60px）
}

export function GridButton({
  button,
  mode,
  isSelected = false,
  onDelete,
  onOscSend,
  onRightClick,
  onEdit,
  onDragStart,
  onDragEnd,
  isDragging = false,
  enableRightClickResend = false,
  midiAssignMode = false,
  onMidiAssignClick,
  gridSize = 60,
}: GridButtonProps) {

  // クリック時のフラッシュ状態
  const [isFlashing, setIsFlashing] = useState(false);

  // トグルボタンがOFF状態の場合の暗さ調整
  const isToggleOff = button.isToggle && !button.toggleState;

  // シーケンス実行中かどうか
  const isSequenceRunning = button.isSequenceRunning || false;

  // ボタンの位置とサイズをCSSで指定する
  // Absolute Positioning を使って配置します
  const GAP = 4;
  const style: CSSProperties = {
    position: 'absolute',
    left: `${button.x * (gridSize + GAP)}px`,
    top: `${button.y * (gridSize + GAP)}px`,
    width: `${button.width * gridSize + (button.width - 1) * GAP}px`,
    height: `${button.height * gridSize + (button.height - 1) * GAP}px`,
    backgroundColor: button.color,
    backgroundImage: button.backgroundImage ? `url(${button.backgroundImage})` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    opacity: isDragging ? 0.5 : (isToggleOff ? 0.5 : 1),  // ドラッグ中またはトグルOFF時は半透明に
    filter: isToggleOff ? 'brightness(0.6)' : undefined,  // トグルOFF時は暗く
  };

  // ボタンがクリックされた時の処理（タスク2.2: イベントオブジェクトを受け取る）
  const handleClick = (e: React.MouseEvent) => {
    // MIDIアサインモード中は優先的にアサイン処理を実行
    if (midiAssignMode && onMidiAssignClick) {
      onMidiAssignClick();
      return;
    }

    if (mode === 'play' && onOscSend) {
      // Playモード: OSCを送信
      // フラッシュエフェクトを表示
      setIsFlashing(true);
      setTimeout(() => setIsFlashing(false), 150);
      onOscSend();
    } else if (mode === 'edit' && onEdit) {
      // Editモード: 編集パネルを開く（イベントオブジェクトを渡す）
      onEdit(e);
    }
  };

  // 右クリックされた時の処理
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (mode === 'play' && enableRightClickResend && onRightClick) {
      // Playモードで右クリック再送信が有効な場合、現在の状態を再送信
      // フラッシュエフェクトを表示
      setIsFlashing(true);
      setTimeout(() => setIsFlashing(false), 150);
      onRightClick();
    }
  };

  // クラス名の組み立て
  const classNames = [
    'grid-button',
    mode === 'edit' ? 'editable' : '',
    isSelected ? 'selected' : '',
    isToggleOff ? 'toggle-off' : '',
    button.isSequence ? 'sequence-button' : '',
    isSequenceRunning ? 'sequence-running' : '',
    isFlashing ? 'flashing' : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      data-testid={`grid-button-${button.id}`}
      className={classNames}
      style={style}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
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
      {/* トグルボタンのアイコン */}
      {button.isToggle && (
        <div className="toggle-indicator" title="トグルボタン">
          🔄
        </div>
      )}

      {/* シーケンスボタンのバッジ（Playモードのみ表示） */}
      {button.isSequence && mode === 'play' && (
        <div className="sequence-badge" title="シーケンスボタン">
          SEQ
        </div>
      )}

      {/* MIDIマッピングバッジ */}
      {button.midiMappings && button.midiMappings.length > 0 && (
        <div className="midi-badge" title={`MIDI: ${button.midiMappings.length}個のマッピング`}>
          🎹 {button.midiMappings.length}
        </div>
      )}

      {/* ボタンのラベル */}
      <span className="button-label">{button.label}</span>

      {/* シーケンス実行中の進捗表示 */}
      {isSequenceRunning && button.currentSequenceStep !== undefined && (
        <div className="sequence-progress">
          Step {button.currentSequenceStep + 1}
          {button.isToggle && button.sequenceSteps && (
            <span>/{button.toggleState ?
              (button.onSequenceSteps?.length || 0) :
              (button.offSequenceSteps?.length || 0)
            }</span>
          )}
          {!button.isToggle && button.sequenceSteps && (
            <span>/{button.sequenceSteps.length}</span>
          )}
        </div>
      )}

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
