# Technical Design Document

## Overview

複数ボタン同時編集機能は、WebPonのEditモードにおいて複数のボタンを同時に選択し、一括でプロパティを編集・削除・移動・コピーできる機能を提供します。現在の単一ボタン編集ワークフローを拡張し、VRChatやライブパフォーマンスで大量のボタンを効率的に管理する必要があるユーザーの作業効率を大幅に向上させます。

**Purpose**: Editモードでの複数ボタンの同時選択と一括編集により、レイアウト調整・プロパティ変更・ボタン複製の作業時間を最大80%削減し、効率的なワークフローを実現します。

**Users**: VRChatアバター制御ユーザー、ライブパフォーマンスのDJ/VJ、音響エンジニアなど、WebPonで複数のOSCボタンを管理するEditモードのパワーユーザーが主な対象です。

**Impact**: 既存の単一ボタン選択（`selectedButton: PonButton | null`）を拡張し、複数選択状態（`selectedButtons: Set<string>`）を導入します。Undo/Redo、コピー＆ペースト、LAN同期の各メカニズムは、スナップショット方式を維持したまま複数ボタン操作に対応します。既存のPlayモード、グループ編集、単一ボタン編集機能は完全に互換性を保持します。

### Goals

- **G1**: Ctrl+クリック、矩形選択、Ctrl+Aによる複数ボタンの柔軟な選択機能
- **G2**: 色、サイズ、OSC設定等のプロパティを複数ボタンに一括適用する編集パネル
- **G3**: 複数ボタンの一括削除、一括移動、一括コピー＆ペースト機能
- **G4**: 複数ボタン操作のUndo/Redo対応（1操作=1Undoステップ）
- **G5**: LAN同期環境でホスト/ゲスト間の複数ボタン編集の整合性維持
- **G6**: 最大100個のボタン選択時に500ms以内の選択操作、1秒以内の一括編集完了

### Non-Goals

- **NG1**: ボタンの回転機能（現在未対応のため、矩形選択のヒットテストも回転非対応）
- **NG2**: 複数グループの同時選択（グループと複数ボタンは排他的選択）
- **NG3**: Playモードでの複数選択（Playモードは既存通りOSC送信専用）
- **NG4**: 複数ページ間でのボタン一括移動（ページ内の操作に限定）
- **NG5**: アニメーション付きの一括変更プレビュー（Phase 3以降で検討）

## Architecture

### Existing Architecture Analysis

WebPonは**Electron + React 18 Frontend + Embedded Node.js OSC Server**のアーキテクチャで構築されています。

**現在の状態管理パターン**:
- **App.tsx**: 全ページ、ボタン、OSC接続を統括（2558行、Reactローカルステート中心）
- **LocalStorage永続化**: プリセット、ページ、OSC設定を`localStorage`に保存/復元
- **Undo/Redoメカニズム**: `history: Page[][]`によるスナップショット方式（最大100ステップ）
- **LAN同期**: Socket.IO経由でホスト→ゲストへの`SyncMessage`配信

**既存の選択メカニズム**:
```typescript
// src/App.tsx（現在）
const [selectedButton, setSelectedButton] = useState<PonButton | null>(null);
const [selectedGroup, setSelectedGroup] = useState<ButtonGroup | null>(null);
```

- **単一選択のみ**: 1つのボタンまたは1つのグループのみ選択可能
- **排他的選択**: ボタンとグループは同時に選択不可
- **選択UI**: `GridButton.css`の`.selected`クラス（3px青枠 + グロー）

**統合ポイント**:
- **Undo/Redo**: 既存のスナップショット方式に一括操作を統合
- **コピー＆ペースト**: `copiedButton: PonButton | null`を配列に拡張
- **ドラッグ＆ドロップ**: 選択ボタン全てに同じオフセット適用
- **LAN同期**: 新しい`SyncMessageType`（`button-bulk-update`等）を追加

**制約**:
- **App.txの肥大化**: 既に2558行、さらなる機能追加で3000行超の可能性
- **React 18依存**: Concurrent Features、Automatic Batchingに依存
- **LocalStorage制限**: 大規模プリセット（1000+ボタン）では将来的にElectronストア検討

### Architecture Pattern & Boundary Map

**Selected pattern**: **Hybrid Phased Approach（段階的移行）**

```mermaid
graph TB
    subgraph Phase_1[Phase 1: App.tsx直接拡張]
        App1[App.tsx]
        App1 -->|selectedButtons: Set| GridButton1[GridButton.tsx]
        App1 -->|buttons?: PonButton[]| ButtonEditor1[ButtonEditor.tsx 拡張]
        App1 -->|Undo/Redo| History1[history: Page配列]
        App1 -->|LAN同期| Socket1[Socket.IO]
    end

    subgraph Phase_2[Phase 2: カスタムフック化]
        App2[App.tsx]
        App2 -->|使用| MultiSelection[useMultiSelection.ts]
        App2 -->|使用| BulkEdit[useBulkEdit.ts]
        MultiSelection -->|selectedButtons| GridButton2[GridButton.tsx]
        BulkEdit -->|一括更新| MultiEditor[MultiButtonEditor.tsx 新規]
        App2 -->|矩形選択UI| SelectRect[SelectionRectangle.tsx]
    end

    Phase_1 -->|リファクタリング| Phase_2
```

**Architecture Integration**:
- **Phase 1**: 最小限の変更でApp.tsxに`selectedButtons: Set<string>`を追加、既存ButtonEditorを拡張
- **Phase 2**: カスタムフック（`useMultiSelection`, `useBulkEdit`）にロジック抽出、`MultiButtonEditor.tsx`を新規作成
- **Domain/Feature Boundaries**:
  - **選択管理**: 複数選択状態とCtrl+クリック、矩形選択ロジック
  - **一括編集**: 混在値検出、部分適用ロジック、一括更新
  - **Undo/Redo統合**: スナップショット方式の拡張
  - **LAN同期拡張**: 一括操作メッセージタイプの追加
