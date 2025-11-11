# WebPon - Web OSC Pondashi

ブラウザで動作するOSC送信用ボタンコントローラー

## 機能

- **グリッドベースのレイアウト**: ボタンを自由に配置
- **EditモードとPlayモード**: 編集と実行を明確に分離
- **ドラッグ＆ドロップ**: ボタンの位置を直感的に変更
- **コピー＆ペースト**: ボタンの複製が可能（Ctrl+C, Ctrl+V）
- **Undo/Redo**: 編集履歴の管理（Ctrl+Z, Ctrl+Shift+Z）
- **衝突検出**: ボタンの重なりを自動的に防止
- **OSC送信**: **WebTransport経由**で超低遅延なOSCメッセージ送信 ⚡
- **カスタマイズ可能**: ボタンの色、サイズ、OSCアドレス等を設定

## WebTransportとは？

**WebTransport**は、WebSocketより低遅延な次世代通信プロトコルです：

- ⚡ **超低遅延**: HTTP/3ベースで、WebSocketより高速
- 📦 **UDP-like通信**: パケットロスがあっても他のメッセージに影響しない
- 🎮 **リアルタイム**: OSC、ゲーム、ライブ配信などに最適
- 🔒 **セキュア**: HTTPS（TLS）で通信を暗号化

VRChatやライブパフォーマンスなど、遅延が重要なアプリケーションに最適です。

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. アプリケーションの起動

**ターミナル1: Webアプリケーション**
```bash
npm run dev
```

**ターミナル2: WebTransport OSCサーバー**
```bash
npm run osc
```

**（レガシー）WebSocketサーバーを使いたい場合**
```bash
npm run osc:websocket
```

### 3. ブラウザでアクセス

#### Chrome/Edge (推奨)

1. https://localhost:5173 を開く
2. ⚠️ 自己署名証明書の警告が表示される
3. 「詳細設定」→「localhost にアクセスする（安全ではありません）」をクリック
4. ヘッダーに「WT 接続済」と表示されればOK

#### Firefox

WebTransportは現在実験的機能です。about:configで有効化が必要：
- `network.webtransport.enabled` を `true` に設定

#### Safari

現在WebTransportは未対応です。代わりに `npm run osc:websocket` を使用してください。

## 使い方

### 基本操作

1. **Editモード**: ボタンの追加・編集・削除
   - 「➕ ボタンを追加」でボタンを作成
   - ボタンをクリックして編集パネルを開く
   - ボタンをドラッグ&ドロップで移動
   - 🗑️ アイコンで削除

2. **Playモード**: OSCメッセージの送信
   - ボタンをクリックしてOSCメッセージを送信
   - OSC接続状態がヘッダーに表示される

### キーボードショートカット（Editモード）

- `Ctrl+C` / `Cmd+C`: ボタンをコピー
- `Ctrl+V` / `Cmd+V`: ボタンをペースト
- `Ctrl+Z` / `Cmd+Z`: 元に戻す
- `Ctrl+Shift+Z` / `Ctrl+Y`: やり直し

### ボタンの編集

Editモードでボタンをクリックすると、右側に編集パネルが表示されます：

- **Label**: ボタンに表示するテキスト
- **Color**: ボタンの背景色
- **Size**: ボタンの幅と高さ（グリッド単位）
- **OSC Address**: OSCメッセージのアドレス（例: `/avatar/parameter/example`）
- **OSC Value**: OSCメッセージの値（数値）

## OSC設定

### WebTransport OSCサーバーの設定

`webtransport-osc-server.js` の設定を変更することで、送信先を変更できます：

```javascript
const config = {
  wtPort: 4433,           // WebTransportポート（通常変更不要）
  oscHost: '127.0.0.1',   // OSC送信先のIPアドレス
  oscPort: 9000,          // OSC送信先のポート
};
```

### （レガシー）WebSocketサーバーの設定

`osc-bridge.js` の設定を変更することで、送信先を変更できます：

```javascript
const config = {
  wsPort: 8000,           // WebSocketポート（通常変更不要）
  udpHost: '127.0.0.1',   // OSC送信先のIPアドレス
  udpPort: 9000,          // OSC送信先のポート
  udpServerPort: 9001,    // OSC受信ポート（オプション）
};
```

### VRChatでの使用例

VRChatはデフォルトで `127.0.0.1:9000` でOSCメッセージを受信します。

アバターパラメータの例：
- Address: `/avatar/parameters/MyParameter`
- Value: `1` または `0` (Bool)、`0.0`～`1.0` (Float)

## 技術スタック

- **React 18**: UIフレームワーク
- **TypeScript**: 型安全な開発
- **Vite**: 高速な開発環境
- **WebTransport**: 超低遅延な通信プロトコル（HTTP/3） ⚡
- **@fails-components/webtransport**: Node.js WebTransportサーバー
- **osc**: Node.js OSC UDPライブラリ
- **osc-js**: レガシーWebSocketサポート

## プロジェクト構造

```
WebPon/
├── src/
│   ├── App.tsx                    # メインアプリケーション
│   ├── App.css                    # アプリケーションのスタイル
│   ├── types.ts                   # 型定義
│   ├── components/
│   │   ├── GridButton.tsx         # ボタンコンポーネント
│   │   ├── GridButton.css
│   │   ├── ButtonEditor.tsx       # 編集パネル
│   │   └── ButtonEditor.css
│   └── ...
├── webtransport-osc-server.js     # WebTransport OSCサーバー (推奨)
├── osc-bridge.js                  # WebSocket OSCサーバー (レガシー)
├── certs/                         # 自己署名証明書
│   ├── cert.pem
│   └── key.pem
├── package.json
└── README.md
```

## トラブルシューティング

### WebTransportが接続されない

1. **証明書の警告**: ブラウザで証明書を信頼する必要があります
   - Chromeで「詳細設定」→「localhost にアクセスする（安全ではありません）」をクリック

2. **WebTransportサーバーが起動しているか確認**
   - `npm run osc` を実行してサーバーを起動
   - ポート4433が他のアプリケーションに使われていないか確認

3. **ブラウザがWebTransportをサポートしているか確認**
   - Chrome 97以降、Edge 97以降を使用
   - Firefoxは実験的機能として有効化が必要
   - Safariは未対応（`npm run osc:websocket` を使用）

4. **ブラウザのコンソールでエラーメッセージを確認**
   - F12キーで開発者ツールを開く

### OSCメッセージが届かない

1. **WebTransportサーバーのログを確認**（メッセージが転送されているか）
   - ターミナルに `📨 クライアント #X からOSCメッセージ:` と表示されるか確認

2. **送信先アプリケーション（VRChat等）がOSCを受信できる状態か確認**
   - VRChatの場合、OSCを有効化する必要があります

3. **設定を確認**
   - `webtransport-osc-server.js` の `oscHost` と `oscPort` が正しいか確認
   - デフォルト: `127.0.0.1:9000` (VRChat)

### ヘッダーに「WT 未接続」と表示される

1. WebTransportサーバーが起動しているか確認
2. ブラウザで証明書を信頼したか確認
3. `https://localhost:4433/osc` に直接アクセスして証明書を信頼
4. ページをリロード

## ライセンス

MIT
