// ============================================
// メインアプリケーションコンポーネント
// ============================================
import { useState, useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import JSZip from 'jszip'
import './App.css'
import { AppMode, PonButton, OscTarget, Preset, Page, SequenceStep, SyncMode, SyncClient, SyncMessage, OscAddressList, MIDIMapping, MIDIEvent, MIDIAssignResult, SelectionRectangle as SelectionRectangleType } from './types'
import { GridButton } from './components/GridButton'
import { ButtonEditor } from './components/ButtonEditor'
import { MultiButtonEditor } from './components/MultiButtonEditor'
import { TargetSettings } from './components/TargetSettings'
import { Settings } from './components/Settings'
import { PresetManager } from './components/PresetManager'
import { PageTabs } from './components/PageTabs'
import { SyncSettings } from './components/SyncSettings'
import { OscAddressManager } from './components/OscAddressManager'
import { MIDISettings } from './components/MIDISettings'
import { MIDIAssignMode } from './components/MIDIAssignMode'
import { SelectionRectangle } from './components/SelectionRectangle'
import { useMultiSelection } from './hooks/useMultiSelection'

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

  // ドラッグ中のボタン（nullの場合はドラッグしていない）
  const [draggingButton, setDraggingButton] = useState<PonButton | null>(null);

  // ドラッグ中のプレビュー位置（nullの場合は表示しない）
  const [previewPosition, setPreviewPosition] = useState<{ x: number; y: number } | null>(null);

  // コピーしたボタン（nullの場合はコピーなし）
  const [copiedButton, setCopiedButton] = useState<PonButton | null>(null);

  // 複数コピーしたボタン（Phase 1: タスク4.3）
  // - copiedButton から copiedButtons に拡張
  // - 相対位置関係を保持したままペースト
  const [copiedButtons, setCopiedButtons] = useState<PonButton[]>([]);

  // グリッドのサイズ設定
  const [gridSize, setGridSize] = useState(() => {
    const saved = localStorage.getItem('gridSize');
    return saved ? Number(saved) : 60;
  });
  const [gridCols] = useState(12); // 横のマス数
  const [gridRows] = useState(8);  // 縦のマス数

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

  // Phase 2: タスク8.1 - 複数選択ロジックをカスタムフックに抽出
  const {
    selectedButtons,
    toggleSelection,
    selectAll,
    clearSelection,
    setSelectedButtons,
  } = useMultiSelection(buttons);

  // Phase 2: タスク10.2 - 矩形選択状態
  const [selectionRect, setSelectionRect] = useState<SelectionRectangleType | null>(null);

  // 矩形選択完了直後のクリックを無視するためのフラグ
  const justCompletedSelectionRef = useRef(false);

  // グリッドサイズをローカルストレージに保存
  useEffect(() => {
    localStorage.setItem('gridSize', String(gridSize));
  }, [gridSize]);

  // syncModeが変更されたらrefも更新
  useEffect(() => {
    syncModeRef.current = syncMode;
    console.log('🔄 syncMode更新:', syncMode);
  }, [syncMode]);

  // --- 履歴管理 ---
  // タスク5.1: 複数ボタン操作のUndo/Redo対応
  // - 一括編集、一括削除、一括移動、一括コピペを各1つのUndoステップとして記録
  // - 既存のスナップショット方式（history: Page[][]）を使用
  // - 選択状態（selectedButtons）は履歴に含まず、Undo/Redo後も維持

  // ページが変更されるたびに履歴に追加
  // 複数ボタンの一括操作も1つのステップとして自動的に記録される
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

                // グリッドサイズを復元（存在しない場合はデフォルトの60を使用）
                if (currentPreset.gridSize !== undefined) {
                  setGridSize(currentPreset.gridSize);
                }

                // OSC受信ポートを復元（存在しない場合はデフォルトの9001を使用）
                if (currentPreset.oscReceivePort !== undefined) {
                  setOscReceivePort(currentPreset.oscReceivePort);
                }

                // 右クリック再送信設定を復元（存在しない場合はデフォルトのfalseを使用）
                if (currentPreset.enableRightClickResend !== undefined) {
                  setEnableRightClickResend(currentPreset.enableRightClickResend);
                }
              }
            } else {
              // 保存されたIDが見つからない場合は最初のプリセットを使用
              setCurrentPresetId(migratedPresets[0].id);
              setPages(migratedPresets[0].pages);
              setCurrentPageId(migratedPresets[0].pages[0]?.id || '');
              setTargets(migratedPresets[0].targets);

              // グリッドサイズを復元（存在しない場合はデフォルトの60を使用）
              if (migratedPresets[0].gridSize !== undefined) {
                setGridSize(migratedPresets[0].gridSize);
              }

              // OSC受信ポートを復元（存在しない場合はデフォルトの9001を使用）
              if (migratedPresets[0].oscReceivePort !== undefined) {
                setOscReceivePort(migratedPresets[0].oscReceivePort);
              }

              // 右クリック再送信設定を復元（存在しない場合はデフォルトのfalseを使用）
              if (migratedPresets[0].enableRightClickResend !== undefined) {
                setEnableRightClickResend(migratedPresets[0].enableRightClickResend);
              }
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
          gridSize: 60,
          oscReceivePort: 9001,
          enableRightClickResend: false,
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
          gridSize,
          oscReceivePort,
          enableRightClickResend,
          updatedAt: new Date().toISOString(),
        };
      }
      return preset;
    });

    setPresets(updatedPresets);
  }, [pages, targets, gridSize, oscReceivePort, enableRightClickResend]); // 設定が変更されたら自動保存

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

      // タスク2.3: Ctrl+A / Cmd+A: 全選択
      if (ctrlKey && e.key === 'a') {
        e.preventDefault();

        // Phase 2: タスク8.1 - useMultiSelectionフックのselectAll()を使用
        selectAll();
      }

      // タスク4.1: Delete / Backspace: 一括削除
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedButtons.size >= 2) {
        e.preventDefault();

        // 確認ダイアログを表示
        const count = selectedButtons.size;
        const confirmed = confirm(`${count}個のボタンを削除しますか？`);

        if (confirmed) {
          // 選択されたボタンを削除
          deleteSelectedButtons();
        }
      }

      // Ctrl+C / Cmd+C: コピー（複数ボタン対応 - タスク4.3）
      if (ctrlKey && e.key === 'c') {
        e.preventDefault();

        // 複数選択されている場合は複数ボタンをコピー
        if (selectedButtons.size >= 2) {
          copySelectedButtons();
        } else if (selectedButton) {
          // 単一選択の場合は既存のコピー機能を使用
          copyButton(selectedButton);
        }
      }

      // Ctrl+V / Cmd+V: ペースト（複数ボタン対応 - タスク4.3）
      if (ctrlKey && e.key === 'v') {
        e.preventDefault();

        // 複数ボタンがコピーされている場合は複数ペースト
        if (copiedButtons.length >= 2) {
          pasteButtons();
        } else if (copiedButton) {
          // 単一ボタンの場合は既存のペースト機能を使用
          pasteButton();
        }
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
  }, [mode, selectedButton, copiedButton, copiedButtons, historyIndex, history, pages, currentPageId, selectedButtons]);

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

  // 空いている位置を探す関数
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
  // タスク7.1: Playモードでの複数選択無効化 (Requirement 11.2)
  const toggleMode = () => {
    const newMode = mode === 'edit' ? 'play' : 'edit';
    setMode(newMode);

    // Editモード → Playモード切り替え時にselectedButtonsをクリア
    if (newMode === 'play') {
      clearSelection();
      console.log('Playモードに切り替え: 複数選択をクリア');
    }
  };

  // Undo機能
  // タスク5.1: 複数ボタン操作のUndo対応 (Requirement 8.2)
  // - 一括削除、一括移動、一括コピペを完全に元に戻す
  // - 選択状態（selectedButtons）は維持される
  const undo = () => {
    if (historyIndex > 0) {
      isUndoRedoAction.current = true;
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setPages(history[newIndex]);
      console.log('Undo実行');
      // 注: selectedButtonsは変更されないため、選択状態は維持される
    }
  };

  // Redo機能
  // タスク5.1: 複数ボタン操作のRedo対応 (Requirement 8.3)
  // - 取り消した一括操作を再実行
  // - 選択状態（selectedButtons）は維持される
  const redo = () => {
    if (historyIndex < history.length - 1) {
      isUndoRedoAction.current = true;
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setPages(history[newIndex]);
      console.log('Redo実行');
      // 注: selectedButtonsは変更されないため、選択状態は維持される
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

  // タスク4.1: 選択された複数のボタンを一括削除する関数
  // タスク5.1統合: Undo/Redo対応 (Requirement 8.4)
  // - updateCurrentPageButtons()により、1つのUndoステップとして記録される
  // - Ctrl+Zで一括削除を完全に元に戻せる
  // タスク6.1: LAN同期対応 (Requirement 9.1, 9.3, 9.4)
  // - ホストモードの場合、一括削除メッセージを配信
  const deleteSelectedButtons = () => {
    // 削除対象のボタンIDリストを保存（LAN同期用）
    const buttonIdsToDelete = Array.from(selectedButtons);

    // 選択されたボタンIDを除外したボタンリストを作成
    const remainingButtons = buttons.filter(btn => !selectedButtons.has(btn.id));

    // ボタンリストを更新（Undo履歴にも自動で追加される）
    updateCurrentPageButtons(remainingButtons);

    // 選択状態をクリア
    clearSelection();

    // タスク6.1: ホストモードの場合は一括削除を配信 (Requirement 9.1, 9.3)
    if (syncMode === 'host') {
      broadcastState({
        type: 'button-bulk-delete',
        data: {
          buttonIds: buttonIdsToDelete
        },
        timestamp: new Date().toISOString()
      });
      console.log('✅ 一括削除を配信:', buttonIdsToDelete.length, '個のボタン');
    }
  };

  // ボタンを更新する関数
  const updateButton = (updatedButton: PonButton | Partial<PonButton>) => {
    // 単一ボタンモードでは完全なPonButtonを受け取る
    // 複数ボタンモードでは使用しないため、型ガードで安全に処理
    if ('id' in updatedButton && updatedButton.id) {
      updateCurrentPageButtons(buttons.map(btn =>
        btn.id === updatedButton.id ? updatedButton as PonButton : btn
      ));
    }
  };

  // タスク6.1: 選択された複数のボタンを一括更新する関数
  // タスク5.1統合: Undo/Redo対応 (Requirement 8.4)
  // - updateCurrentPageButtons()により、1つのUndoステップとして記録される
  // タスク6.1: LAN同期対応 (Requirement 9.1, 9.3)
  // - ホストモードの場合、一括更新メッセージを配信
  // TODO: Phase 2でMultiButtonEditorから使用される予定
  // @ts-ignore - Phase 2で使用される予定
  const updateSelectedButtons = (updates: Partial<PonButton>) => {
    // 更新対象のボタンIDリストを保存（LAN同期用）
    const buttonIdsToUpdate = Array.from(selectedButtons);

    // 選択された全てのボタンに更新を適用
    const updatedButtons = buttons.map(btn => {
      if (selectedButtons.has(btn.id)) {
        return { ...btn, ...updates };
      }
      return btn;
    });

    // ボタンリストを更新（Undo履歴にも自動で追加される）
    updateCurrentPageButtons(updatedButtons);

    // タスク6.1: ホストモードの場合は一括更新を配信 (Requirement 9.1, 9.3)
    if (syncMode === 'host') {
      broadcastState({
        type: 'button-bulk-update',
        data: {
          buttonIds: buttonIdsToUpdate,
          updates
        },
        timestamp: new Date().toISOString()
      });

      // メッセージサイズ測定（タスク6.1: Requirement 9.1）
      const messageSize = JSON.stringify({
        type: 'button-bulk-update',
        data: { buttonIds: buttonIdsToUpdate, updates },
        timestamp: new Date().toISOString()
      }).length;
      console.log('✅ 一括更新を配信:', buttonIdsToUpdate.length, '個のボタン, メッセージサイズ:', messageSize, 'bytes (', (messageSize / 1024).toFixed(2), 'KB)');
    }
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

      // グリッドサイズを復元（存在しない場合はデフォルトの60を使用）
      if (preset.gridSize !== undefined) {
        setGridSize(preset.gridSize);
      }

      // OSC受信ポートを復元（存在しない場合はデフォルトの9001を使用）
      if (preset.oscReceivePort !== undefined) {
        setOscReceivePort(preset.oscReceivePort);
      }

      // 右クリック再送信設定を復元（存在しない場合はデフォルトのfalseを使用）
      if (preset.enableRightClickResend !== undefined) {
        setEnableRightClickResend(preset.enableRightClickResend);
      }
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
      gridSize,
      oscReceivePort,
      enableRightClickResend,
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

      // グリッドサイズを復元
      if (filteredPresets[0].gridSize !== undefined) {
        setGridSize(filteredPresets[0].gridSize);
      }

      // OSC受信ポートを復元
      if (filteredPresets[0].oscReceivePort !== undefined) {
        setOscReceivePort(filteredPresets[0].oscReceivePort);
      }

      // 右クリック再送信設定を復元
      if (filteredPresets[0].enableRightClickResend !== undefined) {
        setEnableRightClickResend(filteredPresets[0].enableRightClickResend);
      }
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

      // グリッドサイズを復元（存在しない場合はデフォルトの60を使用）
      if (migratedPreset.gridSize !== undefined) {
        setGridSize(migratedPreset.gridSize);
      }

      // OSC受信ポートを復元（存在しない場合はデフォルトの9001を使用）
      if (migratedPreset.oscReceivePort !== undefined) {
        setOscReceivePort(migratedPreset.oscReceivePort);
      }

      // 右クリック再送信設定を復元（存在しない場合はデフォルトのfalseを使用）
      if (migratedPreset.enableRightClickResend !== undefined) {
        setEnableRightClickResend(migratedPreset.enableRightClickResend);
      }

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

  // Phase 2: タスク10.3 - AABB矩形交差判定
  const isIntersecting = (
    buttonX: number,
    buttonY: number,
    buttonWidth: number,
    buttonHeight: number,
    rectLeft: number,
    rectTop: number,
    rectRight: number,
    rectBottom: number
  ): boolean => {
    const buttonLeft = buttonX;
    const buttonTop = buttonY;
    const buttonRight = buttonX + buttonWidth;
    const buttonBottom = buttonY + buttonHeight;

    return !(
      buttonRight < rectLeft ||
      buttonLeft > rectRight ||
      buttonBottom < rectTop ||
      buttonTop > rectBottom
    );
  };

  // Phase 2: タスク10.2 - 矩形選択マウスハンドラー
  const handleMouseDown = (e: React.MouseEvent) => {
    // Phase 2: タスク10.2 - 左クリックでの矩形選択（Editモードのみ）
    if (e.button === 0 && mode === 'edit') {
      const target = e.target as HTMLElement;

      // ボタンをクリックした場合は矩形選択しない
      if (target.closest('.grid-button')) {
        return;
      }

      // グリッド空白エリアをクリックした場合、矩形選択開始
      if (gridContainerRef.current) {
        const rect = gridContainerRef.current.getBoundingClientRect();
        const worldX = e.clientX - rect.left;
        const worldY = e.clientY - rect.top;

        setSelectionRect({
          isActive: true,
          startX: worldX,
          startY: worldY,
          endX: worldX,
          endY: worldY,
        });
      }
    }
  };

  // 矩形選択のドラッグ
  const handleMouseMove = (e: React.MouseEvent) => {
    // Phase 2: タスク10.2 - 矩形選択中のドラッグ
    if (selectionRect?.isActive && gridContainerRef.current) {
      const rect = gridContainerRef.current.getBoundingClientRect();
      const worldX = e.clientX - rect.left;
      const worldY = e.clientY - rect.top;

      setSelectionRect({
        ...selectionRect,
        endX: worldX,
        endY: worldY,
      });
    }
  };

  // 矩形選択の完了
  const handleMouseUp = (e: React.MouseEvent) => {
    // Phase 2: タスク10.3 - 矩形選択の完了とヒットテスト
    if (e.button === 0 && selectionRect?.isActive) {
      e.preventDefault(); // デフォルト動作を防ぐ
      e.stopPropagation(); // 親要素へのイベント伝播を防ぐ

      const { startX, startY, endX, endY } = selectionRect;

      // 座標正規化（逆方向ドラッグ対応）
      const left = Math.min(startX, endX);
      const top = Math.min(startY, endY);
      const right = Math.max(startX, endX);
      const bottom = Math.max(startY, endY);

      // 最小矩形サイズ閾値（3px未満はキャンセル）
      const width = right - left;
      const height = bottom - top;

      if (width < 3 || height < 3) {
        // 最小サイズ未満の場合、矩形選択をキャンセル
        setSelectionRect(null);
        return;
      }

      // ピクセル座標→グリッド座標に変換
      const GAP = 4;
      const gridLeft = left / (gridSize + GAP);
      const gridTop = top / (gridSize + GAP);
      const gridRight = right / (gridSize + GAP);
      const gridBottom = bottom / (gridSize + GAP);

      // AABB判定で矩形内のボタンを検索
      const hitButtons: string[] = [];
      buttons.forEach(btn => {
        if (isIntersecting(
          btn.x,
          btn.y,
          btn.width,
          btn.height,
          gridLeft,
          gridTop,
          gridRight,
          gridBottom
        )) {
          hitButtons.push(btn.id);
        }
      });

      // 選択状態を更新
      if (hitButtons.length > 0) {
        // 既存の単一選択ボタンも含める
        const combinedSelection = new Set(hitButtons);
        if (selectedButton && !combinedSelection.has(selectedButton.id)) {
          combinedSelection.add(selectedButton.id);
        }
        setSelectedButtons(combinedSelection);
        // 単一選択モードを解除（複数選択モードに移行）
        setSelectedButton(null);

        // 矩形選択完了フラグをセット（次のonClickを無視）
        justCompletedSelectionRef.current = true;
        // 少し遅延してフラグをリセット
        setTimeout(() => {
          justCompletedSelectionRef.current = false;
        }, 50);
      }

      // 矩形選択終了
      setSelectionRect(null);
    }
  };

  // グローバルなマウスアップ（画面外で矩形選択を終了した場合）
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      // Phase 2: タスク10.2 - 矩形選択が画面外で終了した場合もキャンセル
      if (selectionRect?.isActive) {
        setSelectionRect(null);
      }
    };

    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [selectionRect]);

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

  // 複数ボタンをコピーする関数（タスク4.3）
  // Requirement 7.1: Ctrl+C/Cmd+Cで選択された全てのボタンをコピー
  const copySelectedButtons = () => {
    if (selectedButtons.size < 2) return;

    // 選択されたボタンを取得
    const buttonsToCopy = buttons.filter((btn) => selectedButtons.has(btn.id));

    // copiedButtonsに保存
    setCopiedButtons(buttonsToCopy);

    // 既存の単一コピーはクリア
    setCopiedButton(null);

    console.log(`${buttonsToCopy.length}個のボタンをコピーしました`);
  };

  // 複数ボタンをペーストする関数（タスク4.3）
  // Requirement 7.2-7.5: 相対位置を保持し、重なりを避けてペースト
  // タスク5.1統合: Undo/Redo対応 (Requirement 8.4)
  // - updateCurrentPageButtons()により、1つのUndoステップとして記録される
  // - Ctrl+Zで一括ペーストを完全に元に戻せる
  const pasteButtons = () => {
    if (copiedButtons.length < 2) return;

    // 1. 相対位置関係を計算（左上のボタンを基準にする - Requirement 7.3）
    const minX = Math.min(...copiedButtons.map((b) => b.x));
    const minY = Math.min(...copiedButtons.map((b) => b.y));

    // 2. 重なりをチェックして、空いている位置を探す（Requirement 7.4）
    const findNonOverlappingOffset = (): { x: number; y: number } => {
      // 最大10回まで位置を試す（+1, +2, +3, ... のオフセット）
      for (let attempt = 1; attempt <= 10; attempt++) {
        const offsetX = attempt;
        const offsetY = attempt;

        // この位置で全てのボタンが重ならないかチェック
        const testButtons = copiedButtons.map((copiedBtn) => ({
          x: copiedBtn.x - minX + offsetX,
          y: copiedBtn.y - minY + offsetY,
          width: copiedBtn.width,
          height: copiedBtn.height,
        }));

        // 全てのテストボタンが既存ボタンと重ならないかチェック
        const hasAnyOverlap = testButtons.some((testBtn) =>
          buttons.some((existingBtn) => isOverlapping(testBtn, existingBtn))
        );

        if (!hasAnyOverlap) {
          return { x: offsetX, y: offsetY };
        }
      }

      // 見つからない場合はデフォルトのオフセット（+1, +1）
      return { x: 1, y: 1 };
    };

    const offset = findNonOverlappingOffset();

    // 3. 新しいボタンを作成（相対位置関係を保持 - Requirement 7.3）
    const timestamp = Date.now();
    const newButtons: PonButton[] = copiedButtons.map((copiedBtn, index) => ({
      ...copiedBtn,
      id: `button-${timestamp}-${index}`, // ユニークなIDを生成
      x: copiedBtn.x - minX + offset.x,
      y: copiedBtn.y - minY + offset.y,
    }));

    // 4. ボタンを追加（Undo履歴に記録される）
    updateCurrentPageButtons([...buttons, ...newButtons]);

    // 5. ペーストしたボタンを選択状態にする（Requirement 7.5）
    const newButtonIds = new Set(newButtons.map((btn) => btn.id));
    setSelectedButtons(newButtonIds);

    // 単一選択はクリア
    setSelectedButton(null);

    console.log(`${newButtons.length}個のボタンをペーストしました（オフセット: +${offset.x}, +${offset.y}）`);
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

  // 送信先のテスト（TCP接続チェック）を実行する関数
  const testTarget = async (target: OscTarget): Promise<boolean> => {
    if (!socket.current || !rtcConnected) {
      console.error('Socket.IOが接続されていません');
      return false;
    }

    // 入力値の基本チェック
    if (!target.host || target.host.trim() === '') {
      alert('ホスト名が入力されていません。');
      return false;
    }

    if (!target.port || target.port < 1 || target.port > 65535) {
      alert('ポート番号が無効です (1-65535の範囲で入力してください)。');
      return false;
    }

    return new Promise((resolve) => {
      // タイムアウトを設定（3秒）
      const timeout = setTimeout(() => {
        console.warn(`テストタイムアウト: ${target.name} (${target.host}:${target.port})`);
        resolve(false);
      }, 3000);

      // TCP接続テストを実行
      socket.current!.emit('test-osc', {
        host: target.host,
        port: target.port,
      }, (response: { success: boolean; error?: string }) => {
        clearTimeout(timeout);

        if (response.success) {
          console.log(`✅ 接続成功: ${target.name} (${target.host}:${target.port})`);
          resolve(true);
        } else {
          console.error(`❌ 接続失敗: ${target.name} - ${response.error || '不明なエラー'}`);
          resolve(false);
        }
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

    // タスク11.2: LAN同期レイテンシ測定 (Requirement 9.2)
    // タイムスタンプから経過時間を計算（目標: 200ms以内）
    const latencyMs = syncMessage.timestamp
      ? Date.now() - new Date(syncMessage.timestamp).getTime()
      : 0;

    console.log('🔄 handleSyncReceived実行:', {
      syncMode: currentSyncMode,
      messageType: syncMessage.type,
      data: syncMessage.data,
      latencyMs: latencyMs > 0 ? `${latencyMs}ms` : 'N/A'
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

      // タスク6.2: 複数ボタンの一括更新メッセージを受信 (Requirement 9.2)
      case 'button-bulk-update':
        console.log('📝 一括更新を実行:', syncMessage.data.buttonIds?.length, '個のボタン');
        // タスク11.2: レイテンシが200msを超えた場合は警告 (Requirement 9.2)
        if (latencyMs > 200) {
          console.warn(`⚠️ LAN同期レイテンシが目標値を超過: ${latencyMs}ms (目標: 200ms以内)`);
        }
        // 現在のページのボタンリストを取得
        setPages(prev => {
          return prev.map(page => {
            if (page.id === currentPageId) {
              // 指定されたボタンIDに一括更新を適用
              const updatedButtons = page.buttons.map(btn => {
                if (syncMessage.data.buttonIds.includes(btn.id)) {
                  return { ...btn, ...syncMessage.data.updates };
                }
                return btn;
              });
              console.log('  - 更新されたボタン数:', updatedButtons.filter((btn) =>
                syncMessage.data.buttonIds.includes(btn.id)
              ).length);
              return { ...page, buttons: updatedButtons };
            }
            return page;
          });
        });
        break;

      // タスク6.2: 複数ボタンの一括削除メッセージを受信 (Requirement 9.2)
      case 'button-bulk-delete':
        console.log('🗑️ 一括削除を実行:', syncMessage.data.buttonIds?.length, '個のボタン');
        // タスク11.2: レイテンシが200msを超えた場合は警告 (Requirement 9.2)
        if (latencyMs > 200) {
          console.warn(`⚠️ LAN同期レイテンシが目標値を超過: ${latencyMs}ms (目標: 200ms以内)`);
        }
        // 現在のページのボタンリストから指定されたボタンを削除
        setPages(prev => {
          return prev.map(page => {
            if (page.id === currentPageId) {
              const remainingButtons = page.buttons.filter(btn =>
                !syncMessage.data.buttonIds.includes(btn.id)
              );
              console.log('  - 削除前:', page.buttons.length, '個');
              console.log('  - 削除後:', remainingButtons.length, '個');
              return { ...page, buttons: remainingButtons };
            }
            return page;
          });
        });
        break;

      // タスク6.2: 複数ボタンの一括移動メッセージを受信 (Requirement 9.2)
      case 'button-bulk-move':
        console.log('🚚 一括移動を実行:', syncMessage.data.buttonIds?.length, '個のボタン, offset:', syncMessage.data.offsetX, syncMessage.data.offsetY);
        // タスク11.2: レイテンシが200msを超えた場合は警告 (Requirement 9.2)
        if (latencyMs > 200) {
          console.warn(`⚠️ LAN同期レイテンシが目標値を超過: ${latencyMs}ms (目標: 200ms以内)`);
        }
        // 現在のページのボタンリストで指定されたボタンを移動
        setPages(prev => {
          return prev.map(page => {
            if (page.id === currentPageId) {
              const movedButtons = page.buttons.map(btn => {
                if (syncMessage.data.buttonIds.includes(btn.id)) {
                  return {
                    ...btn,
                    x: btn.x + syncMessage.data.offsetX,
                    y: btn.y + syncMessage.data.offsetY
                  };
                }
                return btn;
              });
              console.log('  - 移動されたボタン数:', movedButtons.filter((btn) =>
                syncMessage.data.buttonIds.includes(btn.id)
              ).length);
              return { ...page, buttons: movedButtons };
            }
            return page;
          });
        });
        break;

      default:
        console.warn('⚠️ 未知のメッセージタイプ:', syncMessage.type);
    }
  };

  // --- ドラッグ&ドロップ関連の関数 ---

  // ドラッグ開始時の処理
  const handleDragStart = (button: PonButton) => {
    // ドラッグするボタンが複数選択に含まれていない場合、そのボタンを単独選択
    if (selectedButtons.size >= 2 && !selectedButtons.has(button.id)) {
      // 複数選択を解除して、このボタンを単独選択
      setSelectedButtons(new Set());
      setSelectedButton(button);
    } else if (selectedButtons.size >= 2 && selectedButtons.has(button.id)) {
      // 複数選択の一部をドラッグする場合は、単独選択をクリア
      setSelectedButton(null);
    } else if (selectedButtons.size === 0) {
      // 複数選択がない場合は、このボタンを単独選択
      setSelectedButton(button);
    }
    setDraggingButton(button);
  };

  // ドラッグ終了時の処理
  const handleDragEnd = () => {
    setDraggingButton(null);
    setPreviewPosition(null);  // プレビューを消す
  };

  // グリッド上でのドロップ処理
  const handleGridDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();

    // ドロップした位置を取得（gridContainerを基準にする）
    if (!gridContainerRef.current) return;
    const rect = gridContainerRef.current.getBoundingClientRect();

    // マウスの位置からピクセル座標を計算
    const pixelX = e.clientX - rect.left;
    const pixelY = e.clientY - rect.top;

    // グリッド座標に変換（gap=4pxを考慮）
    const gridX = Math.floor(pixelX / (gridSize + 4));
    const gridY = Math.floor(pixelY / (gridSize + 4));

    // ボタンのドロップ処理
    if (draggingButton) {
      // Task 4.2: 複数ボタン選択時は一括移動
      // タスク5.1統合: Undo/Redo対応 (Requirement 8.4)
      // - setPages()により、1つのUndoステップとして記録される
      // - Ctrl+Zで一括移動を完全に元に戻せる
      // タスク6.1: LAN同期対応 (Requirement 9.1, 9.4)
      // - ホストモードの場合、一括移動メッセージを配信
      if (selectedButtons.size >= 2 && selectedButtons.has(draggingButton.id)) {
        // 移動距離（オフセット）を計算
        const offsetX = gridX - draggingButton.x;
        const offsetY = gridY - draggingButton.y;

        // 全ての選択ボタンを移動後の位置で検証
        const selectedButtonsArray = buttons.filter(btn => selectedButtons.has(btn.id));
        const movedButtons = selectedButtonsArray.map(btn => ({
          ...btn,
          x: btn.x + offsetX,
          y: btn.y + offsetY,
        }));

        // 衝突検出: 選択されていないボタンとの重なりをチェック
        const hasOverlap = movedButtons.some(movedBtn => {
          return buttons.some(existingBtn => {
            // 選択ボタン同士の重なりは許可、選択されていないボタンとの重なりのみチェック
            if (selectedButtons.has(existingBtn.id)) return false;
            return isOverlapping(movedBtn, existingBtn);
          });
        });

        if (hasOverlap) {
          // 衝突が検出された場合、移動をキャンセル (Requirement 6.5)
          console.log('複数ボタンの移動先に既にボタンがあります');
          setDraggingButton(null);
          setPreviewPosition(null);
          return;
        }

        // 衝突なし: 全ての選択ボタンを新しい位置に移動
        const updatedButtons = buttons.map(btn => {
          if (selectedButtons.has(btn.id)) {
            return {
              ...btn,
              x: btn.x + offsetX,
              y: btn.y + offsetY,
            };
          }
          return btn;
        });

        // ページを更新（Undo履歴に記録される - タスク5.1）
        const updatedPage: Page = {
          ...currentPage!,
          buttons: updatedButtons,
        };
        setPages(pages.map(p => p.id === currentPageId ? updatedPage : p));

        // タスク6.1: ホストモードの場合は一括移動を配信 (Requirement 9.1, 9.4)
        if (syncMode === 'host') {
          broadcastState({
            type: 'button-bulk-move',
            data: {
              buttonIds: Array.from(selectedButtons),
              offsetX,
              offsetY
            },
            timestamp: new Date().toISOString()
          });
          console.log('✅ 一括移動を配信:', selectedButtons.size, '個のボタン, offset:', offsetX, offsetY);
        }

        setDraggingButton(null);
        setPreviewPosition(null);
        return;
      }

      // 単一ボタン移動（既存ロジック）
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
    if (!draggingButton) return;

    // マウスの位置を取得（gridContainerを基準にする）
    if (!gridContainerRef.current) return;
    const rect = gridContainerRef.current.getBoundingClientRect();
    const pixelX = e.clientX - rect.left;
    const pixelY = e.clientY - rect.top;

    // グリッド座標に変換
    const gridX = Math.floor(pixelX / (gridSize + 4));
    const gridY = Math.floor(pixelY / (gridSize + 4));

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

          {/* タスク2.4: 選択中ボタン数インジケーター */}
          {mode === 'edit' && selectedButtons.size >= 2 && (
            <div className="selection-indicator">
              ✅ {selectedButtons.size}個のボタンを選択中
            </div>
          )}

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
              {/* コピー済みの時だけペーストボタンを表示 */}
              {copiedButton && (
                <button onClick={pasteButton} className="paste-button">
                  📋 ペースト ({copiedButton.label})
                </button>
              )}

              {/* タスク4.3: 複数ボタンコピー時のペーストボタン */}
              {copiedButtons.length >= 2 && (
                <button onClick={pasteButtons} className="paste-button">
                  📋 ペースト ({copiedButtons.length}個のボタン)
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
          }}
          onClick={(e) => {
            // 矩形選択完了直後のクリックを無視
            if (justCompletedSelectionRef.current) {
              return;
            }

            // タスク2.2: 空白エリアクリックで全選択解除
            if (e.target === e.currentTarget) {
              clearSelection();
              setSelectedButton(null);
            }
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
              {buttons.map((button) => (
                <GridButton
                  key={button.id}
                  button={button}
                  mode={mode}
                  isSelected={selectedButton?.id === button.id || selectedButtons.has(button.id)}
                  onDelete={() => deleteButton(button.id)}
                  onOscSend={() => sendOSC(button, false)}
                  onRightClick={() => sendOSC(button, true)}
                  onEdit={(e) => {
                    // タスク2.2: Ctrl/Cmd+クリック判定による複数選択トグル
                    const isMultiSelectKey = e.metaKey || e.ctrlKey;

                    if (isMultiSelectKey) {
                      // Ctrl/Cmd押下中: 複数選択トグル
                      // Phase 2: タスク8.1 - useMultiSelectionフックのtoggleSelection()を使用
                      toggleSelection(button.id);
                    } else {
                      // 通常クリック: 複数選択を解除し、単一選択
                      clearSelection(); // 複数選択をクリア
                      setSelectedButton(button);
                    }
                  }}
                  onDragStart={() => handleDragStart(button)}
                  onDragEnd={handleDragEnd}
                  isDragging={draggingButton?.id === button.id}
                  enableRightClickResend={enableRightClickResend}
                  midiAssignMode={midiAssignMode}
                  onMidiAssignClick={() => handleButtonClickForMidiAssign(button.id)}
                  gridSize={gridSize}
                />
              ))}

              {/* ドラッグ中のプレビュー表示 */}
              {draggingButton && previewPosition && (
                <div
                  className="drag-preview"
                  style={{
                    position: 'absolute',
                    left: `${previewPosition.x * (gridSize + 4)}px`,
                    top: `${previewPosition.y * (gridSize + 4)}px`,
                    width: `${draggingButton.width * gridSize + (draggingButton.width - 1) * 4}px`,
                    height: `${draggingButton.height * gridSize + (draggingButton.height - 1) * 4}px`,
                    backgroundColor: draggingButton.color,
                  }}
                >
                  <span className="preview-label">{draggingButton.label}</span>
                </div>
              )}

              {/* Phase 2: タスク10.1 - 矩形選択範囲の表示 */}
              {mode === 'edit' && selectionRect?.isActive && (
                <SelectionRectangle
                  startX={selectionRect.startX}
                  startY={selectionRect.startY}
                  endX={selectionRect.endX}
                  endY={selectionRect.endY}
                />
              )}
            </>
          )}
        </div>
      </main>

      {/* ボタン編集パネル（Editモードで、ボタンが選択されている時のみ表示） */}
      {/* Phase 2: Task 9.2 - 複数選択時はMultiButtonEditorを表示 */}
      {mode === 'edit' && selectedButtons.size >= 2 && (
        <MultiButtonEditor
          buttons={buttons.filter(btn => selectedButtons.has(btn.id))}
          onUpdate={updateSelectedButtons}
          onClose={() => clearSelection()}
        />
      )}

      {/* 単一ボタン編集パネル（Editモードで、1個のボタンが選択されている時のみ表示） */}
      {mode === 'edit' && selectedButton && selectedButtons.size === 0 && (
        <ButtonEditor
          button={selectedButton}
          onUpdate={updateButton}
          onClose={() => setSelectedButton(null)}
          onCopy={copyButton}
          oscAddressList={oscAddressList}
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
          gridSize={gridSize}
          onUpdateGridSize={setGridSize}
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