- **Existing Patterns Preserved**:
  - スナップショット方式のUndo/Redo（`history: Page[][]`）
  - LocalStorage永続化パターン
  - Socket.IOベースのLAN同期
  - Component-Scoped CSS（`.selected`, `.multi-selected`）
- **New Components Rationale**:
  - **Phase 1**: 既存コンポーネント拡張のみ（ButtonEditor、GridButton、App.tsx）
  - **Phase 2**: 保守性向上のため`MultiButtonEditor.tsx`、`SelectionRectangle.tsx`、カスタムフックを分離
- **Steering Compliance**:
  - **Type-First Development**: `types.ts`に複数選択関連の型を先行追加
  - **Component Co-location**: 各コンポーネントに対応するCSSファイルを配置
  - **Flat Component Directory**: `src/components/`に全コンポーネント配置（Phase 2で30個）

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| **Frontend** | React 18.3 | 複数選択状態管理、一括編集UI、リアルタイムレンダリング | Automatic Batchingにより複数状態更新を最適化 |
| **Frontend** | TypeScript 5.6+ | 型安全な複数選択状態（`Set<string>`）、Partial<PonButton>の一括更新 | strict mode有効、`any`使用禁止 |
| **State Management** | React 18 Local State | `selectedButtons: Set<string>`、一括編集フォーム状態 | Redux不使用、LocalStorageで永続化 |
| **UI Styling** | Component-Scoped CSS | `.multi-selected`, `.selection-rectangle`スタイル | BEMライクな命名規則 |
| **Messaging** | Socket.IO 4.8.1（既存） | LAN同期の一括操作メッセージ（`button-bulk-update`等） | 既存のSocket.IOインフラを拡張 |
| **Data Structures** | TypeScript Set | 選択状態管理（`Set.has()` O(1)、`Array.includes()` O(n)より3倍高速） | 100個選択時: Set=0.071ms vs Array=0.204ms |

**Rationale**:
- **Set<string>採用**: 100個選択時のパフォーマンス実測で`Set.has()`が`Array.includes()`より約3倍高速（research.md参照）
- **React 18 Automatic Batching**: 複数状態更新が自動的にバッチングされ、1回の再レンダリングで処理される
- **既存技術スタック踏襲**: 新規ライブラリ導入なし、学習コスト最小化

## System Flows

### 複数ボタン選択フロー

```mermaid
sequenceDiagram
    participant User
    participant App as App.tsx
    participant Grid as GridButton.tsx
    participant Selection as selectedButtons: Set

    User->>Grid: Ctrl+クリック（ボタンID: btn-1）
    Grid->>App: onEdit() + Ctrl key detected
    App->>App: Ctrl key判定
    alt Ctrl押下中
        App->>Selection: selectedButtons.has('btn-1')?
        alt 既に選択済み
            App->>Selection: delete('btn-1')
        else 未選択
            App->>Selection: add('btn-1')
        end
    else Ctrl未押下
        App->>Selection: clear() → add('btn-1')
    end
    App->>Grid: isSelected prop更新
    Grid->>User: .selected クラス適用（青枠表示）
```

**Key Decisions**:
- **Ctrl/Cmd判定**: `e.metaKey || e.ctrlKey`でクロスプラットフォーム対応
- **トグル動作**: 既に選択されているボタンをCtrl+クリックで選択解除
- **単一選択への復帰**: Ctrl未押下の通常クリックで複数選択を解除し、単一選択に戻る

### 一括編集フロー

```mermaid
sequenceDiagram
    participant User
    participant App as App.tsx
    participant Editor as ButtonEditor.tsx
    participant Buttons as PonButton[]

    User->>App: 複数ボタン選択状態（selectedButtons.size >= 2）
    App->>App: 編集パネル表示判定
    App->>Buttons: selectedButtonsからPonButton[]取得
    App->>Editor: buttons prop渡し（複数モード）
    Editor->>Editor: 混在値検出（detectMixedValues）
    Editor->>User: プロパティフィールド表示（混在値="混在"）
    User->>Editor: color="赤"に変更、適用チェックON
    Editor->>App: onUpdate({ color: '赤' })
    App->>Buttons: selectedButtons全てに color='赤' 適用
    App->>App: Undo履歴にスナップショット追加
    App->>User: UI更新（全ボタンが赤色に）
```

**Key Decisions**:
- **混在値検出**: 選択ボタン間でプロパティ値が異なる場合、入力欄に「混在」プレースホルダー表示
- **部分適用**: 適用チェックボックスがONのプロパティのみ更新（OFFは既存値保持）
- **Undo統合**: 一括更新を1つのUndoステップとして記録

### Undo/Redo統合フロー

```mermaid
stateDiagram-v2
    [*] --> 選択中: 複数ボタン選択
    選択中 --> 一括編集: プロパティ変更
    一括編集 --> スナップショット作成: onUpdate()
    スナップショット作成 --> 履歴追加: history.push(pages)
    履歴追加 --> 選択中: UI更新

    選択中 --> Undo実行: Ctrl+Z
    Undo実行 --> 履歴復元: history[historyIndex-1]
    履歴復元 --> [*]: selectedButtons維持

    [*] --> Redo実行: Ctrl+Shift+Z
    Redo実行 --> 履歴復元: history[historyIndex+1]
```

**Key Decisions**:
- **スナップショット方式維持**: 既存の`history: Page[][]`をそのまま使用
- **1操作=1ステップ**: 複数ボタンの一括編集も1つのUndoステップとして記録
- **選択状態の保持**: Undo/Redo実行後も`selectedButtons`を維持（選択状態は履歴に含めない）

### 矩形選択フロー（Phase 2）

