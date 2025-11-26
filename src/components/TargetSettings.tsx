// ============================================
// OSC送信先設定画面
// ============================================
import { useState } from 'react'
import { OscTarget } from '../types'
import './TargetSettings.css'

interface TargetSettingsProps {
  targets: OscTarget[];
  onClose: () => void;
  onAddTarget: () => void;
  onUpdateTarget: (target: OscTarget) => void;
  onDeleteTarget: (id: string) => void;
  onTestTarget: (target: OscTarget) => Promise<boolean>;
  enableRightClickResend: boolean;
  onUpdateRightClickResend: (enabled: boolean) => void;
}

export function TargetSettings({
  targets,
  onClose,
  onAddTarget,
  onUpdateTarget,
  onDeleteTarget,
  onTestTarget,
  enableRightClickResend,
  onUpdateRightClickResend,
}: TargetSettingsProps) {
  // テスト状態の管理
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, 'success' | 'error'>>({});

  // Pingテストを実行
  const handleTestTarget = async (target: OscTarget) => {
    setTestingId(target.id);
    try {
      const success = await onTestTarget(target);
      setTestResults({ ...testResults, [target.id]: success ? 'success' : 'error' });
    } catch (error) {
      setTestResults({ ...testResults, [target.id]: 'error' });
    } finally {
      setTestingId(null);
      // 3秒後に結果をクリア
      setTimeout(() => {
        setTestResults(prev => {
          const newResults = { ...prev };
          delete newResults[target.id];
          return newResults;
        });
      }, 3000);
    }
  };

  return (
    <div className="target-settings-overlay" onClick={onClose}>
      <div className="target-settings" onClick={(e) => e.stopPropagation()}>
        {/* ヘッダー */}
        <div className="target-settings-header">
          <h2>OSC送信先設定</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        {/* 送信先リスト */}
        <div className="target-settings-body">
          {targets.length === 0 ? (
            <div className="empty-message">
              送信先が設定されていません。<br />
              「➕ 送信先を追加」をクリックして追加してください。
            </div>
          ) : (
            <div className="target-list">
              {targets.map((target) => (
                <div key={target.id} className="target-item">
                  <div className="target-header">
                    <label className="target-enabled">
                      <input
                        type="checkbox"
                        checked={target.enabled}
                        onChange={(e) =>
                          onUpdateTarget({ ...target, enabled: e.target.checked })
                        }
                      />
                      <span>有効</span>
                    </label>
                    <div className="target-actions">
                      <button
                        className={`target-test-btn ${testResults[target.id] || ''}`}
                        onClick={() => handleTestTarget(target)}
                        disabled={testingId === target.id}
                        title="接続テスト"
                      >
                        {testingId === target.id ? '⏳' :
                         testResults[target.id] === 'success' ? '✅' :
                         testResults[target.id] === 'error' ? '❌' : '🔍'} テスト
                      </button>
                      <button
                        className="target-delete-btn"
                        onClick={() => onDeleteTarget(target.id)}
                        title="削除"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  <div className="target-form">
                    <div className="form-row">
                      <label>
                        名前:
                        <input
                          type="text"
                          value={target.name}
                          onChange={(e) =>
                            onUpdateTarget({ ...target, name: e.target.value })
                          }
                          placeholder="例: VRChat"
                        />
                      </label>
                    </div>

                    <div className="form-row">
                      <label>
                        Host:
                        <input
                          type="text"
                          value={target.host}
                          onChange={(e) =>
                            onUpdateTarget({ ...target, host: e.target.value })
                          }
                          placeholder="127.0.0.1"
                        />
                      </label>
                      <label>
                        Port:
                        <input
                          type="text"
                          inputMode="numeric"
                          value={target.port}
                          onChange={(e) => {
                            // 全角数字を半角に変換
                            const value = e.target.value.replace(/[０-９]/g, (s) =>
                              String.fromCharCode(s.charCodeAt(0) - 0xFEE0)
                            );
                            // 数字のみ許可（空文字も許可）
                            if (value === '' || /^\d+$/.test(value)) {
                              onUpdateTarget({ ...target, port: value === '' ? 0 : Number(value) });
                            }
                          }}
                          onKeyDown={(e) => {
                            // IMEが有効な場合は無視
                            if (e.nativeEvent.isComposing) return;
                            // 数字、Backspace、Delete、Tab、Arrow以外は無効化
                            if (
                              !/[0-9]/.test(e.key) &&
                              !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
                              !(e.ctrlKey || e.metaKey) // Ctrl/Cmd+A, Ctrl/Cmd+C などは許可
                            ) {
                              e.preventDefault();
                            }
                          }}
                          placeholder="9000"
                          style={{ imeMode: 'disabled' }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* フッター */}
        <div className="target-settings-footer">
          <button className="add-target-btn" onClick={onAddTarget}>
            ➕ 送信先を追加
          </button>
          <label className="right-click-setting">
            <input
              type="checkbox"
              checked={enableRightClickResend}
              onChange={(e) => onUpdateRightClickResend(e.target.checked)}
            />
            <span>右クリックで現在の状態を再送信</span>
          </label>
          <button className="close-target-btn" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
