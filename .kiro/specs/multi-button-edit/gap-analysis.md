# Implementation Gap Analysis

## 分析概要

既存のWebPonコードベース（App.tsx: 2558行、26コンポーネント）を分析し、複数ボタン同時編集機能の実装ギャップを評価しました。現在は単一ボタン選択（`selectedButton: PonButton | null`）のみをサポートしており、複数選択・一括編集機能は未実装です。既存のUndo/Redo、コピー＆ペースト、LAN同期、グループ編集の各メカニズムは確立されており、これらを拡張する形での実装が最適と判断されます。

---

## 1. Current State Investigation

### 既存の選択メカニズム

**現在の実装** (`src/App.tsx`):
```typescript
const [selectedButton, setSelectedButton] = useState<PonButton | null>(null);
const [selectedGroup, setSelectedGroup] = useState<ButtonGroup | null>(null);
```

- **単一選択のみ**: 1つのボタンまたは1つのグループのみ選択可能
- **排他的選択**: ボタンとグループは同時に選択不可（ButtonEditorとGroupEditorが排他的に表示）
- **選択UI**: GridButton.tsx L47-52 で `.selected` クラスによるハイライト表示（3px青枠 + グロー）

**選択トリガー** (`src/App.tsx`):
- Editモードでボタンクリック → `setSelectedButton(button)`
- グループクリック → `setSelectedGroup(group)`
- 空白クリック → 選択解除なし（未実装）

**Gap**: 複数選択状態の管理、Ctrl+クリック、矩形選択、Ctrl+Aは完全に未実装

### 既存のUndo/Redo機構

**実装詳細** (`src/App.tsx`):
```typescript
const [history, setHistory] = useState<Page[][]>([[]]); // 全ページ配列のスナップショット
const [historyIndex, setHistoryIndex] = useState(0);
const isUndoRedoAction = useRef(false); // 履歴追加の無限ループ防止フラグ
```

- **スナップショット方式**: 各操作後に `Page[]` 全体を履歴に保存（最大100ステップ）
- **操作単位**: ボタン追加・削除・移動・編集、各操作が1つのステップ
- **Ctrl+Z / Ctrl+Shift+Z**: キーボードショートカット実装済み

**Gap**: 複数ボタンの一括操作を1つのUndoステップとして記録する必要あり

### 既存のコピー＆ペースト機構

**実装詳細** (`src/App.tsx`):
```typescript
const [copiedButton, setCopiedButton] = useState<PonButton | null>(null);

const copyButton = (button: PonButton) => {
  setCopiedButton(button);
};

const pasteButton = () => {
  if (!copiedButton) return;
  // 衝突検出付きの位置探索
  const position = findEmptyPosition(copiedButton.width, copiedButton.height);
  const newButton = { ...copiedButton, id: crypto.randomUUID(), ...position };
  // 新規ボタン追加
};
```

- **単一ボタンのみ**: `PonButton | null` で1つのボタンのみコピー可能
- **衝突回避**: `findEmptyPosition()` で空き位置を自動探索
- **Ctrl+C / Ctrl+V**: キーボードショートカット実装済み

**Gap**: 複数ボタンの配列を保持し、相対位置関係を維持したペーストが必要

### 既存のドラッグ＆ドロップ機構

**実装詳細** (`src/components/GridButton.tsx`):
```typescript
<div
  draggable={mode === 'edit'}
  onDragStart={(e) => { e.stopPropagation(); onDragStart?.(); }}
  onDragEnd={(e) => { e.stopPropagation(); onDragEnd?.(); }}
>
```

**App.tsx での処理**:
- `onDragStart`: ドラッグ対象のボタンIDを保存
- グリッド上の `onDrop`: ドロップ位置にボタンを移動、衝突検出なし（上書き可能）
- `onDragEnd`: ドラッグ状態をリセット

**Gap**: 複数ボタンの同時ドラッグ、全選択ボタンの相対位置保持が未実装