```mermaid
sequenceDiagram
    participant User
    participant App as App.tsx
    participant Grid as Grid Background
    participant Selection as SelectionRectangle.tsx

    User->>Grid: mouseDown（空白エリア、グループ外）
    Grid->>App: onMouseDown(e) + 空白判定
    App->>App: setSelectionRect({ isActive: true, startX, startY })

    User->>Grid: mouseDrag
    Grid->>App: onMouseMove(e)
    App->>App: setSelectionRect({ ...prev, endX, endY })
    App->>Selection: 矩形座標更新（リアルタイム表示）

    User->>Grid: mouseUp
    Grid->>App: onMouseUp(e)
    App->>App: 矩形座標正規化（境界ケース処理）
    App->>App: ヒットテスト実行（AABB）
    App->>App: setSelectedButtons(hitButtons)
    App->>App: setSelectionRect(null)
```

**境界ケース処理**:

1. **負の座標（オフスクリーンドラッグ）**:
   - 矩形座標を`Math.max(0, x)`, `Math.max(0, y)`でクリップ
   - グリッド外のドラッグも矩形選択として扱う（負の座標は0に補正）

2. **最小矩形サイズ閾値**:
   - `Math.abs(endX - startX) < 3 || Math.abs(endY - startY) < 3`の場合、矩形選択をキャンセル
   - 意図しないミスクリック（1-2pxのドラッグ）を矩形選択として扱わない

3. **座標正規化（逆方向ドラッグ）**:
   ```typescript
   const normalizedRect = {
     left: Math.min(startX, endX),
     top: Math.min(startY, endY),
     right: Math.max(startX, endX),
     bottom: Math.max(startY, endY)
   };
   ```
   - 右下→左上のドラッグも正しく処理

4. **グループ内ボタンの選択優先度**:
   - Phase 1: 矩形選択はグループ枠を無視し、ボタン座標のみで判定
   - ボタンがグループに所属していても、矩形と交差すれば選択対象
   - グループ自体の選択（`selectedGroup`）は矩形選択で解除される

5. **ヒットテスト（AABB - Axis-Aligned Bounding Box）**:
   ```typescript
   const isIntersecting = (buttonRect: Rect, selectionRect: Rect): boolean => {
     return !(
       buttonRect.right < selectionRect.left ||
       buttonRect.left > selectionRect.right ||
       buttonRect.bottom < selectionRect.top ||
       buttonRect.top > selectionRect.bottom
     );
   };
   ```
   - **部分交差を採用**: ボタンが矩形範囲に少しでも重なれば選択（FigmaやSketchの動作に準拠）
   - 完全包含（ボタン全体が矩形内）は**不採用**（UX上、選択しづらい）

**Key Decisions**:
- **部分交差判定**: Figma/Sketchと同じく、ボタンの一部が矩形に重なれば選択
- **最小矩形サイズ**: 3px未満のドラッグは矩形選択としてキャンセル
- **グループ無視**: 矩形選択はボタン座標のみで判定（グループ境界は無視）

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1, 1.2 | Ctrl+クリックによる複数選択追加/解除 | App.tsx, GridButton.tsx | selectedButtons: Set, isSelected prop | 複数ボタン選択フロー |
| 1.3, 1.4 | 矩形選択（Phase 2） | App.tsx, SelectionRectangle.tsx | 矩形座標state、ヒットテスト関数 | 矩形選択フロー（Phase 2） |
| 1.5 | Ctrl+A全選択 | App.tsx | selectAllButtons() | キーボードイベントハンドラー |
| 1.6 | 選択ボタンのハイライト表示 | GridButton.tsx, GridButton.css | isSelected prop, .selected CSS | - |
| 1.7, 1.8 | 通常クリックで複数選択解除 | App.tsx | clearSelection() | - |
| 2.1, 2.2 | 選択中ボタン数インジケーター | App.tsx（ヘッダー） | selectedButtons.size表示 | - |
| 2.3, 2.4 | 選択状態の視覚的区別 | GridButton.css | .multi-selected クラス | - |
| 3.1-3.7 | 一括編集パネル | ButtonEditor.tsx（Phase 1）, MultiButtonEditor.tsx（Phase 2） | buttons prop, onUpdate | 一括編集フロー |
| 4.1-4.4 | 選択的プロパティ変更 | ButtonEditor.tsx | 適用チェックボックス、部分適用ロジック | - |
| 5.1-5.4 | 一括削除 | App.tsx | deleteSelectedButtons(), confirm()ダイアログ | - |
| 6.1-6.5 | 一括移動 | App.tsx, GridButton.tsx | ドラッグ＆ドロップ、相対位置計算 | 一括移動フロー |
| 7.1-7.5 | 複数コピー＆ペースト | App.tsx | copiedButtons: PonButton[], 相対位置保持 | - |
| 8.1-8.4 | Undo/Redo対応 | App.tsx | history: Page[][], スナップショット方式 | Undo/Redo統合フロー |
| 9.1-9.4 | LAN同期対応 | App.tsx, types.ts | button-bulk-update等メッセージタイプ | LAN同期フロー |
| 10.1-10.4 | パフォーマンス制約 | App.tsx | Set<string>（O(1)操作）、選択数上限100 | - |
| 11.1-11.4 | 既存機能保持 | App.tsx, ButtonEditor.tsx | 条件分岐（単一/複数モード） | - |

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies (P0/P1) | Contracts |
|-----------|--------------|--------|--------------|--------------------------|-----------|
| App.tsx（拡張） | State Management | 複数選択状態管理、一括操作ハンドラー | 1, 2, 5, 6, 7, 8, 9, 10, 11 | types.ts (P0), Socket.IO (P1) | State |
| ButtonEditor.tsx（拡張） | UI/Edit Panel | 一括編集パネル（Phase 1） | 3, 4, 11 | types.ts (P0), App.tsx (P0) | Service, State |
| GridButton.tsx（微修正） | UI/Presentation | 複数選択ハイライト表示 | 1, 2, 11 | types.ts (P0), GridButton.css (P0) | State |
| types.ts（拡張） | Data Model | 複数選択・LAN同期型定義 | 全要件 | - | - |
| MultiButtonEditor.tsx（Phase 2新規） | UI/Edit Panel | 複数ボタン専用編集パネル | 3, 4 | types.ts (P0), App.tsx (P0) | Service, State |
| SelectionRectangle.tsx（Phase 2新規） | UI/Overlay | 矩形選択ビジュアル | 1 | - | - |
| useMultiSelection.ts（Phase 2新規） | Hooks/Logic | 複数選択ロジック抽出 | 1, 2 | types.ts (P0) | Service |
| useBulkEdit.ts（Phase 2新規） | Hooks/Logic | 一括編集ロジック抽出 | 3, 4 | types.ts (P0) | Service |

