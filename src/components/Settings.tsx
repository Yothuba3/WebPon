// ============================================
// アプリケーション設定画面
// ============================================
import './Settings.css'

interface SettingsProps {
  onClose: () => void;
  enableRightClickResend: boolean;
  onUpdateRightClickResend: (enabled: boolean) => void;
  oscReceivePort: number;
  onUpdateOscReceivePort: (port: number) => void;
  gridSize: number;
  onUpdateGridSize: (size: number) => void;
}

export function Settings({
  onClose,
  enableRightClickResend,
  onUpdateRightClickResend,
  oscReceivePort,
  onUpdateOscReceivePort,
  gridSize,
  onUpdateGridSize,
}: SettingsProps) {
  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings" onClick={(e) => e.stopPropagation()}>
        {/* ヘッダー */}
        <div className="settings-header">
          <h2>設定</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        {/* ボディ */}
        <div className="settings-body">
          {/* OSC受信設定セクション */}
          <div className="settings-section">
            <h3>OSC受信設定</h3>
            <div className="setting-item">
              <label className="setting-label">
                <span>受信ポート:</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={oscReceivePort}
                  onChange={(e) => {
                    // 全角数字を半角に変換
                    const value = e.target.value.replace(/[０-９]/g, (s) =>
                      String.fromCharCode(s.charCodeAt(0) - 0xFEE0)
                    );
                    // 数字のみ許可（空文字も許可）
                    if (value === '' || /^\d+$/.test(value)) {
                      onUpdateOscReceivePort(value === '' ? 9001 : Number(value));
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
                  placeholder="9001"
                  className="port-input"
                  style={{ imeMode: 'disabled' }}
                />
              </label>
              <div className="setting-description">
                外部からOSCメッセージを受信するポート番号
              </div>
            </div>
          </div>

          {/* 表示設定セクション */}
          <div className="settings-section">
            <h3>表示設定</h3>
            <div className="setting-item">
              <label className="setting-label">
                <span>グリッドサイズ:</span>
                <input
                  type="number"
                  min="20"
                  max="200"
                  value={gridSize}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '') {
                      return; // 空文字の場合は何もしない
                    }
                    const size = Number(value);
                    if (!isNaN(size) && size > 0) {
                      onUpdateGridSize(size);
                    }
                  }}
                  placeholder="60"
                  className="port-input"
                />
                <span>px</span>
              </label>
              <div className="setting-description">
                グリッド1マスのサイズ（20〜200px）
              </div>
            </div>
          </div>

          {/* 操作設定セクション */}
          <div className="settings-section">
            <h3>操作設定</h3>
            <div className="setting-item">
              <label className="setting-checkbox">
                <input
                  type="checkbox"
                  checked={enableRightClickResend}
                  onChange={(e) => onUpdateRightClickResend(e.target.checked)}
                />
                <span>右クリックで現在の状態を再送信</span>
              </label>
              <div className="setting-description">
                Playモードでボタンを右クリックした時に、現在の状態（トグルのON/OFF）を再送信します
              </div>
            </div>
          </div>
        </div>

        {/* フッター */}
        <div className="settings-footer">
          <button className="close-settings-btn" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
