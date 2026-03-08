// ============================================
// MIDIアサインモードコンポーネント
// ============================================
import { useEffect, useState } from 'react';
import { MIDIAssignResult } from '../types';
import './MIDIAssignMode.css';

interface MIDIAssignModeProps {
  isActive: boolean;
  waitingForButton: boolean;
  waitingForMIDI: boolean;
  selectedButtonId: string | null;
  selectedButtonLabel: string | null;
  lastAssignResult: MIDIAssignResult | null;
  onCancel: () => void;
}

export function MIDIAssignMode({
  isActive,
  waitingForButton,
  waitingForMIDI,
  selectedButtonId,
  selectedButtonLabel,
  lastAssignResult,
  onCancel
}: MIDIAssignModeProps) {
  const [showSuccess, setShowSuccess] = useState(false);

  // アサイン成功時のアニメーション
  useEffect(() => {
    if (lastAssignResult?.success) {
      setShowSuccess(true);
      const timer = setTimeout(() => {
        setShowSuccess(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [lastAssignResult]);

  if (!isActive) {
    return null;
  }

  return (
    <>
      {/* メインバナー */}
      <div className="midi-assign-banner">
        <div className="banner-content">
          <div className="banner-icon">🎹</div>
          <div className="banner-text">
            <div className="banner-title">MIDIアサインモード</div>
            <div className="banner-status">
              {waitingForButton && (
                <span className="status-waiting">
                  ⏳ アサインするボタンをクリックしてください
                </span>
              )}
              {waitingForMIDI && selectedButtonLabel && (
                <span className="status-waiting">
                  🎛️ 「{selectedButtonLabel}」に割り当てるMIDIボタンを押してください
                </span>
              )}
            </div>
          </div>
          <button className="cancel-button" onClick={onCancel}>
            ✕ キャンセル
          </button>
        </div>
      </div>

      {/* 成功通知 */}
      {showSuccess && lastAssignResult && (
        <div className="midi-assign-success">
          <div className="success-icon">✓</div>
          <div className="success-text">
            MIDIマッピング完了!
          </div>
        </div>
      )}

      {/* エラー通知 */}
      {lastAssignResult?.error && !lastAssignResult.success && (
        <div className="midi-assign-error">
          <div className="error-icon">⚠</div>
          <div className="error-text">
            {lastAssignResult.error}
          </div>
        </div>
      )}

      {/* ヘルプオーバーレイ */}
      <div className="midi-assign-help">
        <div className="help-steps">
          <div className={`help-step ${waitingForButton ? 'active' : ''} ${selectedButtonId ? 'completed' : ''}`}>
            <div className="step-number">1</div>
            <div className="step-text">ボタンをクリック</div>
          </div>
          <div className="step-arrow">→</div>
          <div className={`help-step ${waitingForMIDI ? 'active' : ''} ${lastAssignResult?.success ? 'completed' : ''}`}>
            <div className="step-number">2</div>
            <div className="step-text">MIDIを操作</div>
          </div>
          <div className="step-arrow">→</div>
          <div className={`help-step ${lastAssignResult?.success ? 'completed' : ''}`}>
            <div className="step-number">3</div>
            <div className="step-text">完了!</div>
          </div>
        </div>
      </div>
    </>
  );
}