### State Management Layer

#### App.tsx（拡張）

| Field | Detail |
|-------|--------|
| Intent | 複数選択状態の管理、一括編集・削除・移動・コピペのオーケストレーション |
| Requirements | 1, 2, 5, 6, 7, 8, 9, 10, 11 |

**Responsibilities & Constraints**
- 複数選択状態（`selectedButtons: Set<string>`）の追加・削除・クリア
- Ctrl+クリック、Ctrl+A、矩形選択（Phase 2）のイベントハンドリング
- 一括編集・削除・移動・コピペの実行
- グループ編集との排他制御（`selectedGroup`と`selectedButtons`の同時選択禁止）
- Undo/Redoへのスナップショット追加
- LAN同期メッセージの送受信

**Dependencies**
- Inbound: GridButton.tsx — ボタンクリック、ドラッグイベント (P0)
- Inbound: ButtonEditor.tsx — 一括更新リクエスト (P0)
- Outbound: Socket.IO — LAN同期メッセージ送信 (P1)
- External: types.ts — PonButton, SyncMessageType (P0)

**Contracts**: [x] State

##### State Management

**State Model**:
```typescript
// Phase 1新規追加
const [selectedButtons, setSelectedButtons] = useState<Set<string>>(new Set());

// Phase 2新規追加（矩形選択）
const [selectionRect, setSelectionRect] = useState<{
  isActive: boolean;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
} | null>(null);

// 既存拡張
const [copiedButtons, setCopiedButtons] = useState<PonButton[]>([]); // copiedButton → copiedButtons
```

**Persistence & Consistency**:
- **選択状態**: セッション内のみ有効（LocalStorageに保存しない）
- **コピー済みボタン**: `copiedButtons`もセッション内のみ（ページリロードで消失）
- **Undo/Redo**: 既存の`history: Page[][]`に一括操作のスナップショットを追加

**Concurrency Strategy**:
- React 18のAutomatic Batchingにより、複数状態更新（`setSelectedButtons`, `setPages`等）は1回の再レンダリングで処理
- LAN同期: ホストの一括操作はSocket.IO経由で全ゲストに配信、ゲストは受信後に`handleSyncReceived`で状態更新

**Implementation Notes**
- **Integration**: 既存の`selectedButton`と併存（Phase 1）、Phase 2で`selectedButton`は`selectedButtons.size === 1`の場合のみ使用
- **Validation**: `selectedButtons.size > 100`の場合、警告メッセージ表示 + 最初の100個に制限
- **Risks**: App.tsxが3000行超に肥大化（Phase 2でカスタムフック化により軽減）

### UI/Edit Panel Layer

#### ButtonEditor.tsx（拡張）

| Field | Detail |
|-------|--------|
| Intent | 単一ボタン編集と複数ボタン一括編集の両方に対応したパネル（Phase 1） |
| Requirements | 3, 4, 11 |

**Responsibilities & Constraints**
- 単一ボタンモード: 既存の全プロパティ編集機能を保持
- 複数ボタンモード: 色、サイズ、OSCアドレス、OSC値、グループIDの一括編集
- 混在値の検出と「混在」プレースホルダー表示
- 適用チェックボックスによる選択的プロパティ変更

**Dependencies**
- Inbound: App.tsx — `button` or `buttons` props (P0)
- Outbound: App.tsx — `onUpdate(updates: Partial<PonButton>)` (P0)
- External: types.ts — PonButton, Partial<PonButton> (P0)

**Contracts**: [x] Service [x] State

##### Service Interface

```typescript
interface ButtonEditorProps {
  button?: PonButton;               // 単一ボタンモード（既存）
  buttons?: PonButton[];            // 複数ボタンモード（新規Phase 1）
  onUpdate: (updates: Partial<PonButton>) => void;  // 一括更新用
  onClose: () => void;
  onCopy?: (button: PonButton) => void;  // 単一モードのみ
  oscAddressList?: OscAddressList | null;
  groups?: ButtonGroup[];
}

export function ButtonEditor({ button, buttons, onUpdate, ... }: ButtonEditorProps) {
  const isMultiMode = buttons && buttons.length > 1;

  // 混在値検出
  const detectMixedValues = <K extends keyof PonButton>(key: K): boolean => {
    if (!isMultiMode || !buttons) return false;
    const firstValue = buttons[0][key];
    return buttons.some(btn => btn[key] !== firstValue);
  };

  // ...
}
```

**Preconditions**:
- `button`と`buttons`は排他的（両方同時にundefinedではない、両方同時に値を持たない）
- `buttons`の場合、配列長は2以上（1個の場合は単一モード使用）

**Postconditions**:
- `onUpdate`は`Partial<PonButton>`型の更新オブジェクトを返す（適用チェックONのプロパティのみ含む）
- 混在値のフィールドは、ユーザーが変更しない限り`onUpdate`に含まれない

**Invariants**:
- 単一モードと複数モードで既存の単一編集機能は動作を保持（後方互換性）

##### State Management

**State Model**:
```typescript
// Phase 1追加: 適用チェックボックス状態
const [applyColor, setApplyColor] = useState(false);
const [applyWidth, setApplyWidth] = useState(false);
const [applyHeight, setApplyHeight] = useState(false);
const [applyOscAddress, setApplyOscAddress] = useState(false);
const [applyOscValue, setApplyOscValue] = useState(false);
const [applyGroupId, setApplyGroupId] = useState(false);
```

