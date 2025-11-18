// ============================================
// メインアプリケーションコンポーネント
// ============================================
import { useState, useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import './App.css'
import { AppMode, PonButton, OscTarget, Preset } from './types'
import { GridButton } from './components/GridButton'
import { ButtonEditor } from './components/ButtonEditor'
import { TargetSettings } from './components/TargetSettings'
import { PresetManager } from './components/PresetManager'

// 📚 React解説：
// - useState: Reactの「状態管理」機能
//   画面の表示内容を変えたいデータを管理します
// - コンポーネント: 画面の部品（この場合はApp全体）

function App() {
  // --- 状態の定義 ---
  // useState()は [現在の値, 値を変更する関数] を返します

  // 現在のモード（edit or play）
  const [mode, setMode] = useState<AppMode>('play');

  // ボタンのリスト（最初は空）
  const [buttons, setButtons] = useState<PonButton[]>([]);

  // 📚 Undo&Redo用の履歴管理
  // - history: 過去の状態を保存する配列
  // - historyIndex: 現在どの時点にいるか
  const [history, setHistory] = useState<PonButton[][]>([[]]); // 初期状態は空の配列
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

  // グリッドのサイズ設定
  const GRID_SIZE = 60; // 1マス=60px
  const [gridCols, setGridCols] = useState(12); // 横のマス数
  const [gridRows, setGridRows] = useState(8);  // 縦のマス数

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

  // プリセット管理
  const [presets, setPresets] = useState<Preset[]>([]);
  const [currentPresetId, setCurrentPresetId] = useState<string>('');

  // OSC送信フラッシュ効果
  const [isFlashing, setIsFlashing] = useState(false);

  // --- 履歴管理 ---

  // ボタンが変更されるたびに履歴に追加
  useEffect(() => {
    // Undo/Redoの操作中は履歴を追加しない
    if (isUndoRedoAction.current) {
      isUndoRedoAction.current = false;
      return;
    }

    // 現在のインデックスより後ろの履歴を削除（新しい分岐を作る）
    const newHistory = history.slice(0, historyIndex + 1);
    // 新しい状態を追加
    newHistory.push([...buttons]);

    // 履歴の最大数を制限（100個まで）
    if (newHistory.length > 100) {
      newHistory.shift();
    } else {
      setHistoryIndex(historyIndex + 1);
    }

    setHistory(newHistory);
  }, [buttons]);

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
    // LocalStorageからプリセットを読み込む
    const loadPresets = () => {
      try {
        const saved = localStorage.getItem('webpon-presets');
        const savedCurrentId = localStorage.getItem('webpon-current-preset');

        if (saved) {
          const loadedPresets: Preset[] = JSON.parse(saved);
          if (loadedPresets.length > 0) {
            setPresets(loadedPresets);

            // 保存されていた現在のプリセットIDを復元
            if (savedCurrentId && loadedPresets.find(p => p.id === savedCurrentId)) {
              setCurrentPresetId(savedCurrentId);
              const currentPreset = loadedPresets.find(p => p.id === savedCurrentId);
              if (currentPreset) {
                setButtons(currentPreset.buttons);
                setTargets(currentPreset.targets);
              }
            } else {
              // 保存されたIDが見つからない場合は最初のプリセットを使用
              setCurrentPresetId(loadedPresets[0].id);
              setButtons(loadedPresets[0].buttons);
              setTargets(loadedPresets[0].targets);
            }
            return;
          }
        }

        // LocalStorageに何もない場合、デフォルトプリセットを作成
        const defaultPreset: Preset = {
          id: `preset-${Date.now()}`,
          name: 'デフォルト',
          buttons: [],
          targets: [{ id: 'default', name: 'Default', host: 'localhost', port: 9000, enabled: true }],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        setPresets([defaultPreset]);
        setCurrentPresetId(defaultPreset.id);
        setTargets(defaultPreset.targets);
      } catch (error) {
        console.error('プリセット読込エラー:', error);
        // エラー時はデフォルトプリセットを作成
        const defaultPreset: Preset = {
          id: `preset-${Date.now()}`,
          name: 'デフォルト',
          buttons: [],
          targets: [{ id: 'default', name: 'Default', host: 'localhost', port: 9000, enabled: true }],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setPresets([defaultPreset]);
        setCurrentPresetId(defaultPreset.id);
      }
    };

    loadPresets();
  }, []); // 初回のみ実行

  // --- プリセット自動保存 ---

  useEffect(() => {
    // プリセットが初期化されていない場合は保存しない
    if (presets.length === 0 || !currentPresetId) return;

    // 現在のプリセットを更新
    const updatedPresets = presets.map(preset => {
      if (preset.id === currentPresetId) {
        return {
          ...preset,
          buttons: [...buttons],
          targets: [...targets],
          updatedAt: new Date().toISOString(),
        };
      }
      return preset;
    });

    setPresets(updatedPresets);
  }, [buttons, targets]); // buttons または targets が変更されたら自動保存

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

      // Editモードのみショートカットを有効化
      if (mode !== 'edit') return;

      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const ctrlKey = isMac ? e.metaKey : e.ctrlKey;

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
  }, [mode, selectedButton, copiedButton, historyIndex, history]);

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
    // グリッド全体を走査して空いている位置を探す
    for (let y = 0; y <= gridRows - height; y++) {
      for (let x = 0; x <= gridCols - width; x++) {
        const testButton = { x, y, width, height };
        // 既存のボタンと重なっていないかチェック
        const hasOverlap = buttons.some(btn => isOverlapping(testButton, btn));
        if (!hasOverlap) {
          return { x, y };
        }
      }
    }
    return null; // 空いている場所が見つからない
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
      setButtons(history[newIndex]);
      console.log('Undo実行');
    }
  };

  // Redo機能
  const redo = () => {
    if (historyIndex < history.length - 1) {
      isUndoRedoAction.current = true;
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setButtons(history[newIndex]);
      console.log('Redo実行');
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
    setButtons([...buttons, newButton]); // 既存のボタンに新しいボタンを追加
  };

  // ボタンを削除する関数
  const deleteButton = (id: string) => {
    setButtons(buttons.filter(btn => btn.id !== id));
  };

  // ボタンを更新する関数
  const updateButton = (updatedButton: PonButton) => {
    setButtons(buttons.map(btn =>
      btn.id === updatedButton.id ? updatedButton : btn
    ));
  };

  // --- プリセット管理関数 ---

  // プリセット選択
  const handleSelectPreset = (presetId: string) => {
    const preset = presets.find(p => p.id === presetId);
    if (preset) {
      setCurrentPresetId(presetId);
      setButtons(preset.buttons);
      setTargets(preset.targets);
    }
  };

  // プリセット作成
  const handleCreatePreset = (name: string) => {
    const newPreset: Preset = {
      id: `preset-${Date.now()}`,
      name,
      buttons: [],
      targets: [{ id: 'default', name: 'Default', host: 'localhost', port: 9000, enabled: true }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setPresets([...presets, newPreset]);
    setCurrentPresetId(newPreset.id);
    setButtons([]);
    setTargets(newPreset.targets);
  };

  // プリセット削除
  const handleDeletePreset = (presetId: string) => {
    const filteredPresets = presets.filter(p => p.id !== presetId);
    setPresets(filteredPresets);

    // 削除したのが現在のプリセットの場合、別のプリセットに切り替え
    if (presetId === currentPresetId && filteredPresets.length > 0) {
      setCurrentPresetId(filteredPresets[0].id);
      setButtons(filteredPresets[0].buttons);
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

  // プリセットエクスポート
  const handleExportPreset = (presetId: string) => {
    const preset = presets.find(p => p.id === presetId);
    if (!preset) return;

    try {
      const dataStr = JSON.stringify(preset, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

      const exportFileDefaultName = `webpon-${preset.name}-${new Date().toISOString().split('T')[0]}.json`;

      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    } catch (error) {
      console.error('エクスポートエラー:', error);
    }
  };

  // プリセットインポート
  const handleImportPreset = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const result = e.target?.result;
        if (typeof result === 'string') {
          const importedPreset: Preset = JSON.parse(result);

          // 新しいIDを生成（重複を避ける）
          const newPreset: Preset = {
            ...importedPreset,
            id: `preset-${Date.now()}`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          setPresets([...presets, newPreset]);
          setCurrentPresetId(newPreset.id);
          setButtons(newPreset.buttons);
          setTargets(newPreset.targets);

          console.log(`プリセット「${newPreset.name}」をインポートしました。`);
        }
      } catch (error) {
        console.error('インポートエラー:', error);
        console.error('ファイルの読み込みに失敗しました。正しいJSON形式のプリセットファイルか確認してください。');
      }
    };
    reader.readAsText(file);
  };

  // OSCを送信する関数（Socket.IO版 - 複数送信先対応）
  const sendOSC = (button: PonButton) => {
    if (!socket.current) {
      console.error('Socket.IOが初期化されていません');
      return;
    }

    if (!rtcConnected) {
      console.warn('サーバーに接続されていません');
      return;
    }

    try {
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
          address: button.oscAddress,
          value: button.oscValue,
          host: target.host,
          port: target.port,
        });

        console.log(`✅ OSC送信: ${button.oscAddress} = ${button.oscValue} → ${target.name} (${target.host}:${target.port})`);
      });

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

    setButtons([...buttons, newButton]);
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
    setTargets([...targets, newTarget]);
  };

  // 送信先を更新する関数
  const updateTarget = (updated: OscTarget) => {
    setTargets(targets.map(t => t.id === updated.id ? updated : t));
  };

  // 送信先を削除する関数
  const deleteTarget = (id: string) => {
    setTargets(targets.filter(t => t.id !== id));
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

  // グリッド上でのドロップ処理
  const handleGridDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();

    if (!draggingButton) return;

    // ドロップした位置を取得
    const gridElement = e.currentTarget;
    const rect = gridElement.getBoundingClientRect();

    // マウスの位置からグリッド座標を計算
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // グリッド座標に変換（gap=4pxを考慮）
    const gridX = Math.floor(x / (GRID_SIZE + 4));
    const gridY = Math.floor(y / (GRID_SIZE + 4));

    // グリッドの範囲内に制限
    const clampedX = Math.max(0, Math.min(gridX, gridCols - draggingButton.width));
    const clampedY = Math.max(0, Math.min(gridY, gridRows - draggingButton.height));

    // 新しい位置のボタンを作成
    const testButton = {
      x: clampedX,
      y: clampedY,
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
      x: clampedX,
      y: clampedY,
    };

    updateButton(updatedButton);
    setDraggingButton(null);
    setPreviewPosition(null);
  };

  // ドラッグオーバー時の処理（ドロップを許可するために必要）
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();

    // ドラッグ中でない場合は何もしない
    if (!draggingButton) return;

    // マウスの位置を取得
    const gridElement = e.currentTarget;
    const rect = gridElement.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // グリッド座標に変換
    const gridX = Math.floor(x / (GRID_SIZE + 4));
    const gridY = Math.floor(y / (GRID_SIZE + 4));

    // グリッドの範囲内に制限
    const clampedX = Math.max(0, Math.min(gridX, gridCols - draggingButton.width));
    const clampedY = Math.max(0, Math.min(gridY, gridRows - draggingButton.height));

    // プレビュー位置を更新
    setPreviewPosition({ x: clampedX, y: clampedY });
  };

  // --- 画面の描画（JSX） ---
  // JSXはHTMLに似た書き方でUIを記述します
  return (
    <div className="App">
      {/* ヘッダー部分 */}
      <header className={`app-header ${isFlashing ? 'flashing' : ''}`}>
        <h1>WebPon - OSC Pondashi</h1>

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

          {/* 送信先設定ボタン */}
          <button
            onClick={() => setShowTargetSettings(true)}
            className="settings-button"
            title="OSC送信先設定"
          >
            ⚙️ 送信先設定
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
            {/* グリッド設定 */}
            <div className="settings-group">
              <h3>グリッド設定</h3>
              <div className="settings-row">
                <label>
                  列数:
                  <input
                    type="number"
                    value={gridCols}
                    onChange={(e) => setGridCols(Math.max(1, Math.min(24, Number(e.target.value))))}
                    min="1"
                    max="24"
                  />
                </label>
                <label>
                  行数:
                  <input
                    type="number"
                    value={gridRows}
                    onChange={(e) => setGridRows(Math.max(1, Math.min(16, Number(e.target.value))))}
                    min="1"
                    max="16"
                  />
                </label>
              </div>
            </div>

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
      <main className="grid-container">
        <div
          className="grid"
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${gridCols}, ${GRID_SIZE}px)`,
            gridTemplateRows: `repeat(${gridRows}, ${GRID_SIZE}px)`,
            gap: '4px',
          }}
          onDrop={handleGridDrop}
          onDragOver={handleDragOver}
        >
          {buttons.length === 0 ? (
            <p className="empty-message" style={{ gridColumn: '1 / -1' }}>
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
                  onDelete={() => deleteButton(button.id)}
                  onOscSend={() => sendOSC(button)}
                  onEdit={() => setSelectedButton(button)}
                  onDragStart={() => handleDragStart(button)}
                  onDragEnd={handleDragEnd}
                  isDragging={draggingButton?.id === button.id}
                />
              ))}

              {/* ドラッグ中のプレビュー表示 */}
              {draggingButton && previewPosition && (
                <div
                  className="drag-preview"
                  style={{
                    gridColumn: `${previewPosition.x + 1} / span ${draggingButton.width}`,
                    gridRow: `${previewPosition.y + 1} / span ${draggingButton.height}`,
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
      {mode === 'edit' && selectedButton && (
        <ButtonEditor
          button={selectedButton}
          onUpdate={updateButton}
          onClose={() => setSelectedButton(null)}
          onCopy={copyButton}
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
    </div>
  )
}

export default App