### 既存のLAN同期機構

**実装詳細** (`src/App.tsx`):
```typescript
const [syncMode, setSyncMode] = useState<SyncMode>('off'); // 'off' | 'host' | 'guest'
const [syncConnected, setSyncConnected] = useState(false);

// Socket.IOイベントハンドラ
socketClient.on('state-synced', (data: { syncMessage: SyncMessage }) => {
  handleSyncReceived(data.syncMessage);
});

// 同期メッセージタイプ（types.ts）
export type SyncMessageType =
  | 'full-sync'
  | 'page-update'
  | 'button-update'
  | 'button-add'
  | 'button-delete'
  | 'targets-update'
  | 'settings-update';
```

- **メッセージベース同期**: 各操作を `SyncMessage` としてSocket.IO経由で送信
- **既存操作対応**: 単一ボタンの追加・更新・削除、ページ更新、設定変更
- **ホスト→ゲスト**: ホストの変更を全ゲストに配信

**Gap**: 複数ボタンの一括操作用の新しいメッセージタイプ（`button-bulk-update`, `button-bulk-delete`等）が必要

### 既存の編集パネル

**ButtonEditor.tsx**:
- **Props**: `button: PonButton | null` - 単一ボタンのみ受け取り
- **編集項目**: label, color, width, height, oscAddress, oscValue, groupId, backgroundImage, isToggle, isSequence, multipleOscEnabled等
- **リアルタイム更新**: `onUpdate(button)` で親コンポーネントに変更を通知

**Gap**: 複数ボタン用の一括編集パネル（MultiButtonEditor）が必要、または既存ButtonEditorを拡張

### 既存のUI構造

**App.tsx レイアウト**:
```
<div className="app">
  <header> モード切替、ページタブ、設定ボタン </header>
  <main className="grid-container">
    {/* 無限グリッド（absolute positioning） */}
    {groups.map(group => <ButtonGroupBox />)}
    {buttons.map(button => <GridButton />)}
  </main>
  {mode === 'edit' && selectedButton && <ButtonEditor />}
  {mode === 'edit' && selectedGroup && <GroupEditor />}
</div>
```

- **無限グリッド**: absolute positioningで自由配置、固定グリッドサイズなし
- **コンポーネント分離**: GridButton（表示）、ButtonEditor（編集パネル）で責務分離
- **条件付きレンダリング**: `selectedButton` の有無でパネル表示切替

**Gap**: 選択中ボタン数のインジケーター、矩形選択ビジュアル、一括編集パネル用のUI領域が必要

---

## 2. Requirements Feasibility Analysis

### 技術的要件の整理

#### データモデル（types.ts拡張）
- ✅ **既存**: `PonButton`, `ButtonGroup`, `Page`は完全定義済み
- ❌ **Missing**: 複数選択状態を管理する型
  - `selectedButtons: string[]` （ボタンIDの配列）または `Set<string>`
  - 矩形選択範囲: `{ startX: number, startY: number, endX: number, endY: number }`

#### UI/コンポーネント
- ✅ **既存再利用可能**:
  - `GridButton.tsx`: `.selected` クラスで複数ハイライト対応可能
  - `App.tsx`: 選択状態管理を拡張
- ❌ **Missing**:
  - 選択数インジケーター（例: ヘッダー内に「3個のボタンを選択中」）
  - 矩形選択のビジュアルオーバーレイ（`<div className="selection-rectangle">`）
  - 一括編集パネル（`MultiButtonEditor.tsx` 新規作成 or `ButtonEditor.tsx` 拡張）

#### ビジネスロジック
- ✅ **既存拡張可能**:
  - Undo/Redo: `history` 配列にスナップショット追加
  - コピー＆ペースト: `copiedButton` を `copiedButtons: PonButton[]` に変更
  - ドラッグ＆ドロップ: 選択ボタン全てに同じオフセット適用