**Persistence**: なし（編集パネルを閉じるとリセット）

**Concurrency**: なし（単一ユーザーのUI操作）

**Implementation Notes**
- **Integration**: Phase 2で`MultiButtonEditor.tsx`に移行予定、Phase 1は既存ButtonEditorの条件分岐で実装
- **Validation**: プロパティ値の型チェック（width/height: number >= 1、color: string形式）
- **Risks**: ButtonEditorの複雑度増加（単一/複数モードの分岐ロジック）

**Phase 1/2リファクタリング戦略**:
- **Phase 1実装時**: 複数モード分岐コードに`// TODO Phase 2: MultiButtonEditorに移行`コメントを付与
- **移行対象コード範囲**:
  - `isMultiMode`による条件分岐ロジック（約50-80行）
  - `detectMixedValues`関数
  - 適用チェックボックス（`applyColor`, `applyWidth`等）のstate管理
  - 複数モード専用のJSX（混在値表示、適用チェックボックスUI）
- **移行しないコード範囲**:
  - 単一ボタンモードの全機能（既存コードのまま保持）
  - `onUpdate`コールバックの型定義（両モードで共通使用）
- **ユーザー体験への影響**:
  - Phase 1→Phase 2移行は完全に内部リファクタリング（UI動作は変更なし）
  - ButtonEditorは単一モード専用、MultiButtonEditorは複数モード専用として分離
  - App.tsxで`selectedButtons.size >= 2`の場合のみ`<MultiButtonEditor>`をレンダリング

#### MultiButtonEditor.tsx（Phase 2新規作成）

| Field | Detail |
|-------|--------|
| Intent | 複数ボタン専用の一括編集パネル（Phase 2で ButtonEditorから分離） |
| Requirements | 3, 4 |

**Responsibilities & Constraints**
- 複数ボタンの一括編集に特化
- 混在値表示、適用チェックボックス、一括変更プレビュー
- ButtonEditorとのコード重複を最小化

**Dependencies**
- Inbound: App.tsx — `buttons: PonButton[]` (P0)
- Outbound: App.tsx — `onUpdate(updates: Partial<PonButton>)` (P0)
- External: types.ts — PonButton (P0)

**Contracts**: [x] Service [x] State

##### Service Interface

```typescript
interface MultiButtonEditorProps {
  buttons: PonButton[];             // 複数ボタン（2個以上）
  onUpdate: (updates: Partial<PonButton>) => void;
  onClose: () => void;
  oscAddressList?: OscAddressList | null;
  groups?: ButtonGroup[];
}

export function MultiButtonEditor({ buttons, onUpdate, ... }: MultiButtonEditorProps) {
  // ButtonEditorから一括編集ロジックを移行
  // ...
}
```

**Implementation Notes**
- **Integration**: Phase 2でButtonEditorの複数モードロジックを完全移行
- **Validation**: ButtonEditorと同じ検証ロジックを共通化（カスタムフック化検討）
- **Risks**: ButtonEditorとの機能重複（共通ロジックの抽出が必要）

### UI/Presentation Layer

#### GridButton.tsx（微修正）

| Field | Detail |
|-------|--------|
| Intent | 複数選択時のハイライト表示に対応 |
| Requirements | 1, 2, 11 |

**Responsibilities & Constraints**
- `isSelected` propに応じて`.selected`クラスを適用（既存機能）
- 複数選択時も単一選択時と同じビジュアル表示（青枠 + グロー）

**Dependencies**
- Inbound: App.tsx — `isSelected: boolean` prop (P0)
- External: GridButton.css — `.selected` スタイル (P0)

**Contracts**: [x] State

##### State Management

**State Model**: なし（propsのみ受け取る）

**Implementation Notes**
- **Integration**: 既存コードの変更不要（App.tsxから`isSelected={selectedButtons.has(button.id)}`で渡すのみ）
- **Validation**: なし
- **Risks**: なし（最小限の変更）

#### SelectionRectangle.tsx（Phase 2新規作成）

| Field | Detail |
|-------|--------|
| Intent | 矩形選択のビジュアルオーバーレイ表示 |
| Requirements | 1 |

**Responsibilities & Constraints**
- マウスドラッグ中の矩形選択範囲を点線枠 + 半透明背景で表示
- 絶対座標での配置（グリッド上にオーバーレイ）

**Dependencies**
- Inbound: App.tsx — `startX, startY, endX, endY` (P0)
- External: なし

**Contracts**: なし（純粋なプレゼンテーションコンポーネント）

**Implementation Notes**
- **Integration**: `<div className="selection-rectangle" style={{ left, top, width, height }}>`で実装
- **Validation**: なし
- **Risks**: なし

### Hooks/Logic Layer（Phase 2）

#### useMultiSelection.ts（Phase 2新規作成）

| Field | Detail |
|-------|--------|
| Intent | 複数選択状態管理ロジックの抽出 |
| Requirements | 1, 2 |

**Responsibilities & Constraints**
- `selectedButtons: Set<string>`の管理
- `toggleSelection(id)`, `selectInRectangle(rect)`, `selectAll()`, `clearSelection()`の提供
- 矩形選択のヒットテストロジック

**Dependencies**
- External: types.ts — PonButton (P0)

**Contracts**: [x] Service

##### Service Interface

```typescript
interface UseMultiSelectionResult {
  selectedButtons: Set<string>;
  toggleSelection: (id: string) => void;
  selectInRectangle: (rect: { startX: number, startY: number, endX: number, endY: number }) => void;
  selectAll: () => void;
  clearSelection: () => void;
  isSelected: (id: string) => boolean;
}

function useMultiSelection(buttons: PonButton[]): UseMultiSelectionResult {
  const [selectedButtons, setSelectedButtons] = useState<Set<string>>(new Set());

  const toggleSelection = (id: string) => {
    setSelectedButtons(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ...

  return { selectedButtons, toggleSelection, ... };
}
```

