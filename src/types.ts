// ============================================
// 型定義ファイル
// ============================================
// TypeScriptでは、データの構造を「型」として定義します
// これにより、間違ったデータを使うとエディタが警告してくれます

// ボタン1つ分のデータ構造
export interface PonButton {
  id: string;              // ボタンを識別するためのID
  label: string;           // ボタンに表示するテキスト
  x: number;               // グリッド上のX座標（左からの位置）
  y: number;               // グリッド上のY座標（上からの位置）
  width: number;           // ボタンの幅（グリッド単位）
  height: number;          // ボタンの高さ（グリッド単位）
  color: string;           // ボタンの色
  oscAddress: string;      // 送信するOSCアドレス（例: "/button/1"）
  oscValue: number | string; // 送信するOSC値（例: 1 または "Hello"）
  targetId?: string;       // 送信先のID（未指定の場合は全ての有効な送信先に送る）
  backgroundImage?: string; // 背景画像（base64データURL）

  // トグルボタン機能
  isToggle?: boolean;                    // トグルボタンかどうか
  toggleState?: boolean;                 // 現在のトグル状態 (true=ON, false=OFF)
  defaultToggleState?: boolean;          // 初期状態 (true=ON, false=OFF)
  onOscAddress?: string;                 // ON状態のOSCアドレス
  onOscValue?: number | string;          // ON状態のOSC値
  offOscAddress?: string;                // OFF状態のOSCアドレス
  offOscValue?: number | string;         // OFF状態のOSC値

  // シーケンスボタン機能
  isSequence?: boolean;                  // シーケンスボタンかどうか
  sequenceSteps?: SequenceStep[];        // 通常モード用のステップ配列
  onSequenceSteps?: SequenceStep[];      // トグルON時のステップ配列
  offSequenceSteps?: SequenceStep[];     // トグルOFF時のステップ配列
  isSequenceRunning?: boolean;           // シーケンス実行中フラグ（一時的）
  currentSequenceStep?: number;          // 現在のステップ番号（一時的）

  // 複数OSCアドレス同時送信機能
  multipleOscEnabled?: boolean;          // 複数OSC送信を有効にするか
  multipleOscAddresses?: Array<{
    id: string;
    address: string;
    value: number | string;
  }>;

  // OSC受信機能
  receiveOscEnabled?: boolean;           // OSC受信を有効にするか
  receiveOscAddress?: string;            // 受信用OSCアドレス

  // MIDI機能
  midiMappings?: MIDIMapping[];          // このボタンに割り当てられたMIDIマッピング
}

// シーケンスステップの設定
export interface SequenceStep {
  id: string;              // ステップを識別するためのID
  oscAddress: string;      // このステップで送信するOSCアドレス
  oscValue: number | string; // このステップで送信するOSC値
  delayMs: number;         // このステップ実行後の待機時間（ミリ秒）
  label?: string;          // ステップの表示名（オプション）
}

// OSC送信先の設定
export interface OscTarget {
  id: string;              // 送信先を識別するためのID
  name: string;            // 送信先の名前（例: "VRChat", "TouchOSC"）
  host: string;            // 送信先のホスト（例: "127.0.0.1"）
  port: number;            // 送信先のポート（例: 9000）
  enabled: boolean;        // この送信先を有効にするか
}

// アプリ全体のモード
export type AppMode = 'edit' | 'play';
// 'edit' = 編集モード（ボタンの配置・設定を変更できる）
// 'play' = 再生モード（ボタンを押してOSCを送信する）

// ページ（1つのタブに対応するボタン配置）
export interface Page {
  id: string;              // ページを識別するためのID
  name: string;            // ページ名（例: "メイン", "シーン1"）
  buttons: PonButton[];    // このページのボタン配置
}

// プリセット（設定の保存パターン）
export interface Preset {
  id: string;              // プリセットを識別するためのID
  name: string;            // プリセット名（例: "ライブ用", "練習用"）
  pages: Page[];           // 複数のページ（タブ）
  targets: OscTarget[];    // 保存されたOSC送信先設定
  gridSize?: number;       // グリッドサイズ（デフォルト: 60px）
  oscReceivePort?: number; // OSC受信ポート（デフォルト: 9001）
  enableRightClickResend?: boolean; // 右クリック再送信設定（デフォルト: false）
  createdAt: string;       // 作成日時（ISO 8601形式）
  updatedAt: string;       // 更新日時（ISO 8601形式）
}

// ========================================
// LAN同期機能の型定義
// ========================================

// 同期モード
export type SyncMode = 'off' | 'host' | 'guest';
// 'off' = 同期オフ（通常モード）
// 'host' = ホストモード（サーバーとして他のクライアントに配信）
// 'guest' = ゲストモード（ホストから設定を受信）

// 接続中のクライアント情報
export interface SyncClient {
  id: string;              // クライアントのSocket.IO ID
  name: string;            // クライアント名（デバイス名等）
  connectedAt: string;     // 接続開始時刻（ISO 8601形式）
}

// 同期状態
export interface SyncState {
  mode: SyncMode;          // 現在の同期モード
  roomCode: string;        // ルームコード（6桁の英数字）
  isConnected: boolean;    // 接続中かどうか
  clients: SyncClient[];   // 接続中のクライアント一覧（ホストのみ）
  hostAddress: string;     // ホストのIPアドレス（ゲストのみ）
  lastSyncAt?: string;     // 最後に同期した時刻（ISO 8601形式）
}