- ❌ **Missing**:
  - 選択状態の加算/減算ロジック（Ctrl+クリック）
  - 矩形選択のヒットテスト（ボタンの座標 `(x, y, width, height)` と矩形の交差判定）
  - 一括プロパティ変更の適用ロジック
  - 混在値の検出（選択ボタン間でプロパティが異なる場合）

#### パフォーマンス・非機能要件
- ✅ **既存パフォーマンス**: 現在26コンポーネント、大きなパフォーマンス問題なし
- ⚠️ **潜在リスク**:
  - 100個ボタン選択時の再レンダリングコスト
  - 一括編集時の状態更新バッチング（React 18のautomatic batchingに依存）
- 🔬 **Research Needed**:
  - 50個以上のボタン選択時の実測パフォーマンス
  - `useMemo` / `useCallback` によるレンダリング最適化の必要性

### ギャップと制約の整理

#### 完全に欠けている機能
1. **複数選択状態管理**: `useState<Set<string>>()` または配列での管理
2. **矩形選択UI**: マウスドラッグによる選択範囲描画とヒットテスト
3. **一括編集パネル**: 複数ボタンのプロパティを同時変更するUI
4. **混在値表示**: プロパティが異なる場合のプレースホルダー表示
5. **LAN同期の一括操作対応**: 新しい `SyncMessageType` の追加

#### 既存機能との統合ポイント
- **Undo/Redo**: 既存のスナップショット方式に一括操作を統合
- **コピー＆ペースト**: `copiedButton` を配列に拡張、相対位置計算ロジック追加
- **ドラッグ＆ドロップ**: 選択ボタン全てに同じオフセット適用、衝突検出の拡張
- **グループ編集**: `selectedGroup` と `selectedButtons` の排他制御

#### アーキテクチャ上の制約
- **App.tsx の肥大化**: 既に2558行、複雑度が高い
  - **Constraint**: さらに機能追加すると保守性が低下
  - **Option**: カスタムフック化（`useMultiSelection`, `useBulkEdit`）を検討
- **型定義の集約**: `types.ts` に19個の型定義済み
  - **Constraint**: 型ファイルが大きくなる
  - **現状許容可能**: 追加は2-3個の型のみ
- **LocalStorage永続化**: 複数選択状態は一時的なため保存不要
  - **制約なし**: 選択状態はセッション内のみ有効

---

## 3. Implementation Approach Options

### Option A: Extend Existing Components（既存コンポーネント拡張）

#### 拡張対象ファイル
1. **`src/App.tsx`**:
   - `selectedButtons: Set<string>` stateを追加
   - 矩形選択ロジック（`onMouseDown`, `onMouseMove`, `onMouseUp`）を追加
   - 一括編集・一括削除・一括移動のハンドラーを追加
   - Ctrl+A、Ctrl+クリックのキーボード/マウスイベント処理を追加

2. **`src/components/ButtonEditor.tsx`**:
   - Propsを拡張: `buttons?: PonButton[]` を追加（`button` と排他）
   - 複数ボタンモードの判定: `if (buttons && buttons.length > 1)`
   - 混在値の検出と表示ロジック追加
   - 各プロパティの「適用」チェックボックス追加

3. **`src/types.ts`**:
   - 新しい `SyncMessageType` を追加: `'button-bulk-update'`, `'button-bulk-delete'`, `'button-bulk-move'`

#### 互換性評価
- ✅ **既存UIとの互換性**: 単一選択時は従来通りの動作を保持
- ✅ **既存データモデル**: `PonButton` の変更不要
- ⚠️ **ButtonEditor複雑化**: 単一/複数モードの分岐ロジックが増加

#### 複雑度と保守性
- ⚠️ **App.tsx のさらなる肥大化**: 2558行 → 推定3000行超
  - **Mitigation**: カスタムフック化で責務分離（`useMultiSelection.ts`, `useBulkEdit.ts`）
