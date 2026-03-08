// ============================================
// メインアプリケーションコンポーネント
// ============================================
import { useState, useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import JSZip from 'jszip'
import './App.css'
import { AppMode, PonButton, OscTarget, Preset, Page, SequenceStep, SyncMode, SyncClient, SyncMessage, OscAddressList, MIDIMapping, MIDIEvent, MIDIAssignResult, ButtonGroup } from './types'
import { GridButton } from './components/GridButton'
import { ButtonGroupBox } from './components/ButtonGroupBox'
import { ButtonEditor } from './components/ButtonEditor'
import { GroupEditor } from './components/GroupEditor'
import { TargetSettings } from './components/TargetSettings'
import { Settings } from './components/Settings'
import { PresetManager } from './components/PresetManager'
import { PageTabs } from './components/PageTabs'
import { SyncSettings } from './components/SyncSettings'
import { OscAddressManager } from './components/OscAddressManager'
import { MIDISettings } from './components/MIDISettings'
import { MIDIAssignMode } from './components/MIDIAssignMode'

// 📚 React解説：
// - useState: Reactの「状態管理」機能
//   画面の表示内容を変えたいデータを管理します
// - コンポーネント: 画面の部品（この場合はApp全体）

function App() {
  // --- 状態の定義 ---
  // useState()は [現在の値, 値を変更する関数] を返します

  // 現在のモード（edit or play）
  const [mode, setMode] = useState<AppMode>('play');

  // ページのリスト（各ページがボタン配置を持つ）
  const [pages, setPages] = useState<Page[]>([]);
  const [currentPageId, setCurrentPageId] = useState<string>('');

  // 📚 Undo&Redo用の履歴管理
  // - history: 過去の状態を保存する配列
  // - historyIndex: 現在どの時点にいるか
  const [history, setHistory] = useState<Page[][]>([[]]); // 初期状態は空の配列
  const [historyIndex, setHistoryIndex] = useState(0);
  const isUndoRedoAction = useRef(false); // Undo/Redoの操作かどうかのフラグ

  // 編集中のボタン（nullの場合は何も選択していない）
  const [selectedButton, setSelectedButton] = useState<PonButton | null>(null);

  // 編集中のグループ（nullの場合は何も選択していない）
  const [selectedGroup, setSelectedGroup] = useState<ButtonGroup | null>(null);

  // ドラッグ中のボタン（nullの場合はドラッグしていない）
  const [draggingButton, setDraggingButton] = useState<PonButton | null>(null);

  // ドラッグ中のグループ（nullの場合はドラッグしていない）
  const [draggingGroup, setDraggingGroup] = useState<ButtonGroup | null>(null);

  // ドラッグ中のプレビュー位置（nullの場合は表示しない）
  const [previewPosition, setPreviewPosition] = useState<{ x: number; y: number } | null>(null);

  // コピーしたボタン（nullの場合はコピーなし）
  const [copiedButton, setCopiedButton] = useState<PonButton | null>(null);

  // グリッドのサイズ設定
  const GRID_SIZE = 60; // 1マス=60px
  const [gridCols] = useState(12); // 横のマス数（表示用、実際は無限）
  const [gridRows] = useState(8);  // 縦のマス数（表示用、実際は無限）

  // 無限ズーム・パン機能
  const [zoom, setZoom] = useState(1.0); // ズームレベル (0.25 ~ 4.0)
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 }); // パンオフセット (px)
  const [isPanning, setIsPanning] = useState(false); // 中ボタンドラッグ中
  const [panStart, setPanStart] = useState({ x: 0, y: 0 }); // パン開始位置
  const gridContainerRef = useRef<HTMLDivElement>(null);

  // WebRTC設定（Socket.IO経由）
  const [rtcHost, setRtcHost] = useState('localhost');
  const [rtcPort, setRtcPort] = useState(8000);

  // 📚 WebRTC風通信解説：
  // - Socket.IO: 低遅延なWebSocket通信
  // - 本来はWebRTC DataChannelを使いたいが、サーバー側の実装が複雑
  // - Socket.IOで十分低遅延な通信が可能
  const socket = useRef<Socket | null>(null);
  const [rtcConnected, setRtcConnected] = useState(false);

  // OSC送信先の管理
  const [targets, setTargets] = useState<OscTarget[]>([
    { id: 'default', name: 'Default', host: 'localhost', port: 9000, enabled: true }
  ]);
  const [showTargetSettings, setShowTargetSettings] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showSyncSettings, setShowSyncSettings] = useState(false);
  const [showOscAddressManager, setShowOscAddressManager] = useState(false);

  // 右クリック再送信設定
  const [enableRightClickResend, setEnableRightClickResend] = useState(false);

  // OSC受信ポート設定
  const [oscReceivePort, setOscReceivePort] = useState(9001);

  // シーケンス実行管理
  const [executingSequenceId, setExecutingSequenceId] = useState<string | null>(null);
  const cancelSequenceRef = useRef(false);
  const sequenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // プリセット管理
  const [presets, setPresets] = useState<Preset[]>([]);
  const [currentPresetId, setCurrentPresetId] = useState<string>('');

  // OSC送信フラッシュ効果
  const [isFlashing, setIsFlashing] = useState(false);

  // LAN同期機能
  const [syncMode, setSyncMode] = useState<SyncMode>('off');
  const [syncRoomCode, setSyncRoomCode] = useState<string>('');
  const [syncConnected, setSyncConnected] = useState(false);
  const [syncClients, setSyncClients] = useState<SyncClient[]>([]);
  const [deviceName, setDeviceName] = useState<string>('WebPon Client');
  const syncModeRef = useRef<SyncMode>('off'); // 最新のsyncModeを参照するためのref

  // OSCアドレスリスト
  const [oscAddressList, setOscAddressList] = useState<OscAddressList | null>(null);

  // MIDI機能
  const [showMidiSettings, setShowMidiSettings] = useState(false);
  const [midiAccess, setMidiAccess] = useState<MIDIAccess | null>(null);
  const [midiAssignMode, setMidiAssignMode] = useState(false);
  const [midiAssignWaitingForButton, setMidiAssignWaitingForButton] = useState(false);
  const [midiAssignWaitingForMIDI, setMidiAssignWaitingForMIDI] = useState(false);
  const [midiAssignSelectedButtonId, setMidiAssignSelectedButtonId] = useState<string | null>(null);
  const [midiAssignResult, setMidiAssignResult] = useState<MIDIAssignResult | null>(null);
  const selectedMidiDevicesRef = useRef<Set<string>>(new Set());

  // 現在のページを取得
  const currentPage = pages.find(p => p.id === currentPageId);
  const buttons = currentPage?.buttons || [];
  const groups = currentPage?.groups || [];

  // syncModeが変更されたらrefも更新
  useEffect(() => {
    syncModeRef.current = syncMode;
    console.log('🔄 syncMode更新:', syncMode);
  }, [syncMode]);

  // --- 履歴管理 ---

  // ページが変更されるたびに履歴に追加
  useEffect(() => {
    // Undo/Redoの操作中は履歴を追加しない
    if (isUndoRedoAction.current) {
      isUndoRedoAction.current = false;
      return;
    }

    // 現在のインデックスより後ろの履歴を削除（新しい分岐を作る）
    const newHistory = history.slice(0, historyIndex + 1);
    // 新しい状態を追加
    newHistory.push([...pages]);

    // 履歴の最大数を制限（100個まで）
    if (newHistory.length > 100) {
      newHistory.shift();
    } else {
      setHistoryIndex(historyIndex + 1);
    }

    setHistory(newHistory);
  }, [pages]);

  // --- Socket.IO初期化 ---

  useEffect(() => {
    // 📚 Socket.IO解説：
    // - WebSocketベースの双方向通信
    // - 自動再接続機能
    // - 低遅延で確実な通信

    const socketClient = io(`http://${rtcHost}:${rtcPort}`);

    // 接続成功時
    socketClient.on('connect', () => {
      console.log('✅ Socket.IO接続成功');
      setRtcConnected(true);
    });

    // サーバーからの接続完了通知
    socketClient.on('connected', () => {
      console.log('✅ サーバーとの通信確立');
    });

    // 切断時
    socketClient.on('disconnect', () => {
      console.log('Socket.IO接続終了');
      setRtcConnected(false);
    });

    // エラー時
    socketClient.on('connect_error', (error: Error) => {
      console.error('Socket.IO接続エラー:', error);
      setRtcConnected(false);
    });

    // OSC受信時
    socketClient.on('osc-received', (data: { address: string; args: any[] }) => {
      handleOscReceived(data.address, data.args);
    });

    // --- LAN同期機能のイベントハンドラ ---

    // ルームが閉じられた（ホストが離脱）
    socketClient.on('room-closed', () => {
      console.log('🚪 ルームが閉じられました');
      setSyncMode('off');
      syncModeRef.current = 'off'; // refも更新
      setSyncRoomCode('');
      setSyncConnected(false);
      setSyncClients([]);
    });

    // 新しいゲストが参加（ホストのみ受信）
    socketClient.on('guest-joined', (data: { guestId: string; guestName: string; timestamp: string }) => {
      console.log('👥 新しいゲストが参加:', data.guestName);
      setSyncClients(prev => [
        ...prev,
        { id: data.guestId, name: data.guestName, connectedAt: data.timestamp }
      ]);
    });

    // ゲストが離脱（ホストのみ受信）
    socketClient.on('guest-left', (data: { guestId: string }) => {
      console.log('👋 ゲストが離脱:', data.guestId);
      setSyncClients(prev => prev.filter(client => client.id !== data.guestId));
    });

    // 状態が同期された（ゲストのみ受信）
    socketClient.on('state-synced', (data: { syncMessage: SyncMessage; timestamp: string }) => {
      console.log('📥 state-syncedイベントを受信:', data);
      console.log('  - メッセージタイプ:', data.syncMessage.type);
      console.log('  - データ:', data.syncMessage.data);
      console.log('  - 現在のsyncMode:', syncMode);
      handleSyncReceived(data.syncMessage);
    });

    // useRefに保存
    socket.current = socketClient;

    // クリーンアップ
    return () => {
      if (socket.current) {
        socket.current.disconnect();
        socket.current = null;
      }
    };
  }, [rtcHost, rtcPort]);

  // --- プリセット初期化 ---

  useEffect(() => {
    // 旧形式から新形式へのマイグレーション
    const migratePreset = (preset: any): Preset => {
      if ('buttons' in preset && !('pages' in preset)) {
        // 旧形式（buttons）→ 新形式（pages）
        const migratedPreset: Preset = {
          ...preset,
          pages: [{
            id: `page-${Date.now()}`,
            name: 'メイン',
            buttons: preset.buttons || [],
            groups: []
          }]
        };
        delete (migratedPreset as any).buttons;
        return migratedPreset;
      }
      // groupsプロパティがないページには空配列を追加
      if (preset.pages) {
        preset.pages = preset.pages.map((page: any) => ({
          ...page,
          groups: page.groups || []
        }));
      }
      return preset;
    };

    // LocalStorageからプリセットを読み込む
    const loadPresets = () => {
      try {
        const saved = localStorage.getItem('webpon-presets');
        const savedCurrentId = localStorage.getItem('webpon-current-preset');

        if (saved) {
          const loadedPresets: any[] = JSON.parse(saved);
          if (loadedPresets.length > 0) {
            // マイグレーションを実行
            const migratedPresets = loadedPresets.map(migratePreset);
            setPresets(migratedPresets);

            // マイグレーション後、LocalStorageを更新して保存
            localStorage.setItem('webpon-presets', JSON.stringify(migratedPresets));

            // 保存されていた現在のプリセットIDを復元
            if (savedCurrentId && migratedPresets.find(p => p.id === savedCurrentId)) {
              setCurrentPresetId(savedCurrentId);
              const currentPreset = migratedPresets.find(p => p.id === savedCurrentId);
              if (currentPreset) {
                setPages(currentPreset.pages);
                setCurrentPageId(currentPreset.pages[0]?.id || '');
                setTargets(currentPreset.targets);
              }
            } else {
              // 保存されたIDが見つからない場合は最初のプリセットを使用
              setCurrentPresetId(migratedPresets[0].id);
              setPages(migratedPresets[0].pages);
              setCurrentPageId(migratedPresets[0].pages[0]?.id || '');
              setTargets(migratedPresets[0].targets);
            }
            return;
          }
        }

        // LocalStorageに何もない場合、デフォルトプリセットを作成
        const defaultPageId = `page-${Date.now()}`;
        const defaultPreset: Preset = {
          id: `preset-${Date.now()}`,
          name: 'デフォルト',
          pages: [{
            id: defaultPageId,
            name: 'メイン',
            buttons: [],
            groups: []
          }],
          targets: [{ id: 'default', name: 'Default', host: 'localhost', port: 9000, enabled: true }],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        setPresets([defaultPreset]);
        setCurrentPresetId(defaultPreset.id);
        setPages(defaultPreset.pages);
        setCurrentPageId(defaultPageId);
        setTargets(defaultPreset.targets);
      } catch (error) {
        console.error('プリセット読込エラー:', error);
        // エラー時はデフォルトプリセットを作成
        const defaultPageId = `page-${Date.now()}`;
        const defaultPreset: Preset = {
          id: `preset-${Date.now()}`,
          name: 'デフォルト',
          pages: [{
            id: defaultPageId,
            name: 'メイン',
            buttons: [],
            groups: []
          }],
          targets: [{ id: 'default', name: 'Default', host: 'localhost', port: 9000, enabled: true }],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setPresets([defaultPreset]);
        setCurrentPresetId(defaultPreset.id);
        setPages(defaultPreset.pages);
        setCurrentPageId(defaultPageId);
      }
    };

    loadPresets();
  }, []); // 初回のみ実行

  // --- OSCアドレスリスト初期化 ---

  useEffect(() => {
    // LocalStorageからOSCアドレスリストを読み込む
    const loadOscAddressList = () => {
      try {
        const saved = localStorage.getItem('webpon-osc-address-list');
        if (saved) {
          const list: OscAddressList = JSON.parse(saved);
          setOscAddressList(list);
          console.log(`OSCアドレスリスト「${list.metadata.applicationName || 'Unknown'}」を読み込みました`);
        }
      } catch (error) {
        console.error('OSCアドレスリスト読込エラー:', error);
      }
    };

    loadOscAddressList();
  }, []); // 初回のみ実行

  // OSCアドレスリストが変更されたらLocalStorageに保存
  useEffect(() => {
    if (oscAddressList) {
      try {
        localStorage.setItem('webpon-osc-address-list', JSON.stringify(oscAddressList));
      } catch (error) {
        console.error('OSCアドレスリスト保存エラー:', error);
      }
    }
  }, [oscAddressList]);

  // --- MIDI初期化 ---

  useEffect(() => {
    // Web MIDI API サポートチェック
    if (!navigator.requestMIDIAccess) {
      console.warn('⚠️ Web MIDI APIがサポートされていません');
      return;
    }

    // MIDI API初期化
    const initMIDI = async () => {
      try {
        const access = await navigator.requestMIDIAccess();
        setMidiAccess(access);
        console.log('✅ MIDI API初期化成功');

        // LocalStorageから選択デバイスを復元
        const saved = localStorage.getItem('selectedMidiDevices');
        if (saved) {
          const deviceIds = JSON.parse(saved);
          selectedMidiDevicesRef.current = new Set(deviceIds);

          // 復元したデバイスにイベントリスナーを設定
          deviceIds.forEach((deviceId: string) => {
            const input = access.inputs.get(deviceId);
            if (input && input.state === 'connected') {
              input.onmidimessage = handleMIDIMessage;
              console.log('🎹 MIDIデバイスを復元:', input.name);
            }
          });
        }

        // デバイス接続/切断の監視
        access.addEventListener('statechange', (e: Event) => {
          const event = e as MIDIConnectionEvent;
          if (event.port && event.port.type === 'input') {
            console.log(`🎹 MIDIデバイス状態変更: ${event.port.name} - ${event.port.state}`);

            // 選択済みデバイスが接続された場合、イベントリスナーを設定
            if (event.port.state === 'connected' && selectedMidiDevicesRef.current.has(event.port.id)) {
              (event.port as MIDIInput).onmidimessage = handleMIDIMessage;
            }
          }
        });
      } catch (err) {
        console.error('❌ MIDI初期化エラー:', err);
      }
    };

    initMIDI();
  }, []);

  // --- キーボードショートカット（Shift+F でフィット） ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Shift+F でフィット
      if (e.shiftKey && e.key === 'F') {
        e.preventDefault();
        fitToContent();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [buttons]);

  // 全ボタンが収まるようにズーム・パンを調整
  const fitToContent = () => {
    if (buttons.length === 0) {
      // ボタンがない場合はリセット
      setZoom(1.0);
      setPanOffset({ x: 0, y: 0 });
      return;
    }

    // 全ボタンのバウンディングボックスを計算
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    buttons.forEach(btn => {
      minX = Math.min(minX, btn.x);
      minY = Math.min(minY, btn.y);
      maxX = Math.max(maxX, btn.x + btn.width);
      maxY = Math.max(maxY, btn.y + btn.height);
    });

    // マージンを追加（グリッド単位）
    const margin = 2;
    minX -= margin;
    minY -= margin;
    maxX += margin;
    maxY += margin;

    // ワールド座標でのサイズ（ピクセル）
    const contentWidth = (maxX - minX) * (GRID_SIZE + 4);
    const contentHeight = (maxY - minY) * (GRID_SIZE + 4);

    // コンテナのサイズを取得
    if (!gridContainerRef.current) return;
    const containerRect = gridContainerRef.current.getBoundingClientRect();
    const containerWidth = containerRect.width;
    const containerHeight = containerRect.height;

    // フィットするズームレベルを計算（マージン10%）
    const zoomX = (containerWidth * 0.9) / contentWidth;
    const zoomY = (containerHeight * 0.9) / contentHeight;
    let newZoom = Math.min(zoomX, zoomY);

    // ズーム範囲を制限
    newZoom = Math.max(0.25, Math.min(4.0, newZoom));

    // コンテンツを中央に配置するためのパンオフセットを計算
    const contentCenterX = (minX + maxX) / 2 * (GRID_SIZE + 4);
    const contentCenterY = (minY + maxY) / 2 * (GRID_SIZE + 4);

    const newPanX = containerWidth / 2 - contentCenterX * newZoom;
    const newPanY = containerHeight / 2 - contentCenterY * newZoom;

    setZoom(newZoom);
    setPanOffset({ x: newPanX, y: newPanY });
  };

  // --- プリセット自動保存 ---

  useEffect(() => {
    // プリセットが初期化されていない場合は保存しない
    if (presets.length === 0 || !currentPresetId) return;

    // 現在のプリセットを更新
    const updatedPresets = presets.map(preset => {
      if (preset.id === currentPresetId) {
        return {
          ...preset,
          pages: [...pages],
          targets: [...targets],
          updatedAt: new Date().toISOString(),
        };
      }
      return preset;
    });

    setPresets(updatedPresets);
  }, [pages, targets]); // pages または targets が変更されたら自動保存

  // プリセットが変更されたらLocalStorageに保存
  useEffect(() => {
    if (presets.length > 0) {
      try {
        localStorage.setItem('webpon-presets', JSON.stringify(presets));
        localStorage.setItem('webpon-current-preset', currentPresetId);
      } catch (error) {
        console.error('プリセット保存エラー:', error);
      }
    }
  }, [presets, currentPresetId]);

  // --- キーボードショートカット ---

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 入力フィールドにフォーカスがある場合はショートカットを無効化
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }

      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const ctrlKey = isMac ? e.metaKey : e.ctrlKey;

      // 矢印キー: ページ切り替え（Editモード・Playモード両方で有効）
      const currentIndex = pages.findIndex(p => p.id === currentPageId);

      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault();
        handleSelectPage(pages[currentIndex - 1].id);
      } else if (e.key === 'ArrowRight' && currentIndex < pages.length - 1) {
        e.preventDefault();
        handleSelectPage(pages[currentIndex + 1].id);
      }

      // 以下はEditモードのみ
      if (mode !== 'edit') return;

      // Ctrl+C / Cmd+C: コピー
      if (ctrlKey && e.key === 'c' && selectedButton) {
        e.preventDefault();
        copyButton(selectedButton);
      }

      // Ctrl+V / Cmd+V: ペースト
      if (ctrlKey && e.key === 'v' && copiedButton) {
        e.preventDefault();
        pasteButton();
      }

      // Ctrl+Z / Cmd+Z: Undo
      if (ctrlKey && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }

      // Ctrl+Shift+Z / Cmd+Shift+Z または Ctrl+Y / Cmd+Y: Redo
      if ((ctrlKey && e.shiftKey && e.key === 'z') || (ctrlKey && e.key === 'y')) {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    // クリーンアップ: コンポーネントがアンマウントされる時にリスナーを削除
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mode, selectedButton, copiedButton, historyIndex, history, pages, currentPageId]);

  // --- ヘルパー関数 ---

  // 2つのボタンが重なっているかチェック
  const isOverlapping = (btn1: { x: number; y: number; width: number; height: number }, btn2: PonButton): boolean => {
    return !(
      btn1.x + btn1.width <= btn2.x ||  // btn1が左側
      btn1.x >= btn2.x + btn2.width ||  // btn1が右側
      btn1.y + btn1.height <= btn2.y || // btn1が上側
      btn1.y >= btn2.y + btn2.height    // btn1が下側
    );
  };

  // 空いている位置を探す関数（無限グリッド対応）
  const findEmptyPosition = (width: number, height: number): { x: number; y: number } | null => {
    // ボタンがない場合は(0,0)に配置
    if (buttons.length === 0) {
      return { x: 0, y: 0 };
    }

    // 既存のボタンの配置範囲を取得
    const maxX = Math.max(...buttons.map(btn => btn.x + btn.width));
    const maxY = Math.max(...buttons.map(btn => btn.y + btn.height));

    // 探索範囲を決定（既存のボタンの範囲 + 余裕を持たせる）
    const searchWidth = Math.max(gridCols, maxX + 10);
    const searchHeight = Math.max(gridRows, maxY + 10);

    // グリッドを走査して空いている位置を探す
    for (let y = 0; y <= searchHeight; y++) {
      for (let x = 0; x <= searchWidth; x++) {
        const testButton = { x, y, width, height };
        // 既存のボタンと重なっていないかチェック
        const hasOverlap = buttons.some(btn => isOverlapping(testButton, btn));
        if (!hasOverlap) {
          return { x, y };
        }
      }
    }

    // それでも見つからない場合は、既存ボタンの右側に配置
    return { x: maxX + 1, y: 0 };
  };

  // --- イベントハンドラー（ユーザーの操作に反応する関数）---

  // モードを切り替える関数
  const toggleMode = () => {
    setMode(mode === 'edit' ? 'play' : 'edit');
  };

  // Undo機能
  const undo = () => {
    if (historyIndex > 0) {
      isUndoRedoAction.current = true;
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setPages(history[newIndex]);
      console.log('Undo実行');
    }
  };

  // Redo機能
  const redo = () => {
    if (historyIndex < history.length - 1) {
      isUndoRedoAction.current = true;
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setPages(history[newIndex]);
      console.log('Redo実行');
    }
  };

  // 現在のページのボタンを更新するヘルパー関数
  const updateCurrentPageButtons = (newButtons: PonButton[]) => {
    const updatedPages = pages.map(page =>
      page.id === currentPageId
        ? { ...page, buttons: newButtons }
        : page
    );
    setPages(updatedPages);

    // ホストモードの場合は配信
    if (syncMode === 'host') {
      const updatedPage = updatedPages.find(p => p.id === currentPageId);
      if (updatedPage) {
        broadcastState({
          type: 'page-update',
          data: updatedPage,
          timestamp: new Date().toISOString()
        });
      }
    }
  };

  // 新しいボタンを追加する関数
  const addButton = () => {
    const width = 2;
    const height = 1;

    // 空いている位置を探す
    const position = findEmptyPosition(width, height);

    if (!position) {
      console.warn('グリッドに空きスペースがありません。既存のボタンを削除するか、グリッドサイズを大きくしてください。');
      return;
    }

    const newButton: PonButton = {
      id: `button-${Date.now()}`, // ユニークなIDを生成
      label: 'New Button',
      x: position.x,
      y: position.y,
      width,
      height,
      color: '#4CAF50',
      oscAddress: '/button/new',
      oscValue: 1,
    };
    updateCurrentPageButtons([...buttons, newButton]); // 既存のボタンに新しいボタンを追加
  };

  // ボタンを削除する関数
  const deleteButton = (id: string) => {
    updateCurrentPageButtons(buttons.filter(btn => btn.id !== id));
  };

  // ボタンを更新する関数
  const updateButton = (updatedButton: PonButton) => {
    updateCurrentPageButtons(buttons.map(btn =>
      btn.id === updatedButton.id ? updatedButton : btn
    ));
  };

  // --- グループ管理関数 ---

  // グループを追加する関数
  const addGroup = () => {
    const newGroup: ButtonGroup = {
      id: `group-${Date.now()}`,
      name: 'New Group',
      x: 0,
      y: 0,
      width: 4,
      height: 3,
      color: '#3a7ca5',
    };
    const updatedGroups = [...groups, newGroup];
    const updatedPage: Page = {
      ...currentPage!,
      groups: updatedGroups,
    };
    setPages(pages.map(p => p.id === currentPageId ? updatedPage : p));
    setSelectedGroup(newGroup);
  };

  // グループを削除する関数
  const deleteGroup = (id: string) => {
    const updatedGroups = groups.filter(g => g.id !== id);
    const updatedPage: Page = {
      ...currentPage!,
      groups: updatedGroups,
    };
    setPages(pages.map(p => p.id === currentPageId ? updatedPage : p));
    setSelectedGroup(null);
  };

  // グループを更新する関数
  const updateGroup = (updatedGroup: ButtonGroup) => {
    const updatedGroups = groups.map(g =>
      g.id === updatedGroup.id ? updatedGroup : g
    );
    const updatedPage: Page = {
      ...currentPage!,
      groups: updatedGroups,
    };
    setPages(pages.map(p => p.id === currentPageId ? updatedPage : p));
  };

  // --- ページ管理関数 ---

  // ページ作成
  const handleCreatePage = (name: string) => {
    const newPage: Page = {
      id: `page-${Date.now()}`,
      name,
      buttons: [],
      groups: []
    };
    setPages([...pages, newPage]);
    setCurrentPageId(newPage.id);

    // ホストモードの場合は配信
    if (syncMode === 'host') {
      broadcastState({
        type: 'page-add',
        data: newPage,
        timestamp: new Date().toISOString()
      });
    }
  };

  // ページ削除
  const handleDeletePage = (pageId: string) => {
    if (pages.length <= 1) {
      console.warn('最後のページは削除できません');
      return;
    }

    const filteredPages = pages.filter(p => p.id !== pageId);
    setPages(filteredPages);

    // 削除したのが現在のページの場合、別のページに切り替え
    if (pageId === currentPageId && filteredPages.length > 0) {
      setCurrentPageId(filteredPages[0].id);
    }

    // ホストモードの場合は配信
    if (syncMode === 'host') {
      broadcastState({
        type: 'page-delete',
        data: { id: pageId },
        timestamp: new Date().toISOString()
      });
    }
  };

  // ページ名変更
  const handleRenamePage = (pageId: string, newName: string) => {
    const updatedPages = pages.map(page =>
      page.id === pageId
        ? { ...page, name: newName }
        : page
    );
    setPages(updatedPages);

    // ホストモードの場合は配信
    if (syncMode === 'host') {
      const updatedPage = updatedPages.find(p => p.id === pageId);
      if (updatedPage) {
        broadcastState({
          type: 'page-update',
          data: updatedPage,
          timestamp: new Date().toISOString()
        });
      }
    }
  };

  // ページ切り替え
  const handleSelectPage = (pageId: string) => {
    setCurrentPageId(pageId);

    // ホストモードの場合は配信
    if (syncMode === 'host') {
      broadcastState({
        type: 'settings-update',
        data: { currentPageId: pageId },
        timestamp: new Date().toISOString()
      });
    }
  };

  // --- プリセット管理関数 ---

  // プリセット選択
  const handleSelectPreset = (presetId: string) => {
    const preset = presets.find(p => p.id === presetId);
    if (preset) {
      setCurrentPresetId(presetId);

      // トグルボタンの状態を初期化
      const initializedPages = preset.pages.map(page => ({
        ...page,
        buttons: page.buttons.map(button => {
          if (button.isToggle) {
            return {
              ...button,
              toggleState: button.defaultToggleState ?? false
            };
          }
          return button;
        })
      }));

      setPages(initializedPages);
      setCurrentPageId(preset.pages[0]?.id || '');
      setTargets(preset.targets);
    }
  };

  // プリセット作成
  const handleCreatePreset = (name: string) => {
    const defaultPageId = `page-${Date.now()}`;
    const newPreset: Preset = {
      id: `preset-${Date.now()}`,
      name,
      pages: [{
        id: defaultPageId,
        name: 'メイン',
        buttons: []
      }],
      targets: [{ id: 'default', name: 'Default', host: 'localhost', port: 9000, enabled: true }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setPresets([...presets, newPreset]);
    setCurrentPresetId(newPreset.id);
    setPages(newPreset.pages);
    setCurrentPageId(defaultPageId);
    setTargets(newPreset.targets);
  };

  // プリセット削除
  const handleDeletePreset = (presetId: string) => {
    const filteredPresets = presets.filter(p => p.id !== presetId);
    setPresets(filteredPresets);

    // 削除したのが現在のプリセットの場合、別のプリセットに切り替え
    if (presetId === currentPresetId && filteredPresets.length > 0) {
      setCurrentPresetId(filteredPresets[0].id);
      setPages(filteredPresets[0].pages);
      setCurrentPageId(filteredPresets[0].pages[0]?.id || '');
      setTargets(filteredPresets[0].targets);
    }
  };

  // プリセット名変更
  const handleRenamePreset = (presetId: string, newName: string) => {
    setPresets(presets.map(preset =>
      preset.id === presetId
        ? { ...preset, name: newName, updatedAt: new Date().toISOString() }
        : preset
    ));
  };

  // プリセットエクスポート（ZIP形式）
  const handleExportPreset = async (presetId: string) => {
    const preset = presets.find(p => p.id === presetId);
    if (!preset) return;

    try {
      // ZIPファイルを作成
      const zip = new JSZip();

      // preset.jsonを追加（UTF-8エンコーディング）
      const presetJson = JSON.stringify(preset, null, 2);
      zip.file('preset.json', presetJson);

      // 将来的にassets/フォルダを追加可能
      // zip.folder('assets');

      // ZIPをBlobとして生成
      const blob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 9 }
      });

      // ダウンロード
      const exportFileDefaultName = `${preset.name}-${new Date().toISOString().split('T')[0]}.webpon`;
      const url = URL.createObjectURL(blob);
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', url);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();

      // メモリ解放
      URL.revokeObjectURL(url);

      console.log(`プリセット「${preset.name}」を${exportFileDefaultName}としてエクスポートしました。`);
    } catch (error) {
      console.error('エクスポートエラー:', error);
    }
  };

  // プリセットインポート（ZIP形式対応）
  const handleImportPreset = async (file: File) => {
    try {
      let importedPreset: any;

      // 拡張子で判定
      if (file.name.endsWith('.webpon')) {
        // ZIP形式（.webpon）
        const arrayBuffer = await file.arrayBuffer();
        const zip = await JSZip.loadAsync(arrayBuffer);

        // preset.jsonを読み込み
        const presetFile = zip.file('preset.json');
        if (!presetFile) {
          console.error('インポートエラー: preset.jsonが見つかりません。');
          return;
        }

        const presetJson = await presetFile.async('string');
        importedPreset = JSON.parse(presetJson);

        console.log('.webponファイルを読み込みました。');
      } else if (file.name.endsWith('.json')) {
        // 旧形式のJSON（後方互換性）
        const text = await file.text();
        importedPreset = JSON.parse(text);

        console.log('JSONファイルを読み込みました（旧形式）。');
      } else {
        console.error('インポートエラー: サポートされていないファイル形式です。');
        return;
      }

      // マイグレーション処理
      let migratedPreset: Preset;
      if ('buttons' in importedPreset && !('pages' in importedPreset)) {
        // 旧形式 → 新形式
        migratedPreset = {
          ...importedPreset,
          id: `preset-${Date.now()}`,
          pages: [{
            id: `page-${Date.now()}`,
            name: 'メイン',
            buttons: importedPreset.buttons || [],
            groups: []
          }],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        delete (migratedPreset as any).buttons;
      } else {
        // 新形式
        migratedPreset = {
          ...importedPreset,
          id: `preset-${Date.now()}`,
          pages: (importedPreset.pages || []).map((page: any) => ({
            ...page,
            groups: page.groups || []
          })),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }

      setPresets([...presets, migratedPreset]);
      setCurrentPresetId(migratedPreset.id);
      setPages(migratedPreset.pages);
      setCurrentPageId(migratedPreset.pages[0]?.id || '');
      setTargets(migratedPreset.targets);

      console.log(`プリセット「${migratedPreset.name}」をインポートしました。`);
    } catch (error) {
      console.error('インポートエラー:', error);
      console.error('ファイルの読み込みに失敗しました。正しい形式のプリセットファイルか確認してください。');
    }
  };

  // OSCアドレスリストインポート
  const handleImportOscAddressList = async (file: File) => {
    try {
      const text = await file.text();
      const list: OscAddressList = JSON.parse(text);

      // バージョンチェック
      if (list.version !== '1.0') {
        console.warn('未知のバージョン:', list.version);
      }

      // 必須フィールドのチェック
      if (!list.metadata || !list.oscAddresses) {
        throw new Error('無効なOSCアドレスリスト形式です');
      }

      setOscAddressList(list);
      console.log(`✅ OSCアドレスリスト「${list.metadata.applicationName || 'Unknown'}」をインポートしました`);
      console.log(`📊 ${list.oscAddresses.length}個のアドレスが追加されました`);

      // カテゴリ情報を表示
      if (list.metadata.categories && list.metadata.categories.length > 0) {
        const categoryInfo = list.metadata.categories.map(cat => `${cat.name}(${list.oscAddresses.filter(addr => addr.category === cat.id).length})`).join(', ');
        console.log(`🏷️ カテゴリ: ${categoryInfo}`);
      }
    } catch (error) {
      console.error('❌ OSCアドレスリストインポートエラー:', error);
      alert('OSCアドレスリストの読み込みに失敗しました。正しい形式のJSONファイルか確認してください。');
    }
  };

  // OSCアドレスリストクリア
  const handleClearOscAddressList = () => {
    setOscAddressList(null);
    localStorage.removeItem('webpon-osc-address-list');
    console.log('OSCアドレスリストをクリアしました');
  };

  // OSC受信値を真偽値に変換する関数
  const oscValueToBoolean = (args: any[]): boolean => {
    if (!args || args.length === 0) return true; // 引数なしは真とみなす

    const firstArg = args[0];
    const value = firstArg.value !== undefined ? firstArg.value : firstArg;

    // 数値の場合
    if (typeof value === 'number') {
      return value !== 0;
    }

    // 真偽値の場合
    if (typeof value === 'boolean') {
      return value;
    }

    // 文字列の場合
    if (typeof value === 'string') {
      const lower = value.toLowerCase();
      return lower === 'true' || lower === '1' || lower === 'on';
    }

    // その他は真とみなす
    return true;
  };

  // OSC受信ハンドラー
  const handleOscReceived = (address: string, args: any[]) => {
    console.log(`📥 OSC受信処理: ${address}`, args);

    // 現在のページのボタンから該当するボタンを探す
    const currentPage = pages.find(p => p.id === currentPageId);
    if (!currentPage) return;

    const matchingButtons = currentPage.buttons.filter(
      button => button.receiveOscEnabled && button.receiveOscAddress === address
    );

    if (matchingButtons.length === 0) {
      console.log(`  → マッチするボタンなし`);
      return;
    }

    // 受信した値を真偽値に変換
    const receivedValue = oscValueToBoolean(args);
    console.log(`  → マッチ: ${matchingButtons.length}個のボタン, 値: ${receivedValue}`);

    // マッチしたボタンそれぞれに対して処理
    matchingButtons.forEach(button => {
      // フラッシュ効果
      setIsFlashing(true);
      setTimeout(() => setIsFlashing(false), 150);

      // ボタンのタイプに応じた処理
      if (button.isSequence) {
        // シーケンスボタン
        if (receivedValue) {
          // 真の場合は実行（既に実行中でなければ）
          if (executingSequenceId !== button.id) {
            console.log(`  → シーケンス実行: ${button.label}`);
            sendOSC(button, false);
          }
        } else {
          // 偽の場合はキャンセル
          if (executingSequenceId === button.id) {
            console.log(`  → シーケンスキャンセル: ${button.label}`);
            cancelSequence(button.id);
          }
        }
      } else if (button.isToggle) {
        // トグルボタン
        const newToggleState = receivedValue;
        if (button.toggleState !== newToggleState) {
          console.log(`  → トグル状態更新: ${button.label} → ${newToggleState ? 'ON' : 'OFF'}`);
          const updatedButton = { ...button, toggleState: newToggleState };
          updateButton(updatedButton);
        }
      } else {
        // 通常ボタン
        if (receivedValue) {
          console.log(`  → OSC送信: ${button.label}`);
          sendOSC(button, false);
        }
      }
    });
  };

  // シーケンス用のdelay関数
  const delay = (ms: number) => new Promise(resolve => {
    sequenceTimeoutRef.current = setTimeout(resolve, ms);
  });

  // シーケンスを実行する関数
  const executeSequence = async (button: PonButton, steps: SequenceStep[]) => {
    if (!socket.current) {
      console.error('Socket.IOが初期化されていません');
      return false;
    }

    if (!steps || steps.length === 0) {
      console.log('シーケンスステップが空です');
      return true;
    }

    // シーケンス開始
    setExecutingSequenceId(button.id);
    cancelSequenceRef.current = false;

    try {
      for (let i = 0; i < steps.length; i++) {
        // キャンセルチェック
        if (cancelSequenceRef.current) {
          console.log('❌ シーケンスがキャンセルされました');
          return false;
        }

        const step = steps[i];

        // 現在のステップを更新
        const updatedButton = {
          ...button,
          currentSequenceStep: i,
        };
        updateButton(updatedButton);

        // OSC送信
        const enabledTargets = targets.filter(t => t.enabled);
        if (enabledTargets.length === 0) {
          console.error('有効な送信先がありません');
          return false;
        }

        for (const target of enabledTargets) {
          socket.current!.emit('osc', {
            address: step.oscAddress,
            value: step.oscValue,
            host: target.host,
            port: target.port
          });
          console.log(`✅ OSC送信 [Step ${i + 1}/${steps.length}]: ${step.oscAddress} = ${step.oscValue} → ${target.name}`);
        }

        // フラッシュ効果
        setIsFlashing(true);
        setTimeout(() => setIsFlashing(false), 100);

        // 待機（最後のステップでも待機する）
        if (step.delayMs > 0) {
          await delay(step.delayMs);
        }
      }

      console.log(`✅ シーケンス完了: ${steps.length}ステップ実行`);
      return true;
    } catch (error) {
      console.error('シーケンス実行エラー:', error);
      return false;
    } finally {
      // クリーンアップ
      cancelSequenceRef.current = false;
      setExecutingSequenceId(null);
      const finalButton = {
        ...button,
        isSequenceRunning: false,
        currentSequenceStep: undefined,
      };
      updateButton(finalButton);
    }
  };

  // シーケンスをキャンセルする関数
  const cancelSequence = (buttonId: string) => {
    cancelSequenceRef.current = true;
    if (sequenceTimeoutRef.current) {
      clearTimeout(sequenceTimeoutRef.current);
      sequenceTimeoutRef.current = null;
    }
    // 即座に実行状態をクリア
    setExecutingSequenceId(null);

    // ボタンの実行中フラグもクリア
    const currentPage = pages.find(p => p.id === currentPageId);
    if (currentPage) {
      const targetButton = currentPage.buttons.find(b => b.id === buttonId);
      if (targetButton) {
        const clearedButton = {
          ...targetButton,
          isSequenceRunning: false,
          currentSequenceStep: undefined,
        };
        updateButton(clearedButton);
      }
    }
  };

  // --- MIDI関連ハンドラー ---

  // MIDIメッセージ受信ハンドラー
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

    if (!midiEvent) return;

    // アサインモード中の場合は、マッピングを作成
    if (midiAssignMode && midiAssignWaitingForMIDI && midiAssignSelectedButtonId) {
      handleMIDIAssign(midiEvent);
      return;
    }

    // 通常モード: マッピングされたボタンを実行
    handleMIDITrigger(midiEvent);
  };

  // MIDIアサイン処理
  const handleMIDIAssign = (midiEvent: MIDIEvent) => {
    const currentPage = pages.find(p => p.id === currentPageId);
    if (!currentPage) return;

    const button = currentPage.buttons.find(b => b.id === midiAssignSelectedButtonId);
    if (!button) return;

    // デバイス名を取得
    let deviceName = 'Unknown Device';
    if (midiAccess) {
      const input = midiAccess.inputs.get(midiEvent.deviceId);
      if (input) {
        deviceName = input.name || deviceName;
      }
    }

    // 新しいマッピングを作成
    const newMapping: MIDIMapping = {
      id: `mapping-${Date.now()}`,
      deviceId: midiEvent.deviceId,
      deviceName,
      messageType: midiEvent.messageType,
      channel: midiEvent.channel,
      note: midiEvent.note,
      controlNumber: midiEvent.controlNumber,
      createdAt: new Date().toISOString()
    };

    // ボタンにマッピングを追加
    const updatedButton: PonButton = {
      ...button,
      midiMappings: [...(button.midiMappings || []), newMapping]
    };

    updateButton(updatedButton);

    // 成功結果を設定
    setMidiAssignResult({
      success: true,
      buttonId: button.id,
      mapping: newMapping
    });

    console.log(`✅ MIDIマッピング作成: ${button.label} ← ${deviceName} ${midiEvent.messageType}`);

    // アサインモードをリセット（次のボタンを待つ）
    setMidiAssignWaitingForMIDI(false);
    setMidiAssignWaitingForButton(true);
    setMidiAssignSelectedButtonId(null);
  };

  // MIDIトリガー処理（マッピングされたボタンを実行）
  const handleMIDITrigger = (midiEvent: MIDIEvent) => {
    const currentPage = pages.find(p => p.id === currentPageId);
    if (!currentPage) return;

    // マッピングが一致するボタンを検索
    const matchingButtons = currentPage.buttons.filter(button => {
      if (!button.midiMappings || button.midiMappings.length === 0) return false;

      return button.midiMappings.some(mapping => {
        if (mapping.deviceId !== midiEvent.deviceId) return false;
        if (mapping.messageType !== midiEvent.messageType) return false;
        if (mapping.channel !== midiEvent.channel) return false;

        if (midiEvent.messageType === 'controlChange') {
          return mapping.controlNumber === midiEvent.controlNumber;
        } else {
          return mapping.note === midiEvent.note;
        }
      });
    });

    // 一致したボタンを実行
    matchingButtons.forEach(button => {
      console.log(`🎹 MIDI→ボタン実行: ${button.label}`);
      sendOSC(button, false);
    });
  };

  // MIDIアサインモード開始
  const startMidiAssignMode = () => {
    setMidiAssignMode(true);
    setMidiAssignWaitingForButton(true);
    setMidiAssignWaitingForMIDI(false);
    setMidiAssignSelectedButtonId(null);
    setMidiAssignResult(null);
    console.log('🎹 MIDIアサインモード開始');
  };

  // MIDIアサインモードキャンセル
  const cancelMidiAssignMode = () => {
    setMidiAssignMode(false);
    setMidiAssignWaitingForButton(false);
    setMidiAssignWaitingForMIDI(false);
    setMidiAssignSelectedButtonId(null);
    setMidiAssignResult(null);
    console.log('🎹 MIDIアサインモードキャンセル');
  };

  // MIDIアサイン用のボタンクリック処理
  const handleButtonClickForMidiAssign = (buttonId: string) => {
    if (!midiAssignMode || !midiAssignWaitingForButton) return;

    const currentPage = pages.find(p => p.id === currentPageId);
    if (!currentPage) return;

    const button = currentPage.buttons.find(b => b.id === buttonId);
    if (!button) return;

    setMidiAssignSelectedButtonId(buttonId);
    setMidiAssignWaitingForButton(false);
    setMidiAssignWaitingForMIDI(true);
    setMidiAssignResult(null);

    console.log(`🎹 ボタン選択: ${button.label}、MIDI入力待機中...`);
  };

  // --- ズーム・パン関連ハンドラー ---

  // マウスホイールでズーム
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();

    // ズームの変化量を計算（deltaYの符号で拡大/縮小を判定）
    const zoomDelta = e.deltaY > 0 ? 0.9 : 1.1; // 10%ずつ変化
    let newZoom = zoom * zoomDelta;

    // ズームの範囲を制限 (0.25 ~ 4.0)
    newZoom = Math.max(0.25, Math.min(4.0, newZoom));

    // マウスカーソル位置を中心にズーム
    if (gridContainerRef.current) {
      const rect = gridContainerRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // ズーム前のマウス位置（ワールド座標）
      const worldX = (mouseX - panOffset.x) / zoom;
      const worldY = (mouseY - panOffset.y) / zoom;

      // ズーム後も同じワールド座標がマウス位置になるようにパンを調整
      const newPanX = mouseX - worldX * newZoom;
      const newPanY = mouseY - worldY * newZoom;

      setPanOffset({ x: newPanX, y: newPanY });
    }

    setZoom(newZoom);
  };

  // 中ボタンドラッグでパン開始
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1) { // 中ボタン
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      if (gridContainerRef.current) {
        gridContainerRef.current.style.cursor = 'grabbing';
      }
    }
  };

  // パン中の移動
  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      const newPanX = e.clientX - panStart.x;
      const newPanY = e.clientY - panStart.y;
      setPanOffset({ x: newPanX, y: newPanY });
    }
  };

  // パン終了
  const handleMouseUp = (e: React.MouseEvent) => {
    if (e.button === 1) { // 中ボタン
      setIsPanning(false);
      if (gridContainerRef.current) {
        gridContainerRef.current.style.cursor = 'default';
      }
    }
  };

  // グローバルなマウスアップ（画面外でボタンを離した場合）
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isPanning) {
        setIsPanning(false);
        if (gridContainerRef.current) {
          gridContainerRef.current.style.cursor = 'default';
        }
      }
    };

    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [isPanning]);

  // OSCを送信する関数（Socket.IO版 - 複数送信先対応、トグル対応、シーケンス対応）
  const sendOSC = (button: PonButton, forceCurrentState = false) => {
    if (!socket.current) {
      console.error('Socket.IOが初期化されていません');
      return;
    }

    if (!rtcConnected) {
      console.warn('サーバーに接続されていません');
      return;
    }

    // シーケンスボタンの処理
    if (button.isSequence) {
      // すでに実行中の場合はキャンセル
      if (executingSequenceId === button.id) {
        console.log('🛑 シーケンスをキャンセルします');
        cancelSequence(button.id);
        return;
      }

      // シーケンス実行
      let stepsToExecute: SequenceStep[] | undefined;

      // トグルモードの場合
      if (button.isToggle) {
        // 状態を反転（forceCurrentStateの場合は反転しない）
        if (!forceCurrentState) {
          button.toggleState = !button.toggleState;
          updateButton(button);
        }

        // 現在の状態に応じたシーケンスを選択
        stepsToExecute = button.toggleState ? button.onSequenceSteps : button.offSequenceSteps;
        console.log(`🔄 トグルシーケンス実行: ${button.toggleState ? 'ON' : 'OFF'}シーケンス`);
      } else {
        // 通常のシーケンスモード
        stepsToExecute = button.sequenceSteps;
      }

      if (stepsToExecute && stepsToExecute.length > 0) {
        // 実行中フラグを設定
        const executingButton = {
          ...button,
          isSequenceRunning: true,
        };
        updateButton(executingButton);

        // 非同期でシーケンス実行
        executeSequence(executingButton, stepsToExecute);
      } else {
        console.warn('⚠️ シーケンスステップが設定されていません');
      }
      return;
    }

    try {
      let oscAddress: string;
      let oscValue: number | string;

      // トグルボタンの処理（シーケンスでない場合）
      if (button.isToggle) {
        // 左クリック: 状態を反転
        if (!forceCurrentState) {
          button.toggleState = !button.toggleState;
          // ボタンの状態を更新
          updateButton(button);
        }

        // 現在の状態に応じてOSCアドレスと値を決定
        if (button.toggleState) {
          // ON状態
          oscAddress = button.onOscAddress || button.oscAddress;
          oscValue = button.onOscValue !== undefined ? button.onOscValue : button.oscValue;
        } else {
          // OFF状態
          oscAddress = button.offOscAddress || button.oscAddress;
          oscValue = button.offOscValue !== undefined ? button.offOscValue : button.oscValue;
        }
      } else {
        // 通常ボタンの処理
        oscAddress = button.oscAddress;
        oscValue = button.oscValue;
      }

      // 📚 複数送信先対応：
      // - button.targetIdが指定されている場合は、そのターゲットのみに送信
      // - 指定されていない場合は、有効なすべてのターゲットに送信

      let targetList: OscTarget[];

      if (button.targetId) {
        // 特定のターゲットに送信
        const target = targets.find(t => t.id === button.targetId);
        if (!target) {
          console.warn(`指定されたターゲット (${button.targetId}) が見つかりません`);
          return;
        }
        if (!target.enabled) {
          console.warn(`指定されたターゲット (${target.name}) は無効になっています`);
          return;
        }
        targetList = [target];
      } else {
        // すべての有効なターゲットに送信
        targetList = targets.filter(t => t.enabled);
        if (targetList.length === 0) {
          console.warn('有効な送信先がありません');
          return;
        }
      }

      // 各ターゲットに対してOSCメッセージを送信
      targetList.forEach(target => {
        socket.current!.emit('osc', {
          address: oscAddress,
          value: oscValue,
          host: target.host,
          port: target.port,
        });

        const stateInfo = button.isToggle ? ` [${button.toggleState ? 'ON' : 'OFF'}]` : '';
        console.log(`✅ OSC送信${stateInfo}: ${oscAddress} = ${oscValue} → ${target.name} (${target.host}:${target.port})`);
      });

      // 複数OSCアドレス同時送信
      if (button.multipleOscEnabled && button.multipleOscAddresses && button.multipleOscAddresses.length > 0) {
        button.multipleOscAddresses.forEach(addr => {
          if (!addr.address) return; // 空のアドレスはスキップ

          targetList.forEach(target => {
            socket.current!.emit('osc', {
              address: addr.address,
              value: addr.value,
              host: target.host,
              port: target.port,
            });
            console.log(`✅ OSC送信（複数）: ${addr.address} = ${addr.value} → ${target.name} (${target.host}:${target.port})`);
          });
        });
      }

      // フラッシュ効果を発動
      setIsFlashing(true);
      setTimeout(() => setIsFlashing(false), 150); // 150ms後に元に戻す
    } catch (error) {
      console.error('OSC送信エラー:', error);
    }
  };

  // --- コピー&ペースト関連の関数 ---

  // ボタンをコピーする関数
  const copyButton = (button: PonButton) => {
    setCopiedButton(button);
    console.log('ボタンをコピーしました:', button.label);
  };

  // ボタンをペーストする関数
  const pasteButton = () => {
    if (!copiedButton) return;

    // まず元の位置の近くで空いている場所を探す
    let position = null;

    // 1. 元の位置から少しずらした場所を試す
    const offsets = [
      { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 },
      { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 2, y: 0 }, { x: 0, y: 2 }
    ];

    for (const offset of offsets) {
      const testX = copiedButton.x + offset.x;
      const testY = copiedButton.y + offset.y;

      // グリッドの範囲内かチェック
      if (testX >= 0 && testY >= 0 &&
          testX + copiedButton.width <= gridCols &&
          testY + copiedButton.height <= gridRows) {

        const testButton = { x: testX, y: testY, width: copiedButton.width, height: copiedButton.height };
        const hasOverlap = buttons.some(btn => isOverlapping(testButton, btn));

        if (!hasOverlap) {
          position = { x: testX, y: testY };
          break;
        }
      }
    }

    // 2. 近くに空きがない場合は、グリッド全体から探す
    if (!position) {
      position = findEmptyPosition(copiedButton.width, copiedButton.height);
    }

    if (!position) {
      console.warn('ペースト先に空きスペースがありません。既存のボタンを削除するか、グリッドサイズを大きくしてください。');
      return;
    }

    // 新しいボタンを作成
    const newButton: PonButton = {
      ...copiedButton,
      id: `button-${Date.now()}`, // 新しいIDを生成
      x: position.x,
      y: position.y,
    };

    updateCurrentPageButtons([...buttons, newButton]);
    console.log('ボタンをペーストしました:', newButton.label);
  };

  // --- OSC送信先管理関数 ---

  // 送信先を追加する関数
  const addTarget = () => {
    const newTarget: OscTarget = {
      id: `target-${Date.now()}`,
      name: 'New Target',
      host: '127.0.0.1',
      port: 9000,
      enabled: true,
    };
    const updatedTargets = [...targets, newTarget];
    setTargets(updatedTargets);

    // ホストモードの場合は配信
    if (syncMode === 'host') {
      broadcastState({
        type: 'targets-update',
        data: updatedTargets,
        timestamp: new Date().toISOString()
      });
    }
  };

  // 送信先を更新する関数
  const updateTarget = (updated: OscTarget) => {
    const updatedTargets = targets.map(t => t.id === updated.id ? updated : t);
    setTargets(updatedTargets);

    // ホストモードの場合は配信
    if (syncMode === 'host') {
      broadcastState({
        type: 'targets-update',
        data: updatedTargets,
        timestamp: new Date().toISOString()
      });
    }
  };

  // 送信先を削除する関数
  const deleteTarget = (id: string) => {
    const updatedTargets = targets.filter(t => t.id !== id);
    setTargets(updatedTargets);

    // ホストモードの場合は配信
    if (syncMode === 'host') {
      broadcastState({
        type: 'targets-update',
        data: updatedTargets,
        timestamp: new Date().toISOString()
      });
    }
  };

  // 送信先のテスト（Ping）を実行する関数
  const testTarget = async (target: OscTarget): Promise<boolean> => {
    if (!socket.current || !rtcConnected) {
      console.error('Socket.IOが接続されていません');
      return false;
    }

    return new Promise((resolve) => {
      // タイムアウトを設定（3秒）
      const timeout = setTimeout(() => {
        console.warn(`テストタイムアウト: ${target.name} (${target.host}:${target.port})`);
        resolve(false);
      }, 3000);

      // テストOSCメッセージを送信し、結果を待つ
      socket.current!.emit('test-osc', {
        host: target.host,
        port: target.port,
      }, (response: { success: boolean }) => {
        clearTimeout(timeout);
        console.log(`テスト結果: ${target.name} - ${response.success ? '成功' : '失敗'}`);
        resolve(response.success);
      });
    });
  };

  // --- LAN同期機能の関数 ---

  // ルーム作成（ホストモード）
  const createSyncRoom = () => {
    console.log('🔄 ルーム作成を開始...');
    console.log('Socket接続状態:', rtcConnected);
    console.log('Socket.current:', socket.current ? '存在する' : 'null');

    if (!socket.current || !rtcConnected) {
      console.error('Socket.IOが接続されていません');
      alert('Socket.IOが接続されていません。サーバーとの接続を確認してください。');
      return;
    }

    const initialState = {
      pages,
      targets,
      oscReceivePort,
      enableRightClickResend,
      currentPageId,
    };

    console.log('📤 create-roomイベントを送信中...', { deviceName, initialState });

    // イベント送信前にsyncModeRefを設定（早期の状態同期イベントに備える）
    syncModeRef.current = 'host';

    socket.current.emit('create-room', {
      deviceName,
      initialState
    }, (response: { success: boolean; roomCode?: string; error?: string }) => {
      console.log('📥 サーバーからの応答:', response);
      if (response.success && response.roomCode) {
        console.log('🏠 ルーム作成成功:', response.roomCode);
        setSyncMode('host');
        setSyncRoomCode(response.roomCode);
        setSyncConnected(true);
        setSyncClients([]);
      } else {
        console.error('❌ ルーム作成失敗:', response.error);
        // 失敗時はsyncModeRefを元に戻す
        syncModeRef.current = 'off';
        alert(`ルーム作成失敗: ${response.error || '不明なエラー'}`);
      }
    });
  };

  // ルーム参加（ゲストモード）
  const joinSyncRoom = (roomCode: string) => {
    if (!socket.current || !rtcConnected) {
      console.error('Socket.IOが接続されていません');
      return;
    }

    // イベント送信前にsyncModeRefを設定（早期の状態同期イベントに備える）
    syncModeRef.current = 'guest';

    socket.current.emit('join-room', {
      roomCode,
      deviceName
    }, (response: { success: boolean; state?: any; hostName?: string; error?: string }) => {
      if (response.success && response.state) {
        console.log('👥 ルーム参加成功:', roomCode);

        // 状態を更新
        setSyncMode('guest');

        // ホストから受信した状態を適用
        setPages(response.state.pages || []);
        setTargets(response.state.targets || []);
        setOscReceivePort(response.state.oscReceivePort || 9001);
        setEnableRightClickResend(response.state.enableRightClickResend || false);
        setCurrentPageId(response.state.currentPageId || '');

        setSyncRoomCode(roomCode);
        setSyncConnected(true);
      } else {
        console.error('❌ ルーム参加失敗:', response.error);
        // 失敗時はsyncModeRefを元に戻す
        syncModeRef.current = 'off';
      }
    });
  };

  // ルーム離脱
  const leaveSyncRoom = () => {
    if (!socket.current || !syncRoomCode) return;

    socket.current.emit('leave-room', { roomCode: syncRoomCode });

    setSyncMode('off');
    syncModeRef.current = 'off'; // refも更新
    setSyncRoomCode('');
    setSyncConnected(false);
    setSyncClients([]);

    console.log('👋 ルームから離脱しました');
  };

  // 状態を配信（ホストのみ）
  const broadcastState = (syncMessage: SyncMessage) => {
    const currentSyncMode = syncModeRef.current;
    console.log('📤 broadcastState実行:', {
      syncMode: currentSyncMode,
      messageType: syncMessage.type,
      hasSocket: !!socket.current,
      roomCode: syncRoomCode
    });

    if (currentSyncMode !== 'host' || !socket.current || !syncRoomCode) {
      console.warn('⚠️ 配信条件を満たしていません:', {
        isHost: currentSyncMode === 'host',
        hasSocket: !!socket.current,
        hasRoomCode: !!syncRoomCode
      });
      return;
    }

    socket.current.emit('sync-state', {
      roomCode: syncRoomCode,
      syncMessage
    });

    console.log('✅ 状態を配信しました:', syncMessage.type);
  };

  // 同期メッセージを受信（ゲストのみ）
  const handleSyncReceived = (syncMessage: SyncMessage) => {
    const currentSyncMode = syncModeRef.current;
    console.log('🔄 handleSyncReceived実行:', {
      syncMode: currentSyncMode,
      messageType: syncMessage.type,
      data: syncMessage.data
    });

    if (currentSyncMode !== 'guest') {
      console.warn('⚠️ ゲストモードではないため、同期をスキップします:', currentSyncMode);
      return;
    }

    console.log('✅ ゲストモードのため、同期を実行します');

    switch (syncMessage.type) {
      case 'full-sync':
        console.log('📦 全体同期を実行');
        // 全体の状態を同期
        setPages(syncMessage.data.pages || []);
        setTargets(syncMessage.data.targets || []);
        setOscReceivePort(syncMessage.data.oscReceivePort || 9001);
        setEnableRightClickResend(syncMessage.data.enableRightClickResend || false);
        setCurrentPageId(syncMessage.data.currentPageId || '');
        break;

      case 'page-update':
        console.log('📝 ページ更新を実行:', syncMessage.data.id);
        // ページの更新
        setPages(prev => {
          const updated = prev.map(page =>
            page.id === syncMessage.data.id ? syncMessage.data : page
          );
          console.log('  - 更新前のページ数:', prev.length);
          console.log('  - 更新後のページ数:', updated.length);
          return updated;
        });
        break;

      case 'page-add':
        console.log('➕ ページ追加を実行');
        // ページの追加
        setPages(prev => [...prev, syncMessage.data]);
        break;

      case 'page-delete':
        console.log('🗑️ ページ削除を実行');
        // ページの削除
        setPages(prev => prev.filter(page => page.id !== syncMessage.data.id));
        break;

      case 'targets-update':
        console.log('🎯 送信先更新を実行');
        // 送信先の更新
        setTargets(syncMessage.data);
        break;

      case 'settings-update':
        console.log('⚙️ 設定更新を実行');
        // 設定の更新
        if (syncMessage.data.oscReceivePort !== undefined) {
          setOscReceivePort(syncMessage.data.oscReceivePort);
        }
        if (syncMessage.data.enableRightClickResend !== undefined) {
          setEnableRightClickResend(syncMessage.data.enableRightClickResend);
        }
        if (syncMessage.data.currentPageId !== undefined) {
          setCurrentPageId(syncMessage.data.currentPageId);
        }
        break;

      default:
        console.warn('⚠️ 未知のメッセージタイプ:', syncMessage.type);
    }
  };

  // --- ドラッグ&ドロップ関連の関数 ---

  // ドラッグ開始時の処理
  const handleDragStart = (button: PonButton) => {
    setDraggingButton(button);
  };

  // ドラッグ終了時の処理
  const handleDragEnd = () => {
    setDraggingButton(null);
    setPreviewPosition(null);  // プレビューを消す
  };

  // グループのドラッグ開始時の処理
  const handleGroupDragStart = (group: ButtonGroup) => {
    setDraggingGroup(group);
  };

  // グループのドラッグ終了時の処理
  const handleGroupDragEnd = () => {
    setDraggingGroup(null);
    setPreviewPosition(null);
  };

  // グリッド上でのドロップ処理
  const handleGridDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();

    // ドロップした位置を取得（gridContainerを基準にする）
    if (!gridContainerRef.current) return;
    const rect = gridContainerRef.current.getBoundingClientRect();

    // マウスの位置からワールド座標を計算（ズーム・パンを考慮）
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    // スクリーン座標→ワールド座標変換
    const worldX = (screenX - panOffset.x) / zoom;
    const worldY = (screenY - panOffset.y) / zoom;

    // グリッド座標に変換（gap=4pxを考慮）
    const gridX = Math.floor(worldX / (GRID_SIZE + 4));
    const gridY = Math.floor(worldY / (GRID_SIZE + 4));

    // グループのドロップ処理
    if (draggingGroup) {
      // グループの移動距離を計算
      const deltaX = gridX - draggingGroup.x;
      const deltaY = gridY - draggingGroup.y;

      // グループを更新
      const updatedGroup: ButtonGroup = {
        ...draggingGroup,
        x: gridX,
        y: gridY,
      };

      // グループに所属するボタンを全て移動
      const updatedButtons = buttons.map(button => {
        if (button.groupId === draggingGroup.id) {
          return {
            ...button,
            x: button.x + deltaX,
            y: button.y + deltaY,
          };
        }
        return button;
      });

      // ページを更新
      const updatedGroups = groups.map(g => g.id === updatedGroup.id ? updatedGroup : g);
      const updatedPage: Page = {
        ...currentPage!,
        buttons: updatedButtons,
        groups: updatedGroups,
      };
      setPages(pages.map(p => p.id === currentPageId ? updatedPage : p));

      setDraggingGroup(null);
      setPreviewPosition(null);
      return;
    }

    // ボタンのドロップ処理
    if (draggingButton) {
      // 無限グリッドなので制限なし
      // 新しい位置のボタンを作成
      const testButton = {
        x: gridX,
        y: gridY,
        width: draggingButton.width,
        height: draggingButton.height
      };

      // 他のボタン（自分自身を除く）と重なっていないかチェック
      const hasOverlap = buttons.some(btn =>
        btn.id !== draggingButton.id && isOverlapping(testButton, btn)
      );

      if (hasOverlap) {
        // 重なる場合は元の位置に戻す（ドロップを拒否）
        console.log('その位置には既にボタンがあります');
        setDraggingButton(null);
        setPreviewPosition(null);
        return;
      }

      // ボタンの位置を更新
      const updatedButton: PonButton = {
        ...draggingButton,
        x: gridX,
        y: gridY,
      };

      updateButton(updatedButton);
      setDraggingButton(null);
      setPreviewPosition(null);
    }
  };

  // ドラッグオーバー時の処理（ドロップを許可するために必要）
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();

    // ドラッグ中でない場合は何もしない
    if (!draggingButton && !draggingGroup) return;

    // マウスの位置を取得（gridContainerを基準にする）
    if (!gridContainerRef.current) return;
    const rect = gridContainerRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    // スクリーン座標→ワールド座標変換
    const worldX = (screenX - panOffset.x) / zoom;
    const worldY = (screenY - panOffset.y) / zoom;

    // グリッド座標に変換
    const gridX = Math.floor(worldX / (GRID_SIZE + 4));
    const gridY = Math.floor(worldY / (GRID_SIZE + 4));

    // 無限グリッドなので制限なし
    // プレビュー位置を更新
    setPreviewPosition({ x: gridX, y: gridY });
  };

  // --- 画面の描画（JSX） ---
  // JSXはHTMLに似た書き方でUIを記述します
  return (
    <div className="App">
      {/* ヘッダー部分 */}
      <header className={`app-header ${isFlashing ? 'flashing' : ''}`}>
        <h1>WebPon - OSC Pondashi</h1>

        {/* ページタブ */}
        {pages.length > 0 && currentPageId && (
          <PageTabs
            pages={pages}
            currentPageId={currentPageId}
            onSelectPage={handleSelectPage}
            onCreatePage={handleCreatePage}
            onDeletePage={handleDeletePage}
            onRenamePage={handleRenamePage}
          />
        )}

        {/* モード切替ボタン */}
        <div className="mode-controls">
          <button
            onClick={toggleMode}
            className={`mode-button ${mode === 'edit' ? 'active' : ''}`}
          >
            {mode === 'edit' ? '📝 Edit Mode' : '▶️ Play Mode'}
          </button>

          {/* プリセット管理 */}
          {presets.length > 0 && currentPresetId && (
            <PresetManager
              presets={presets}
              currentPresetId={currentPresetId}
              onSelectPreset={handleSelectPreset}
              onCreatePreset={handleCreatePreset}
              onDeletePreset={handleDeletePreset}
              onRenamePreset={handleRenamePreset}
              onExportPreset={handleExportPreset}
              onImportPreset={handleImportPreset}
            />
          )}

          {/* Socket.IO接続状態インジケーター */}
          <div className={`osc-status ${rtcConnected ? 'connected' : 'disconnected'}`}>
            <span className="status-dot"></span>
            Socket.IO {rtcConnected ? '接続済' : '未接続'}
          </div>

          {/* LAN同期設定ボタン */}
          <button
            onClick={() => setShowSyncSettings(true)}
            className={`settings-button ${syncConnected ? 'sync-active' : ''}`}
            title="LAN同期設定"
          >
            🔄 LAN同期
            {syncConnected && <span className="sync-badge">{syncMode === 'host' ? 'HOST' : 'GUEST'}</span>}
          </button>

          {/* 送信先設定ボタン */}
          <button
            onClick={() => setShowTargetSettings(true)}
            className="settings-button"
            title="OSC送信先設定"
          >
            📡 送信先設定
          </button>

          {/* OSCアドレスリスト管理ボタン */}
          <button
            onClick={() => setShowOscAddressManager(true)}
            className={`settings-button ${oscAddressList ? 'list-loaded' : ''}`}
            title="OSCアドレスリスト管理"
          >
            📂 アドレスリスト
            {oscAddressList && <span className="list-badge">{oscAddressList.oscAddresses.length}</span>}
          </button>

          {/* MIDI設定ボタン */}
          <button
            onClick={() => setShowMidiSettings(true)}
            className="settings-button"
            title="MIDI設定"
          >
            🎹 MIDI設定
          </button>

          {/* MIDIアサインモードボタン */}
          <button
            onClick={midiAssignMode ? cancelMidiAssignMode : startMidiAssignMode}
            className={`settings-button ${midiAssignMode ? 'midi-assign-active' : ''}`}
            title="MIDIアサインモード"
          >
            🎛️ MIDI割当
            {midiAssignMode && <span className="sync-badge">ON</span>}
          </button>

          {/* 設定ボタン */}
          <button
            onClick={() => setShowSettings(true)}
            className="settings-button"
            title="設定"
          >
            ⚙️ 設定
          </button>

          {/* Editモードの時だけ「ボタン追加」を表示 */}
          {mode === 'edit' && (
            <>
              <button onClick={addButton} className="add-button">
                ➕ ボタンを追加
              </button>
              <button onClick={addGroup} className="add-button">
                📦 グループを追加
              </button>
              {/* コピー済みの時だけペーストボタンを表示 */}
              {copiedButton && (
                <button onClick={pasteButton} className="paste-button">
                  📋 ペースト ({copiedButton.label})
                </button>
              )}
              {/* Undo/Redoボタン */}
              <div className="undo-redo-buttons">
                <button
                  onClick={undo}
                  className="undo-button"
                  disabled={historyIndex <= 0}
                  title="元に戻す (Ctrl+Z)"
                >
                  ↶ Undo
                </button>
                <button
                  onClick={redo}
                  className="redo-button"
                  disabled={historyIndex >= history.length - 1}
                  title="やり直し (Ctrl+Shift+Z または Ctrl+Y)"
                >
                  ↷ Redo
                </button>
              </div>
            </>
          )}
        </div>

        {/* 設定（Editモードのみ表示） */}
        {mode === 'edit' && (
          <div className="settings-panel">
            {/* Socket.IO設定 */}
            <div className="settings-group">
              <h3>Socket.IO設定</h3>
              <div className="settings-row">
                <label>
                  Host:
                  <input
                    type="text"
                    value={rtcHost}
                    onChange={(e) => setRtcHost(e.target.value)}
                  />
                </label>
                <label>
                  Port:
                  <input
                    type="number"
                    value={rtcPort}
                    onChange={(e) => setRtcPort(Number(e.target.value))}
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* グリッドエリア（ボタンを配置する場所） */}
      <main
        className="grid-container"
        ref={gridContainerRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onDrop={handleGridDrop}
        onDragOver={handleDragOver}
      >
        <div
          className="grid"
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
        >
          {buttons.length === 0 ? (
            <p className="empty-message" style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
            }}>
              {mode === 'edit'
                ? '「ボタンを追加」から始めましょう'
                : 'Editモードでボタンを追加してください'}
            </p>
          ) : (
            // 各ボタンをGridButtonコンポーネントとして表示
            <>
              {/* ボタングループを表示 */}
              {groups.map((group) => (
                <ButtonGroupBox
                  key={group.id}
                  group={group}
                  mode={mode}
                  onDragStart={() => handleGroupDragStart(group)}
                  onDragEnd={handleGroupDragEnd}
                  onEdit={() => setSelectedGroup(group)}
                  isDragging={draggingGroup?.id === group.id}
                />
              ))}

              {/* ボタンを表示 */}
              {buttons.map((button) => (
                <GridButton
                  key={button.id}
                  button={button}
                  mode={mode}
                  isSelected={selectedButton?.id === button.id}
                  onDelete={() => deleteButton(button.id)}
                  onOscSend={() => sendOSC(button, false)}
                  onRightClick={() => sendOSC(button, true)}
                  onEdit={() => setSelectedButton(button)}
                  onDragStart={() => handleDragStart(button)}
                  onDragEnd={handleDragEnd}
                  isDragging={draggingButton?.id === button.id}
                  enableRightClickResend={enableRightClickResend}
                  midiAssignMode={midiAssignMode}
                  onMidiAssignClick={() => handleButtonClickForMidiAssign(button.id)}
                />
              ))}

              {/* ドラッグ中のプレビュー表示 */}
              {draggingButton && previewPosition && (
                <div
                  className="drag-preview"
                  style={{
                    position: 'absolute',
                    left: `${previewPosition.x * (GRID_SIZE + 4)}px`,
                    top: `${previewPosition.y * (GRID_SIZE + 4)}px`,
                    width: `${draggingButton.width * GRID_SIZE + (draggingButton.width - 1) * 4}px`,
                    height: `${draggingButton.height * GRID_SIZE + (draggingButton.height - 1) * 4}px`,
                    backgroundColor: draggingButton.color,
                  }}
                >
                  <span className="preview-label">{draggingButton.label}</span>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* ボタン編集パネル（Editモードで、ボタンが選択されている時のみ表示） */}
      {mode === 'edit' && selectedButton && !selectedGroup && (
        <ButtonEditor
          button={selectedButton}
          onUpdate={updateButton}
          onClose={() => setSelectedButton(null)}
          onCopy={copyButton}
          oscAddressList={oscAddressList}
          groups={groups}
        />
      )}

      {/* グループ編集パネル（Editモードで、グループが選択されている時のみ表示） */}
      {mode === 'edit' && selectedGroup && (
        <GroupEditor
          group={selectedGroup}
          onUpdate={updateGroup}
          onClose={() => setSelectedGroup(null)}
          onDelete={() => deleteGroup(selectedGroup.id)}
        />
      )}

      {/* OSC送信先設定モーダル */}
      {showTargetSettings && (
        <TargetSettings
          targets={targets}
          onClose={() => setShowTargetSettings(false)}
          onAddTarget={addTarget}
          onUpdateTarget={updateTarget}
          onDeleteTarget={deleteTarget}
          onTestTarget={testTarget}
        />
      )}

      {/* 設定モーダル */}
      {showSettings && (
        <Settings
          onClose={() => setShowSettings(false)}
          enableRightClickResend={enableRightClickResend}
          onUpdateRightClickResend={setEnableRightClickResend}
          oscReceivePort={oscReceivePort}
          onUpdateOscReceivePort={setOscReceivePort}
        />
      )}

      {/* LAN同期設定モーダル */}
      {showSyncSettings && (
        <SyncSettings
          syncMode={syncMode}
          syncRoomCode={syncRoomCode}
          syncConnected={syncConnected}
          syncClients={syncClients}
          deviceName={deviceName}
          onClose={() => setShowSyncSettings(false)}
          onCreateRoom={createSyncRoom}
          onJoinRoom={joinSyncRoom}
          onLeaveRoom={leaveSyncRoom}
          onUpdateDeviceName={setDeviceName}
        />
      )}

      {/* OSCアドレスリスト管理モーダル */}
      {showOscAddressManager && (
        <OscAddressManager
          oscAddressList={oscAddressList}
          onImport={handleImportOscAddressList}
          onClear={handleClearOscAddressList}
          onClose={() => setShowOscAddressManager(false)}
        />
      )}

      {/* MIDI設定モーダル */}
      {showMidiSettings && (
        <MIDISettings onClose={() => setShowMidiSettings(false)} />
      )}

      {/* MIDIアサインモードオーバーレイ */}
      {midiAssignMode && (
        <MIDIAssignMode
          isActive={midiAssignMode}
          waitingForButton={midiAssignWaitingForButton}
          waitingForMIDI={midiAssignWaitingForMIDI}
          selectedButtonId={midiAssignSelectedButtonId}
          selectedButtonLabel={
            midiAssignSelectedButtonId
              ? buttons.find(b => b.id === midiAssignSelectedButtonId)?.label || null
              : null
          }
          lastAssignResult={midiAssignResult}
          onCancel={cancelMidiAssignMode}
        />
      )}
    </div>
  )
}

export default App