**Implementation Notes**
- **Integration**: App.tsxから`useMultiSelection(currentPage.buttons)`で使用
- **Validation**: `selectInRectangle`でヒットテスト時に矩形交差判定（AABB）を実行
- **Risks**: なし

#### useBulkEdit.ts（Phase 2新規作成）

| Field | Detail |
|-------|--------|
| Intent | 一括編集ロジック（混在値検出、一括適用）の抽出 |
| Requirements | 3, 4 |

**Responsibilities & Constraints**
- `detectMixedValues<K>(buttons, key: K): boolean`
- `applyBulkUpdate(buttons, updates: Partial<PonButton>): PonButton[]`

**Dependencies**
- External: types.ts — PonButton (P0)

**Contracts**: [x] Service

##### Service Interface

```typescript
interface UseBulkEditResult {
  detectMixedValues: <K extends keyof PonButton>(buttons: PonButton[], key: K) => boolean;
  applyBulkUpdate: (buttons: PonButton[], updates: Partial<PonButton>) => PonButton[];
}

function useBulkEdit(): UseBulkEditResult {
  const detectMixedValues = <K extends keyof PonButton>(buttons: PonButton[], key: K): boolean => {
    if (buttons.length < 2) return false;
    const firstValue = buttons[0][key];
    return buttons.some(btn => btn[key] !== firstValue);
  };

  const applyBulkUpdate = (buttons: PonButton[], updates: Partial<PonButton>): PonButton[] => {
    return buttons.map(btn => ({ ...btn, ...updates }));
  };

  return { detectMixedValues, applyBulkUpdate };
}
```

**Implementation Notes**
- **Integration**: MultiButtonEditorから`useBulkEdit()`で使用
- **Validation**: `applyBulkUpdate`は型安全な`Partial<PonButton>`のみ受け取る
- **Risks**: なし

## Data Models

### Domain Model

**Aggregates**:
- **Page Aggregate**: `Page`が`PonButton[]`と`ButtonGroup[]`を所有
- **Selection State**: `selectedButtons: Set<string>`はApp.tsxのローカル状態（Pageには含まれない）

**Entities**:
- **PonButton**: ボタンの全プロパティ（id, label, x, y, width, height, color, oscAddress, oscValue等）
- **ButtonGroup**: グループの枠（id, name, x, y, width, height, color）

**Value Objects**: なし（全てEntityまたはPrimitive型）

**Domain Events**: なし（LAN同期のSyncMessageはインフラ層のイベント）

**Business Rules & Invariants**:
- **選択数上限**: `selectedButtons.size <= 100`（要件10.1）
- **排他的選択**: `selectedGroup`が存在する場合、`selectedButtons`は空（要件11.3）
- **ボタンID一意性**: 同一ページ内のボタンIDは一意（既存ルール）

### Logical Data Model

**Structure Definition**:
```typescript
// types.ts拡張（Phase 1）
export type SyncMessageType =
  | 'full-sync'
  | 'page-update'
  | 'button-update'
  | 'button-add'
  | 'button-delete'
  | 'targets-update'
  | 'settings-update'
  | 'button-bulk-update'   // 新規
  | 'button-bulk-delete'   // 新規
  | 'button-bulk-move';    // 新規

// 一括操作用のSyncMessageペイロード
export interface BulkUpdateMessage {
  type: 'button-bulk-update';
  data: {
    buttonIds: string[];
    updates: Partial<PonButton>;
  };
  timestamp: string;
}

export interface BulkDeleteMessage {
  type: 'button-bulk-delete';
  data: {
    buttonIds: string[];
  };
  timestamp: string;
}

export interface BulkMoveMessage {
  type: 'button-bulk-move';
  data: {
    buttonIds: string[];
    offsetX: number;
    offsetY: number;
  };
  timestamp: string;
}
```

**Consistency & Integrity**:
- **Transaction Boundaries**: 一括操作は`setPages`の1回の呼び出しで全ボタンを更新（原子性保証）
- **Undo/Redo**: スナップショット方式により、一括操作全体を1つのステップとして復元可能

**Temporal Aspects**:
- **選択状態**: セッション内のみ（永続化なし）
- **Undo履歴**: 最大100ステップ、古いステップは自動削除

### Data Contracts & Integration

**API Data Transfer**: なし（WebPonはローカルアプリケーション、外部APIなし）

**Event Schemas**:

```typescript
// LAN同期イベント（Socket.IO）
interface SyncMessage {
  type: SyncMessageType;
  data: any;  // type別にBulkUpdateMessage等に型付け
  timestamp: string;
}

// 送信例（ホスト）
socketClient.emit('sync-state', {
  syncMessage: {
    type: 'button-bulk-update',
    data: {
      buttonIds: ['btn-1', 'btn-2', 'btn-3'],
      updates: { color: '#ff0000' }
    },
    timestamp: new Date().toISOString()
  }
});

// 受信例（ゲスト）
socketClient.on('state-synced', (data: { syncMessage: SyncMessage }) => {
  if (data.syncMessage.type === 'button-bulk-update') {
    const { buttonIds, updates } = data.syncMessage.data as BulkUpdateMessage['data'];
    // 全ボタンに一括適用
  }
});
```

**Schema Versioning Strategy**:
- Phase 1/2では新しい`SyncMessageType`を追加するのみ、既存メッセージタイプは変更なし
- 後方互換性: ゲストが古いバージョンの場合、`button-bulk-update`を無視（既存の`button-update`は継続動作）

**Cross-Service Data Management**: なし（LAN同期はP2Pのステート同期、トランザクション不要）

## Error Handling

### Error Strategy

複数ボタン編集機能のエラーは、主にユーザー入力エラーとシステム制約違反の2種類です。LAN同期のネットワークエラーは既存のエラーハンドリングを踏襲します。

### Error Categories and Responses

**User Errors (4xx相当)**:
- **選択数上限超過**: `selectedButtons.size > 100`の場合
  - **Response**: `alert("選択できるボタンは最大100個です。最初の100個のみ選択されます。")`
  - **Recovery**: `selectedButtons`を最初の100個に制限（`Array.from(selectedButtons).slice(0, 100)`）