- ✅ **既存パターン踏襲**: コピペ、Undo/Redoと同じパターンで実装可能
- ✅ **学習コスト低**: 既存の状態管理パターンを拡張するのみ

#### Trade-offs
- ✅ **最小限のファイル追加**: 新規コンポーネント不要、既存ファイルの拡張のみ
- ✅ **既存インフラ活用**: Undo/Redo、LAN同期の仕組みをそのまま利用
- ❌ **App.tsx の責務増大**: 選択、編集、同期、Undo/Redoを全て管理
- ❌ **ButtonEditor の条件分岐**: `if (buttons)` / `if (button)` の分岐が複雑化

---

### Option B: Create New Components（新規コンポーネント作成）

#### 新規作成コンポーネント
1. **`src/components/MultiButtonEditor.tsx`**:
   - **責務**: 複数ボタンの一括編集専用パネル
   - **Props**: `buttons: PonButton[]`, `onUpdate: (updates: Partial<PonButton>) => void`
   - **機能**: 混在値表示、適用チェックボックス、一括変更プレビュー

2. **`src/components/SelectionRectangle.tsx`**:
   - **責務**: 矩形選択のビジュアルオーバーレイ
   - **Props**: `startX, startY, endX, endY`
   - **表示**: 点線枠 + 半透明背景

3. **`src/hooks/useMultiSelection.ts`**:
   - **責務**: 複数選択状態管理とロジック
   - **Export**: `selectedButtons`, `toggleSelection`, `selectInRectangle`, `selectAll`, `clearSelection`

4. **`src/hooks/useBulkEdit.ts`**:
   - **責務**: 一括編集ロジック（混在値検出、一括適用）
   - **Export**: `detectMixedValues`, `applyBulkUpdate`

#### 統合ポイント
- **App.tsx**: カスタムフックを使用、UIは新規コンポーネントをレンダリング
- **既存ButtonEditor**: 単一ボタン専用として保持、複数時はMultiButtonEditorを表示
- **GridButton**: `isSelected` propで複数選択のハイライト表示

#### 責務境界
- **App.tsx**: ページ全体の状態管理、イベントハンドラーの接続
- **useMultiSelection**: 選択状態のビジネスロジック
- **useBulkEdit**: 一括編集のビジネスロジック
- **MultiButtonEditor**: 一括編集UIの表示と入力

#### Trade-offs
- ✅ **関心の分離**: 各コンポーネント/フックが単一責務
- ✅ **テスト容易性**: カスタムフックは独立してテスト可能
- ✅ **App.tsx の肥大化防止**: ロジックを外部に切り出し
- ❌ **ファイル数増加**: 4つの新規ファイル追加（26 → 30コンポーネント）
- ❌ **初期実装コスト**: インターフェース設計とコンポーネント間の統合が必要

---

### Option C: Hybrid Approach（ハイブリッドアプローチ）

#### 組み合わせ戦略

**Phase 1: 基本的な複数選択（Option A拡張）**
- `src/App.tsx` に `selectedButtons: Set<string>` を追加
- Ctrl+クリック、Ctrl+A の実装
- 既存 `ButtonEditor.tsx` を拡張して一括編集の基本機能（色、サイズ）のみサポート
- **Goal**: 最小限の変更で基本機能をリリース

**Phase 2: 高度な機能とリファクタリング（Option B移行）**
- `useMultiSelection.ts`, `useBulkEdit.ts` にロジック抽出
- `MultiButtonEditor.tsx` を新規作成、ButtonEditorから一括編集ロジックを移行
- 矩形選択、混在値表示、適用チェックボックスを追加
- **Goal**: 保守性向上と機能拡充

**Phase 3: パフォーマンス最適化**
- 100個選択時のパフォーマンス測定
- 必要に応じて `useMemo`, `useCallback` 追加
- LAN同期の一括操作バッチング（複数変更を1つのメッセージに集約）

