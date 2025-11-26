// ============================================
// LAN同期設定コンポーネント
// ============================================
import { useState } from 'react'
import { SyncMode, SyncClient } from '../types'
import './SyncSettings.css'

interface SyncSettingsProps {
  syncMode: SyncMode;
  syncRoomCode: string;
  syncConnected: boolean;
  syncClients: SyncClient[];
  deviceName: string;
  onClose: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (roomCode: string) => void;
  onLeaveRoom: () => void;
  onUpdateDeviceName: (name: string) => void;
}

export function SyncSettings({
  syncMode,
  syncRoomCode,
  syncConnected,
  syncClients,
  deviceName,
  onClose,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onUpdateDeviceName,
}: SyncSettingsProps) {
  const [inputRoomCode, setInputRoomCode] = useState('');

  const handleJoinRoom = () => {
    if (inputRoomCode.trim().length === 6) {
      onJoinRoom(inputRoomCode.toUpperCase());
      setInputRoomCode('');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content sync-settings" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🔄 LAN同期設定</h2>
          <button className="close-button" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* デバイス名設定 */}
          <div className="settings-section">
            <h3>デバイス名</h3>
            <input
              type="text"
              value={deviceName}
              onChange={(e) => onUpdateDeviceName(e.target.value)}
              placeholder="デバイス名を入力"
              className="device-name-input"
            />
            <p className="help-text">他のデバイスに表示される名前です</p>
          </div>

          {/* 同期状態表示 */}
          <div className="settings-section">
            <h3>同期状態</h3>
            <div className={`sync-status ${syncConnected ? 'connected' : 'disconnected'}`}>
              <span className="status-dot"></span>
              {syncMode === 'off' && '同期オフ'}
              {syncMode === 'host' && 'ホストモード（配信中）'}
              {syncMode === 'guest' && 'ゲストモード（受信中）'}
            </div>
          </div>

          {syncMode === 'off' ? (
            // 同期オフの場合: ホスト作成 or ゲスト参加
            <>
              {/* ホストモード */}
              <div className="settings-section">
                <h3>📡 ホストとして配信</h3>
                <p className="help-text">
                  ルームを作成し、他のデバイスに設定を配信します。<br />
                  このデバイスで行った変更がリアルタイムで他のデバイスに反映されます。
                </p>
                <button onClick={onCreateRoom} className="sync-button host-button">
                  ルームを作成
                </button>
              </div>

              {/* ゲストモード */}
              <div className="settings-section">
                <h3>📥 ゲストとして参加</h3>
                <p className="help-text">
                  ルームコードを入力して、ホストから設定を受信します。<br />
                  ホストが行った変更がリアルタイムでこのデバイスに反映されます。
                </p>
                <div className="join-room-controls">
                  <input
                    type="text"
                    value={inputRoomCode}
                    onChange={(e) => setInputRoomCode(e.target.value.toUpperCase())}
                    placeholder="ルームコード（6桁）"
                    maxLength={6}
                    className="room-code-input"
                  />
                  <button
                    onClick={handleJoinRoom}
                    disabled={inputRoomCode.trim().length !== 6}
                    className="sync-button guest-button"
                  >
                    参加
                  </button>
                </div>
              </div>
            </>
          ) : (
            // 同期中の場合: ルーム情報表示と離脱ボタン
            <>
              {/* ルーム情報 */}
              <div className="settings-section">
                <h3>ルーム情報</h3>
                <div className="room-info">
                  <div className="room-code-display">
                    <span className="label">ルームコード:</span>
                    <span className="room-code">{syncRoomCode}</span>
                    <button
                      className="copy-button"
                      onClick={() => {
                        navigator.clipboard.writeText(syncRoomCode);
                        console.log('ルームコードをコピーしました');
                      }}
                      title="コピー"
                    >
                      📋
                    </button>
                  </div>

                  {syncMode === 'host' && (
                    <div className="clients-list">
                      <span className="label">接続中のクライアント: {syncClients.length}台</span>
                      {syncClients.length > 0 && (
                        <ul>
                          {syncClients.map((client) => (
                            <li key={client.id}>
                              {client.name}
                              <span className="client-time">
                                {new Date(client.connectedAt).toLocaleTimeString()}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 離脱ボタン */}
              <div className="settings-section">
                <button onClick={onLeaveRoom} className="sync-button leave-button">
                  ルームから離脱
                </button>
                {syncMode === 'host' && (
                  <p className="warning-text">
                    ⚠️ ホストが離脱すると、ルームが閉じられ、全てのゲストが切断されます。
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
