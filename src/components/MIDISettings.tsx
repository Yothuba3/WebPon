// ============================================
// MIDI設定コンポーネント
// ============================================
import { useEffect, useState } from 'react';
import { MIDIEvent } from '../types';
import './MIDISettings.css';

interface MIDISettingsProps {
  onClose: () => void;
}

interface MIDIDeviceInfo {
  id: string;
  name: string;
  manufacturer: string;
  state: string;
}

export function MIDISettings({ onClose }: MIDISettingsProps) {
  const [midiSupported, setMidiSupported] = useState<boolean>(false);
  const [midiAccess, setMidiAccess] = useState<MIDIAccess | null>(null);
  const [devices, setDevices] = useState<MIDIDeviceInfo[]>([]);
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<Set<string>>(new Set());
  const [recentEvents, setRecentEvents] = useState<MIDIEvent[]>([]);
  const [error, setError] = useState<string>('');

  // Web MIDI API サポートチェック
  useEffect(() => {
    if (typeof navigator.requestMIDIAccess !== 'undefined') {
      setMidiSupported(true);
      initializeMIDI();
    } else {
      setMidiSupported(false);
      setError('このブラウザはWeb MIDI APIをサポートしていません。Chrome/Edge/Operaをご利用ください。');
    }
  }, []);

  // MIDI API初期化
  const initializeMIDI = async () => {
    try {
      const access = await navigator.requestMIDIAccess();
      setMidiAccess(access);
      updateDeviceList(access);

      // デバイス接続/切断の監視
      access.addEventListener('statechange', () => {
        updateDeviceList(access);
      });

      // LocalStorageから前回選択したデバイスを復元
      const saved = localStorage.getItem('selectedMidiDevices');
      if (saved) {
        setSelectedDeviceIds(new Set(JSON.parse(saved)));
      }
    } catch (err) {
      console.error('MIDI初期化エラー:', err);
      setError('MIDIデバイスへのアクセスに失敗しました。');
    }
  };

  // デバイスリスト更新
  const updateDeviceList = (access: MIDIAccess) => {
    const deviceList: MIDIDeviceInfo[] = [];
    access.inputs.forEach((input) => {
      deviceList.push({
        id: input.id,
        name: input.name || '不明なデバイス',
        manufacturer: input.manufacturer || '不明',
        state: input.state
      });
    });
    setDevices(deviceList);
  };

  // デバイス選択トグル
  const toggleDevice = (deviceId: string) => {
    const newSelection = new Set(selectedDeviceIds);
    if (newSelection.has(deviceId)) {
      newSelection.delete(deviceId);
      // イベントリスナー解除
      if (midiAccess) {
        const input = midiAccess.inputs.get(deviceId);
        if (input) {
          input.onmidimessage = null;
        }
      }
    } else {
      newSelection.add(deviceId);
      // イベントリスナー設定
      if (midiAccess) {
        const input = midiAccess.inputs.get(deviceId);
        if (input) {
          input.onmidimessage = handleMIDIMessage;
        }
      }
    }
    setSelectedDeviceIds(newSelection);
    localStorage.setItem('selectedMidiDevices', JSON.stringify([...newSelection]));
  };

  // MIDIメッセージ受信
  const handleMIDIMessage = (event: MIDIMessageEvent) => {
    if (!event.data) return;
    const [status, data1, data2] = event.data;
    const messageType = status >> 4;
    const channel = status & 0x0f;

    let midiEvent: MIDIEvent | null = null;

    // Note On (0x9)
    if (messageType === 0x9 && data2 > 0) {
      midiEvent = {
        deviceId: (event.target as MIDIInput)?.id || '',
        messageType: 'noteOn',
        channel,
        note: data1,
        velocity: data2,
        timestamp: event.timeStamp
      };
    }
    // Note Off (0x8 or Note On with velocity 0)
    else if (messageType === 0x8 || (messageType === 0x9 && data2 === 0)) {
      midiEvent = {
        deviceId: (event.target as MIDIInput)?.id || '',
        messageType: 'noteOff',
        channel,
        note: data1,
        velocity: data2,
        timestamp: event.timeStamp
      };
    }
    // Control Change (0xB)
    else if (messageType === 0xB) {
      midiEvent = {
        deviceId: (event.target as MIDIInput)?.id || '',
        messageType: 'controlChange',
        channel,
        controlNumber: data1,
        value: data2,
        timestamp: event.timeStamp
      };
    }

    if (midiEvent) {
      setRecentEvents((prev) => [midiEvent!, ...prev].slice(0, 10));
    }
  };

  // イベントタイプの日本語表示
  const getEventTypeLabel = (type: string): string => {
    switch (type) {
      case 'noteOn':
        return 'Note On';
      case 'noteOff':
        return 'Note Off';
      case 'controlChange':
        return 'CC';
      default:
        return type;
    }
  };

  // イベント詳細の表示
  const getEventDetail = (event: MIDIEvent): string => {
    if (event.messageType === 'controlChange') {
      return `CC#${event.controlNumber} = ${event.value}`;
    } else {
      return `Note ${event.note}`;
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content midi-settings" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🎹 MIDI設定</h2>
          <button className="close-button" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {!midiSupported ? (
            <div className="error-message">
              <p>{error}</p>
            </div>
          ) : (
            <>
              {/* デバイス一覧 */}
              <div className="settings-section">
                <h3>📱 MIDIデバイス</h3>
                {devices.length === 0 ? (
                  <div className="no-devices-message">
                    <p>MIDIデバイスが見つかりません</p>
                    <p className="help-text">MIDIコントローラーを接続してください</p>
                  </div>
                ) : (
                  <div className="device-list">
                    {devices.map((device) => (
                      <div
                        key={device.id}
                        className={`device-item ${selectedDeviceIds.has(device.id) ? 'selected' : ''} ${
                          device.state !== 'connected' ? 'disconnected' : ''
                        }`}
                        onClick={() => device.state === 'connected' && toggleDevice(device.id)}
                      >
                        <div className="device-info">
                          <div className="device-name">{device.name}</div>
                          <div className="device-manufacturer">{device.manufacturer}</div>
                        </div>
                        <div className="device-status">
                          {device.state === 'connected' ? (
                            selectedDeviceIds.has(device.id) ? (
                              <span className="status-badge active">有効</span>
                            ) : (
                              <span className="status-badge inactive">無効</span>
                            )
                          ) : (
                            <span className="status-badge disconnected">切断</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* イベントモニター */}
              {selectedDeviceIds.size > 0 && (
                <div className="settings-section">
                  <h3>📊 MIDIイベントモニター</h3>
                  <p className="help-text">
                    MIDIコントローラーを操作すると、受信したイベントが表示されます
                  </p>
                  <div className="event-monitor">
                    {recentEvents.length === 0 ? (
                      <div className="no-events-message">イベント待機中...</div>
                    ) : (
                      <div className="event-list">
                        {recentEvents.map((event, index) => (
                          <div key={index} className="event-item">
                            <span className={`event-type ${event.messageType}`}>
                              {getEventTypeLabel(event.messageType)}
                            </span>
                            <span className="event-channel">Ch {event.channel + 1}</span>
                            <span className="event-detail">{getEventDetail(event)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 使い方 */}
              <div className="settings-section">
                <h3>💡 使い方</h3>
                <ol className="usage-list">
                  <li>MIDIデバイスをクリックして有効化</li>
                  <li>アプリ画面で「MIDIアサインモード」をONに</li>
                  <li>アサインしたいボタンをクリック</li>
                  <li>MIDIコントローラーのボタンやノブを操作</li>
                  <li>自動的にマッピングが保存されます</li>
                </ol>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