#### リスク軽減策
- **漸進的ロールアウト**: Phase 1で基本機能をユーザーに提供し、フィードバック収集
- **後方互換性**: 既存の単一選択機能は全フェーズで動作保証
- **段階的リファクタリング**: Phase 2でロジック分離、既存機能を壊さない

#### Trade-offs
- ✅ **柔軟性**: ユーザーフィードバックに基づく調整が可能
- ✅ **リスク分散**: 一度に全機能を実装せず、段階的に検証
- ✅ **早期リリース**: Phase 1で基本的な価値を提供
- ❌ **複数回のリファクタリング**: Phase 1→2の移行時にコード変更が発生
- ❌ **計画の複雑さ**: 3フェーズの調整とマイルストーン管理が必要

---

## 4. Out-of-Scope for Gap Analysis

以下の項目は設計フェーズで詳細調査を実施：

### Research Needed

1. **パフォーマンス実測**:
   - 50個、100個のボタン選択時の状態更新とレンダリング時間
   - React DevTools Profilerでボトルネック特定

2. **矩形選択のヒットテストアルゴリズム**:
   - ボタンの回転（現在未対応）を考慮するか
   - 部分的な交差を選択対象に含めるか（境界ケース）

3. **LAN同期のメッセージサイズ最適化**:
   - 100個のボタン一括更新時のペイロードサイズ
   - 差分更新 vs. 全体送信のトレードオフ

4. **混在値の表示方法**:
   - プレースホルダーテキスト（「混在」「---」「Multiple values」）
   - UIライブラリの参考実装（Figma、Sketch等のデザインツール）

5. **キーボードショートカットの競合**:
   - Ctrl+A（全選択）がブラウザのデフォルト動作と競合するか
   - `e.preventDefault()` の影響範囲

---

## 5. Implementation Complexity & Risk

### Effort: M（Medium, 3-7日）

**根拠**:
- **既存パターン活用**: Undo/Redo、コピペ、LAN同期の仕組みは既に確立
- **新規UIコンポーネント**: 一括編集パネル、矩形選択オーバーレイは中程度の実装量
- **状態管理拡張**: `selectedButton` → `selectedButtons` への変更は既存パターンの踏襲
- **統合テスト**: 既存機能（単一選択、グループ編集）との互換性確認が必要

**内訳**:
- Phase 1（基本機能）: 2-3日
- Phase 2（高度な機能）: 2-3日
- Phase 3（最適化）: 1-2日

### Risk: Medium（中リスク）

**根拠**:
- ✅ **既知の技術スタック**: React、TypeScript、Socket.IOは既に使用中
- ⚠️ **複雑な状態管理**: 複数選択とUndo/Redoの整合性維持が必要
- ⚠️ **パフォーマンス不確実性**: 100個選択時の実測データなし（Research Needed）
- ✅ **明確なスコープ**: 要件は具体的で、技術的な不明点は少ない

**リスク軽減策**:
1. **段階的実装**: Hybrid Approach（Option C）で早期検証
2. **パフォーマンステスト**: Phase 1完了後に実測、必要に応じて最適化
3. **既存機能の回帰テスト**: 単一選択、グループ編集、LAN同期の動作確認

---

## 6. Requirement-to-Asset Map

