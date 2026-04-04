# Project Structure

## Organization Philosophy

**Feature-first component structure with centralized types**

- **Flat component directory**: `src/components/` に全コンポーネント配置（26個）
- **Type-driven development**: `src/types.ts` でアプリ全体の型を一元管理
- **Electron + React separation**: `electron/` （Node.js）と `src/` （React）で明確に分離

## Directory Patterns

### Frontend Source (`/src/`)
**Location**: `/src/`
**Purpose**: Reactアプリケーション本体（UI、状態管理、OSC送信ロジック）
**Example**:
```
src/
  App.tsx          # メインアプリケーション（ページ管理、OSC接続、Undo/Redo）
  types.ts         # 全アプリ状態の型定義
  main.tsx         # React エントリーポイント
  components/      # 全UIコンポーネント（フラット配置）
    GridButton.tsx / .css
    ButtonEditor.tsx / .css
    Settings.tsx / .css
    MIDISettings.tsx / .css
    PageTabs.tsx / .css
    ...
```

### Electron Backend (`/electron/`)
**Location**: `/electron/`
**Purpose**: Electronメインプロセス、組み込みOSCサーバー
**Example**:
```
electron/
  main.js         # Electron Main Process（ウィンドウ管理、OSCサーバー起動）
  osc-server.js   # 組み込みOSC UDP サーバー（Socket.IO経由でReactと通信）
```

### Build Output (`/dist/`)
**Location**: `/dist/`
**Purpose**: Viteビルド成果物（production時に `electron/main.js` から読み込まれる）
**Example**: `index.html`, `assets/` （自動生成、git管理外）

### Certificates (`/certs/`)
**Location**: `/certs/`
**Purpose**: WebTransport用の自己署名証明書（開発環境）
**Example**: `cert.pem`, `key.pem`

## Naming Conventions

- **Files**:
  - **TypeScript**: PascalCase（`GridButton.tsx`, `ButtonEditor.tsx`）
  - **Node.js**: kebab-case（`osc-server.js`, `main.js`）
- **Components**: PascalCase export（`export function GridButton()`）
- **Types**: PascalCase interface/type（`PonButton`, `AppMode`, `SyncState`）
- **Functions**: camelCase（`handleButtonClick`, `sendOscMessage`）
- **CSS Classes**: kebab-case（`.grid-button`, `.button-editor-panel`）

## Import Organization

```typescript
// External libraries (React, socket.io, etc.)
import { useState, useEffect } from 'react'
import { io, Socket } from 'socket.io-client'
import JSZip from 'jszip'

// CSS imports
import './App.css'

// Type imports (always from types.ts)
import { AppMode, PonButton, OscTarget, Page, Preset } from './types'

// Component imports (relative from components/)
import { GridButton } from './components/GridButton'
import { ButtonEditor } from './components/ButtonEditor'
```

**Path Aliases**: なし（プロジェクト規模のため相対パスで十分）

## Code Organization Principles

### 1. Type-First Development
- **Rule**: 新機能実装時は `types.ts` に型定義を追加してからコンポーネント実装
- **Example**: トグル機能追加時、`PonButton` に `isToggle?`, `toggleState?` を追加

### 2. Component Co-location
- **Pattern**: コンポーネントと対応するCSSは同じディレクトリに配置
- **Example**: `GridButton.tsx` の直下に `GridButton.css`

### 3. Main App Orchestration
- **App.tsx**: 全ページ・ボタン・OSC接続を統括（1000+ lines）
- **Responsibility**: ステート管理、Undo/Redo、OSC送信、LAN同期、プリセット管理
- **Trade-off**: 大規模化時はカスタムフック（`useOscConnection`, `usePageManager`）への分割を検討

### 4. Electron Separation
- **Rule**: `electron/` はNode.js専用（Reactコードをimportしない）
- **Communication**: Socket.IO経由で `src/` と通信（OSCメッセージ送受信）

### 5. No Feature Directories
- **Rationale**: 26コンポーネントの規模では、feature別ディレクトリ（`/osc`, `/midi`）よりフラット配置が検索しやすい
- **Future**: 50+ コンポーネントになったら feature-first再編を検討

### 6. State Persistence Pattern
```typescript
// LocalStorage保存パターン
useEffect(() => {
  localStorage.setItem('webpon-pages', JSON.stringify(pages))
}, [pages])

// 起動時復元
useEffect(() => {
  const saved = localStorage.getItem('webpon-pages')
  if (saved) setPages(JSON.parse(saved))
}, [])
```

### 7. OSC Message Flow
```
React Component (GridButton)
  → App.tsx (sendOscMessage)
    → Socket.IO emit
      → electron/osc-server.js
        → osc.UDPPort.send()
          → Target Application (VRChat等)
```

---
_Document patterns, not file trees. New files following patterns shouldn't require updates_