- **無効なプロパティ値**: width/heightが0以下、colorが不正な形式
  - **Response**: ButtonEditorのフィールドレベルバリデーション、エラーメッセージ表示
  - **Recovery**: 既存値を保持、ユーザーに修正を促す

**System Errors (5xx相当)**:
- **LAN同期の送信失敗**: Socket.IOの接続切断
  - **Response**: 既存のエラーハンドリング（`console.error`、同期状態インジケーター更新）
  - **Recovery**: 再接続後に`full-sync`メッセージで全体同期

**Business Logic Errors (422相当)**:
- **グループ編集と複数ボタン編集の競合**: `selectedGroup`と`selectedButtons`が同時に存在
  - **Response**: グループ編集を自動終了（`setSelectedGroup(null)`）、複数ボタン選択を優先
  - **Guidance**: なし（自動で排他制御）

### Monitoring

- **Error Tracking**: ブラウザのConsoleに`console.error`でログ出力（既存パターン）
- **Logging**: 一括操作の実行ログ（`console.log("一括更新: ${selectedButtons.size}個のボタンを更新")`）
- **Health Monitoring**: なし（ローカルアプリケーション、外部監視不要）

## Testing Strategy

### Unit Tests

1. **useMultiSelection.ts（Phase 2）**:
   - `toggleSelection`: 追加/削除/トグル動作の正確性
   - `selectInRectangle`: 矩形交差判定ロジック（AABB）
   - `selectAll`: 全ボタンID取得の正確性

2. **useBulkEdit.ts（Phase 2）**:
   - `detectMixedValues`: 混在値検出の正確性
   - `applyBulkUpdate`: 一括更新の型安全性

3. **ButtonEditor（拡張）**:
   - 単一モード: 既存機能の後方互換性
   - 複数モード: 混在値プレースホルダー表示、適用チェックボックス動作

### Integration Tests

1. **複数選択 → 一括編集 → Undo/Redo**:
   - Ctrl+クリックで3個選択 → 色変更 → Ctrl+Z → 元の色に戻る

2. **LAN同期: ホスト一括更新 → ゲスト反映**:
   - ホストで5個選択 → サイズ変更 → ゲストのUIが200ms以内に更新

3. **グループ編集と複数ボタン編集の排他制御**:
   - グループ選択中 → ボタンCtrl+クリック → グループ選択が解除される

4. **一括移動 + 衝突検出**:
   - 複数ボタンをドラッグ → 他のボタンと重なる → 移動前の位置に戻る

### E2E/UI Tests

1. **複数選択の基本フロー**:
   - Ctrl+クリックで3個選択 → ヘッダーに「3個のボタンを選択中」表示 → 青枠ハイライト確認

2. **矩形選択（Phase 2）**:
   - グリッド空白をドラッグ → 矩形選択範囲表示 → ドロップで範囲内ボタンが選択される

3. **一括削除の確認ダイアログ**:
   - 5個選択 → Deleteキー押下 → 「5個のボタンを削除しますか？」ダイアログ表示 → OK → ボタン削除

4. **複数コピー＆ペースト**:
   - 3個選択 → Ctrl+C → Ctrl+V → 相対位置を保ったまま3個のボタンがペースト

### Performance/Load Tests

1. **100個選択の応答時間**:
   - Ctrl+A（100個選択） → 選択操作完了まで500ms以内

2. **50個一括編集のレンダリング時間**:
   - 50個選択 → 色変更 → UI更新完了まで1秒以内

3. **React DevTools Profiler測定**:
   - Phase 1完了後、100個選択時の再レンダリングコストを測定
   - 必要に応じてPhase 3で`useMemo`/`useCallback`を適用

4. **LAN同期の一括操作メッセージサイズ**:
   - 100個の一括更新メッセージサイズを測定
   - Phase 3で圧縮（gzip）や差分更新を検討

## Performance & Scalability

### Target Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| 選択操作応答時間（50個） | 500ms以内 | React DevTools Profiler |
| 一括編集完了時間（50個） | 1秒以内 | performance.now()で測定 |
| 選択操作応答時間（100個） | 500ms以内 | React DevTools Profiler |
| 一括編集完了時間（100個） | 1秒以内 | performance.now()で測定 |
| LAN同期遅延（100個一括更新） | 200ms以内 | Socket.IOのタイムスタンプ差分 |
| **LAN同期メッセージサイズ（100個一括更新）** | **50KB以内** | **JSON.stringify().lengthで測定** |

**LAN同期メッセージサイズ検証**:

Phase 1実装完了時に、100個のボタン一括更新時のメッセージサイズを実測します。

**検証手順**:
```typescript
// テストコード例（Phase 1実装後に実行）
const testBulkUpdate: BulkUpdateMessage = {
  type: 'button-bulk-update',
  data: {
    buttonIds: Array.from({ length: 100 }, (_, i) => `btn-${i}`),
    updates: {
      color: '#ff0000',
      width: 100,
      height: 100,
      oscAddress: '/avatar/parameter/test',
      oscValue: '1.0'
    }
  },
  timestamp: new Date().toISOString()
};

const messageSize = JSON.stringify(testBulkUpdate).length;
console.log(`Bulk update message size: ${messageSize} bytes (${(messageSize / 1024).toFixed(2)} KB)`);
```

**想定メッセージサイズ（100個ボタン）**:
- ボタンID: `btn-0` 〜 `btn-99` → 約5 bytes × 100 = 500 bytes
- `updates: Partial<PonButton>`: 最大6プロパティ → 約200 bytes
- JSON構造オーバーヘッド: 約300 bytes
- **合計**: 約1KB（50KB以内の目標を大幅にクリア）

**フォールバック戦略（メッセージサイズ > 50KB の場合）**:

Phase 3で以下の対策を検討:

