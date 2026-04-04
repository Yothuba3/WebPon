# Technology Stack

## Architecture

**Electron + React Frontend + Embedded Node.js OSC Server**

- **Frontend**: React 18 + TypeScript によるSPA、Viteで高速ビルド
- **Backend**: Electron Main Process で組み込みOSCサーバー（Socket.IO経由でReactと通信）
- **Communication**: WebTransport (HTTP/3) 優先、レガシーWebSocketサポート
- **State**: Reactローカルステート中心、LocalStorageで永続化

## Core Technologies

- **Language**: TypeScript 5.6+
- **Framework**: React 18.3、Electron 39+
- **Runtime**: Node.js 20+ (Electronバンドル)
- **Build Tool**: Vite 6、electron-builder

## Key Libraries

### Realtime Communication
- **osc**: Node.js側のOSC UDP送受信（メインライブラリ）
- **socket.io / socket.io-client**: Electron ↔ React間のリアルタイム通信
- **WebTransport**: HTTP/3ベースの超低遅延プロトコル（ブラウザ版用）

### UI & Developer Experience
- **react-dom**: ReactのDOM操作
- **jszip**: プリセット・OSCアドレスリストのZIPエクスポート/インポート
- **ESLint + TypeScript ESLint**: コード品質管理

### Electron Infrastructure
- **electron-builder**: macOS (dmg/zip)、Windows (nsis/portable) のビルド
- **concurrently / wait-on**: 開発時のVite + Electron並行実行
- **cross-env**: クロスプラットフォーム環境変数

## Development Standards

### Type Safety
- TypeScript strict mode有効
- `types.ts` で全アプリ状態のinterface定義（PonButton、Page、Preset等）
- 原則 `any` 使用禁止、型安全なOSC値処理（`number | string`）

### Code Quality
- ESLint with `@typescript-eslint`、React Hooks/React Refreshプラグイン
- 日本語コメント推奨（ユーザー向けコード説明）

### Testing
現在テストフレームワーク未導入。将来的にVitest + React Testing Libraryを検討。

## Development Environment

### Required Tools
- Node.js 20+ / npm
- Electron開発環境（macOS: Xcode Command Line Tools、Windows: Visual Studio Build Tools）

### Common Commands
```bash
# Dev (Browser): Viteサーバー起動
npm run dev

# Dev (Electron): Vite + Electron同時起動
npm run electron:dev

# Build: TypeScript + Vite production build
npm run build

# Package (macOS): dmg + zip
npm run electron:build:mac

# Package (Windows): nsis + portable
npm run electron:build:win
```

## Key Technical Decisions

### WebTransport over WebSocket
- **理由**: VRChat等のリアルタイムアプリケーションでは数ミリ秒の遅延が体感に影響
- **実装**: 自己署名証明書による開発環境、HTTP/3 (QUIC) でパケットロス耐性向上
- **Fallback**: レガシーWebSocketサーバー（`osc-bridge.js`）も保持

### Electron統合
- **理由**: ブラウザ版では証明書問題やポート制限があるため、デスクトップアプリで配布
- **実装**: `electron/main.js` で OSCサーバー起動、Reactアプリをロード
- **Base Path**: `base: './'` （file:// プロトコル対応）

### Single File State (types.ts)
- **理由**: 小〜中規模アプリのため、状態管理ライブラリ（Redux等）を導入せず型定義を集約
- **実装**: 26個のコンポーネント、全て `types.ts` からimport
- **Trade-off**: 大規模化時はZustand等への移行を検討

### LocalStorage Persistence
- **実装**: プリセット・ページ・OSC設定を `localStorage` に保存/復元
- **理由**: Electronアプリのため、DBやファイルシステムより軽量・シンプル
- **Limitation**: データ量制限あり（大規模プリセットでは将来的にElectronストア検討）

### Component-Scoped CSS
- **Pattern**: 各コンポーネントに対応する `.css` ファイル（例: `GridButton.tsx` + `GridButton.css`）
- **理由**: CSS Modules/Styled Componentsを使わず、シンプルなクラス名管理
- **Convention**: BEMライクな命名（`.grid-button`, `.button-editor`）

---
_Document standards and patterns, not every dependency_