// 同期対象のアプリ状態
export interface AppState {
  pages: Page[];                      // 全ページ
  targets: OscTarget[];               // OSC送信先設定
  oscReceivePort: number;             // OSC受信ポート
  enableRightClickResend: boolean;    // 右クリック再送信設定
  currentPageId: string;              // 現在のページID
}

// 同期メッセージの種類
export type SyncMessageType =
  | 'full-sync'           // 全体の状態を同期
  | 'page-update'         // ページの更新
  | 'page-add'            // ページの追加
  | 'page-delete'         // ページの削除
  | 'button-update'       // ボタンの更新
  | 'button-add'          // ボタンの追加
  | 'button-delete'       // ボタンの削除
  | 'targets-update'      // OSC送信先の更新
  | 'settings-update'     // アプリ設定の更新
  | 'button-bulk-update'  // 複数ボタンの一括更新
  | 'button-bulk-delete'  // 複数ボタンの一括削除
  | 'button-bulk-move';   // 複数ボタンの一括移動

// 同期メッセージ
export interface SyncMessage {
  type: SyncMessageType;   // メッセージの種類
  data: any;               // メッセージのデータ（型は種類によって異なる）
  timestamp: string;       // 送信時刻（ISO 8601形式）
}

// 一括更新メッセージ
export interface BulkUpdateMessage {
  type: 'button-bulk-update';
  data: {
    buttonIds: string[];
    updates: Partial<PonButton>;
  };
  timestamp: string;
}

// 一括削除メッセージ
export interface BulkDeleteMessage {
  type: 'button-bulk-delete';
  data: {
    buttonIds: string[];
  };
  timestamp: string;
}

// 一括移動メッセージ
export interface BulkMoveMessage {
  type: 'button-bulk-move';
  data: {
    buttonIds: string[];
    offsetX: number;
    offsetY: number;
  };
  timestamp: string;
}

// ========================================
// OSCアドレス自動化機能の型定義
// ========================================

// OSCアドレスメタデータ
export interface OscAddressMetadata {
  id: string;                    // ユニークID
  address: string;               // アドレス本体 (/avatar/parameters/...)
  displayName: string;           // 日本語表示名
  category: string;              // カテゴリ（Audio, Motion等）
  description: string;           // 説明文
  valueType: 'int' | 'float' | 'bool' | 'string';  // 値の型
  range?: {
    min: number;
    max: number;
    default: number;
    step?: number;
  };
  recommended?: boolean;         // 推奨度
  deprecated?: boolean;          // 非推奨フラグ
  tags?: string[];               // タグ検索用
  relatedAddresses?: string[];   // 関連アドレス
}

// OSCアドレスリスト全体
export interface OscAddressList {
  version: string;
  metadata: {
    exportedAt: string;
    exportedBy?: string;
    applicationName?: string;
    categories?: Array<{
      id: string;
      name: string;
      icon?: string;
    }>;
  };
  oscAddresses: OscAddressMetadata[];
}

// ========================================
// MIDI機能の型定義
// ========================================

// MIDIメッセージタイプ
export type MIDIMessageType = 'noteOn' | 'noteOff' | 'controlChange';

// MIDIマッピング（ボタンに紐付けられるMIDI入力情報）
export interface MIDIMapping {
  id: string;                      // マッピングのユニークID
  deviceId: string;                // MIDIデバイスID (MIDIInput.id)
  deviceName: string;              // MIDIデバイス名（表示用）
  messageType: MIDIMessageType;    // メッセージタイプ
  channel: number;                 // MIDIチャンネル (0-15)
  note?: number;                   // ノート番号 (0-127, noteOn/noteOffの場合)
  controlNumber?: number;          // CCナンバー (0-127, controlChangeの場合)
  createdAt: string;               // マッピング作成日時
}

// MIDIイベント（内部処理用）
export interface MIDIEvent {
  deviceId: string;                // MIDIデバイスID
  messageType: MIDIMessageType;    // メッセージタイプ
  channel: number;                 // MIDIチャンネル (0-15)
  note?: number;                   // ノート番号（noteOn/noteOffの場合）
  controlNumber?: number;          // CCナンバー（controlChangeの場合）
  velocity?: number;               // ベロシティ (0-127, 使用しないが記録)
  value?: number;                  // CC値 (0-127, controlChangeの場合)
  timestamp: number;               // イベント発生時刻
}

// MIDIアサイン結果
export interface MIDIAssignResult {
  success: boolean;                // アサイン成功/失敗
  buttonId?: string;               // アサインされたボタンID
  mapping?: MIDIMapping;           // 作成されたマッピング情報
  error?: string;                  // エラーメッセージ
}

// 矩形選択範囲（Phase 2: タスク10.2）
export interface SelectionRectangle {
  isActive: boolean;               // 矩形選択が有効かどうか
  startX: number;                  // 開始X座標（ピクセル座標）
  startY: number;                  // 開始Y座標（ピクセル座標）
  endX: number;                    // 終了X座標（ピクセル座標）
  endY: number;                    // 終了Y座標（ピクセル座標）
}
