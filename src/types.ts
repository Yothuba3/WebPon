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

  // OSC受信機能
  receiveOscEnabled?: boolean;           // OSC受信を有効にするか
  receiveOscAddress?: string;            // 受信用OSCアドレス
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
  createdAt: string;       // 作成日時（ISO 8601形式）
  updatedAt: string;       // 更新日時（ISO 8601形式）
}