| 要件 | 既存アセット | ギャップ | 対応方針 |
|------|-------------|---------|----------|
| **Req 1: 複数選択** | `selectedButton` state | **Missing**: `selectedButtons: Set<string>`, Ctrl+クリック、矩形選択、Ctrl+A | App.tsx拡張 + 新規ロジック |
| **Req 2: 選択フィードバック** | GridButton.css `.selected` | **Missing**: 選択数インジケーター、矩形選択ビジュアル | ヘッダーにインジケーター追加、SelectionRectangle.tsx（Option B） |
| **Req 3: 一括編集** | ButtonEditor.tsx | **Missing**: 複数ボタン対応、混在値表示 | ButtonEditor拡張（Option A）or MultiButtonEditor.tsx（Option B） |
| **Req 4: 選択的プロパティ変更** | なし | **Missing**: 適用チェックボックス、部分適用ロジック | 一括編集パネルに実装 |
| **Req 5: 一括削除** | 単一ボタン削除ロジック | **Missing**: 複数削除確認ダイアログ | App.tsx拡張、`window.confirm()` 使用 |
| **Req 6: 一括移動** | GridButton drag&drop | **Missing**: 複数ボタン同時ドラッグ、相対位置保持 | App.tsx拡張、選択ボタン全てにオフセット適用 |
| **Req 7: 複数コピペ** | `copiedButton` state | **Missing**: `copiedButtons: PonButton[]`, 相対位置保持 | App.tsx拡張 |
| **Req 8: Undo/Redo対応** | `history: Page[][]` 既存 | **Constraint**: 一括操作を1ステップとして記録 | 既存スナップショット方式で対応可能 |
| **Req 9: LAN同期** | `SyncMessage`, Socket.IO既存 | **Missing**: `button-bulk-update`, `button-bulk-delete` メッセージタイプ | types.ts拡張、App.tsx送受信ロジック追加 |
| **Req 10: パフォーマンス** | React 18 automatic batching | **Unknown**: 100個選択時の実測データなし | **Research Needed**: Phase 1後に実測 |
| **Req 11: 既存機能保持** | 全機能実装済み | **Constraint**: 単一選択、Playモード、グループ編集と排他制御 | 条件分岐で既存動作を保護 |

---

## 7. Recommendations for Design Phase

### 推奨アプローチ: **Option C (Hybrid Approach)**

**理由**:
1. **早期価値提供**: Phase 1で基本的な複数選択・一括編集を3日以内にリリース可能
2. **リスク分散**: 段階的実装でパフォーマンス問題を早期発見
3. **保守性向上**: Phase 2でカスタムフック化、長期的な保守性を確保
4. **既存資産活用**: Undo/Redo、LAN同期の仕組みをそのまま拡張

### Phase 1 優先実装項目
- Ctrl+クリックによる複数選択
- 選択数インジケーター
- 一括編集パネル（色、サイズ、OSCアドレスのみ）
- 一括削除
- Undo/Redo対応

### Phase 2 拡張項目
- 矩形選択
- Ctrl+A（全選択）
- 混在値表示と適用チェックボックス
- カスタムフック化（`useMultiSelection`, `useBulkEdit`）
- LAN同期の一括操作対応

### 設計フェーズで決定すべき事項

1. **一括編集パネルのUI設計**:
   - 既存ButtonEditorを拡張 vs. 新規MultiButtonEditor作成
   - 混在値のプレースホルダー表示方法（「混在」「---」「Multiple values」）
   - 適用チェックボックスのレイアウト

2. **矩形選択のUX**:
   - 選択範囲の視覚表現（点線、塗りつぶし色、透明度）
   - 部分的な交差をどう扱うか（ボタン中心が範囲内 vs. 任意の交差）

3. **パフォーマンス最適化戦略**:
   - Phase 1後の実測結果に基づく最適化方針
   - `useMemo`, `useCallback` の適用範囲
   - LAN同期のバッチング実装

4. **既存機能との統合詳細**:
   - グループ編集と複数ボタン編集の排他制御ロジック
   - Playモードでの複数選択無効化の実装方法

### 次のステップ

設計フェーズでは以下を実施：
1. **詳細設計ドキュメント作成**: コンポーネント構造、状態フロー、UI/UX仕様
2. **パフォーマンス調査**: 大量ボタン選択時の実測とベンチマーク
3. **LAN同期プロトコル拡張**: 新しいメッセージタイプの定義
4. **UI/UXモックアップ**: 一括編集パネル、矩形選択のビジュアル設計

**コマンド**:
```bash
/kiro:spec-design multi-button-edit
```