1. **チャンク分割送信**:
   ```typescript
   // 100個のボタンを10個ずつに分割して送信
   const CHUNK_SIZE = 10;
   for (let i = 0; i < buttonIds.length; i += CHUNK_SIZE) {
     const chunk = buttonIds.slice(i, i + CHUNK_SIZE);
     socketClient.emit('sync-state', {
       syncMessage: {
         type: 'button-bulk-update',
         data: { buttonIds: chunk, updates }
       }
     });
   }
   ```
   - **メリット**: 既存コード変更最小（ループ送信のみ）
   - **デメリット**: 複数メッセージ送信によるネットワーク遅延増加（200ms目標への影響）

2. **差分更新の送信**:
   ```typescript
   // 全プロパティではなく、変更されたプロパティのみ送信
   const updates = { color: '#ff0000' }; // widthやheightが変更されていない場合は除外
   ```
   - **メリット**: メッセージサイズの最小化
   - **デメリット**: 既に実装済み（`Partial<PonButton>`で変更プロパティのみ送信）

3. **警告表示（最終手段）**:
   ```typescript
   if (selectedButtons.size > 50 && messageSize > 50000) {
     alert("選択数が多すぎるため、LAN同期が遅延する可能性があります。");
   }
   ```
   - **メリット**: ユーザーに事前警告
   - **デメリット**: UX低下

**Phase 1での対応方針**:
- メッセージサイズ測定のみ実施（ログ出力）
- 50KB以内の場合、追加対策不要
- 50KBを超える場合、Phase 3でチャンク分割を実装

### Scaling Approaches

**Horizontal Scaling**: なし（ローカルアプリケーション、単一クライアント）

**Vertical Scaling**:
- **メモリ使用量**: `selectedButtons: Set<string>`はボタンIDのみ保持（100個でも数KB）
- **CPU使用率**: React 18のAutomatic Batchingにより、複数状態更新の再レンダリングは最適化済み

### Caching Strategies

**Phase 1**: キャッシュ戦略なし（React 18のAutomatic Batchingに依存）

**Phase 3（必要に応じて）**:
- **useMemo**: 選択ボタンの配列化（`Array.from(selectedButtons)`）をメモ化
- **useCallback**: `toggleSelection`, `selectAll`等のハンドラーをメモ化
- **React.memo**: GridButtonコンポーネントのメモ化（`isSelected` propが変更されない限り再レンダリングしない）

**Trade-offs**:
- ✅ パフォーマンス向上（再レンダリング削減）
- ❌ メモ化のオーバーヘッド（Kent C. Dodds: "計測→メモ化→検証"のサイクル推奨）

### Optimization Techniques

1. **Set<string>の採用**: `Array.includes()`よりO(1)のパフォーマンス（research.md参照）
2. **React 18 Automatic Batching**: 複数状態更新を1回の再レンダリングで処理
3. **条件付きレンダリング**: `selectedButtons.size > 0`の場合のみ選択数インジケーター表示
4. **LAN同期の一括メッセージ**: 100個の個別`button-update`ではなく、1つの`button-bulk-update`で送信

## Migration Strategy

移行戦略は不要です（既存機能の拡張、破壊的変更なし）。

**Backward Compatibility**:
- **単一ボタン選択**: 既存の`selectedButton: PonButton | null`を維持（Phase 1）、Phase 2で`selectedButtons.size === 1`の場合のみ使用に移行
- **ButtonEditor**: 単一モードは既存の動作を完全保持
- **LAN同期**: 新しい`SyncMessageType`（`button-bulk-update`等）を追加するのみ、既存メッセージタイプは変更なし

**Rollback Plan**:
- **Phase 1失敗時**: `selectedButtons`関連のコードをコメントアウトし、既存の単一選択に復帰
- **Phase 2失敗時**: カスタムフック化をロールバック、Phase 1の状態に戻す

## Supporting References

### TypeScript型定義（完全版）

```typescript
// types.ts拡張（Phase 1）
export type SyncMessageType =
  | 'full-sync'
  | 'page-update'
  | 'button-update'
  | 'button-add'
  | 'button-delete'
  | 'targets-update'
  | 'settings-update'
  | 'button-bulk-update'
  | 'button-bulk-delete'
  | 'button-bulk-move';

export interface BulkUpdateMessage {
  type: 'button-bulk-update';
  data: {
    buttonIds: string[];
    updates: Partial<PonButton>;
  };
  timestamp: string;
}

export interface BulkDeleteMessage {
  type: 'button-bulk-delete';
  data: {
    buttonIds: string[];
  };
  timestamp: string;
}

export interface BulkMoveMessage {
  type: 'button-bulk-move';
  data: {
    buttonIds: string[];
    offsetX: number;
    offsetY: number;
  };
  timestamp: string;
}

// Phase 2: 矩形選択範囲
export interface SelectionRectangle {
  isActive: boolean;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}
```

### CSSスタイル定義

```css
/* GridButton.css拡張（Phase 1） */
.grid-button.selected {
  border: 3px solid #3a7ca5 !important;
  box-shadow: 0 0 15px rgba(58, 124, 165, 0.8), 0 0 30px rgba(58, 124, 165, 0.4) !important;
  z-index: 5;
}

/* Phase 2: 矩形選択ビジュアル */
.selection-rectangle {
  position: absolute;
  border: 2px dashed #3a7ca5;
  background-color: rgba(58, 124, 165, 0.2);
  pointer-events: none;
  z-index: 10;
}
```

### パフォーマンス実測例（Phase 3参考）

```typescript
// React DevTools Profilerでの計測例
import { Profiler } from 'react';

function App() {
  const handleRenderCallback = (
    id: string,
    phase: 'mount' | 'update',
    actualDuration: number
  ) => {
    if (selectedButtons.size >= 50) {
      console.log(`[Profiler] ${id} ${phase}: ${actualDuration}ms`);
    }
  };

  return (
    <Profiler id="MultiButtonEdit" onRender={handleRenderCallback}>
      {/* ... */}
    </Profiler>
  );
}
```
