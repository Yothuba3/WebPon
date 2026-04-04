# Research & Design Decisions

---
**Purpose**: 複数ボタン同時編集機能の技術調査と設計判断の記録

**Usage**:
- 発見フェーズでの調査活動と結果を記録
- design.mdには詳細すぎる設計判断のトレードオフを文書化
- 将来の監査や再利用のための参照と証跡を提供
---

## Summary
- **Feature**: `multi-button-edit`
- **Discovery Scope**: Extension（既存システムの拡張）
- **Key Findings**:
  - React 18の自動バッチング機能により、複数状態更新は最適化済み
  - Set vs Array: 100個のボタン選択では`Set.has()`が`Array.includes()`より約3倍高速（0.071ms vs 0.204ms）
  - 既存のUndo/Redo、LAN同期、コピペ機構はスナップショット方式で拡張容易

## Research Log

### React 18パフォーマンス最適化戦略

**Context**: 100個のボタン選択時のレンダリングパフォーマンス懸念への対応

**Sources Consulted**:
- [React Performance Optimization: Best Practices for 2025](https://dev.to/frontendtoolstech/react-performance-optimization-best-practices-for-2025-2g6b)
- [Speed Without the Sweat — React 18 Performance](https://hookedonui.com/speed-without-the-sweat-mastering-react-18-performance-with-react-memo-usememo-and-usecallback/)
- [React公式ドキュメント: useMemo](https://react.dev/reference/react/useMemo)

**Findings**:
- **Automatic Batching**: React 18では複数の状態更新が自動的にバッチングされ、1回の再レンダリングで処理される
- **useMemo/useCallback使用基準**: Kent C. Doddsの指針に従い、「計測→メモ化→検証」のサイクルで適用
  - 重い計算（noticeably slow）で依存関係が稀に変化する場合のみuseMemo適用
  - React.memoでラップされたコンポーネントへのpropsとして渡す場合に有効
- **過度なメモ化の弊害**: useMemo/useCallbackの不適切な使用は、パフォーマンス向上よりもコストが上回る可能性

**Implications**:
- Phase 1では`useMemo`/`useCallback`を最小限に抑え、React 18の自動バッチングに依存
- Phase 3（最適化フェーズ）でReact DevTools Profilerによる実測後、必要箇所のみメモ化
- 選択状態の更新（`Set`の追加/削除）は軽量な操作のため、メモ化不要と判断

### Set vs Array: 選択状態管理のデータ構造選定

**Context**: `selectedButtons`の型を`string[]`または`Set<string>`のどちらで管理すべきか

**Sources Consulted**:
- [JavaScript Performance: When Set Becomes Faster Than Array.includes()](https://medium.com/@yuri-lima/javascript-performance-when-set-becomes-faster-than-array-includes-0adb3134f95b)
- [Array vs Set vs Object vs Map](https://www.timveletta.com/blog/array-set-object-map/)
- [TypeScript Set VS Array](https://qcode.dev/posts/set/)

**Findings**:
- **時間計算量**: `Set.has()` = O(1) vs `Array.includes()` = O(n)
- **実測ベンチマーク（100要素）**: `Set.has()` = 0.071ms vs `Array.includes()` = 0.204ms（約3倍高速）
- **ブレークイーブンポイント**: 100要素以下ではArrayがわずかに高速だが、数百要素以上ではSetが圧倒的に有利
- **選択状態の操作**: 追加（`add()`）、削除（`delete()`）、存在チェック（`has()`）がSetの主要ユースケース

**Implications**:
- **採用決定**: `Set<string>`を選択状態管理のデータ構造として採用
- **理由**:
  1. 100個選択時のパフォーマンス優位性（3倍高速）
  2. 将来的なスケーラビリティ（100個以上の選択にも対応可能）
  3. 重複排除が自動的に行われる（ボタンIDの一意性保証）
  4. 追加・削除操作がO(1)で効率的
- **配列への変換**: UIレンダリング時は`Array.from(selectedButtons)`で配列化（GridButtonのmap処理用）

### 矩形選択のヒットテストアルゴリズム

**Context**: グリッド上のボタンと矩形選択範囲の交差判定方法

**Sources Consulted**:
- 既存コードベース分析（GridButton.tsx: absolute positioning、GRID_SIZE=60、GAP=4）
- Gap Analysis（gap-analysis.md）の既存UI構造

**Findings**:
- **ボタンの座標系**: グリッド座標 `(x, y)` に対して、ピクセル座標は `x * (GRID_SIZE + GAP), y * (GRID_SIZE + GAP)`
- **ボタンのサイズ**: `width * GRID_SIZE + (width - 1) * GAP` px
- **現在の衝突検出**: `findEmptyPosition()`で空き位置探索済み（gap-analysis.md参照）

**Decision**: 矩形選択範囲内のボタン判定

**Alternatives Considered**:
1. **中心点判定**: ボタンの中心が矩形内にあれば選択
2. **任意交差判定**: ボタンの一部でも矩形と重なれば選択
3. **完全包含判定**: ボタン全体が矩形内にある場合のみ選択

**Selected Approach**: **任意交差判定（Option 2）**

**Rationale**:
- デザインツール（Figma、Sketch）の標準的な挙動に一致
- ユーザーの直感的な操作感（部分的に範囲に入れば選択される）
- 実装も比較的シンプル（矩形の交差判定アルゴリズム）

**Implementation Algorithm**:
```typescript
// 矩形交差判定（AABB: Axis-Aligned Bounding Box）
function isButtonInRectangle(
  button: { x: number, y: number, width: number, height: number },
  rect: { startX: number, startY: number, endX: number, endY: number }
): boolean {
  const buttonLeft = button.x * (GRID_SIZE + GAP);
  const buttonTop = button.y * (GRID_SIZE + GAP);
  const buttonRight = buttonLeft + button.width * GRID_SIZE + (button.width - 1) * GAP;
  const buttonBottom = buttonTop + button.height * GRID_SIZE + (button.height - 1) * GAP;

  const rectLeft = Math.min(rect.startX, rect.endX);
  const rectRight = Math.max(rect.startX, rect.endX);
  const rectTop = Math.min(rect.startY, rect.endY);
  const rectBottom = Math.max(rect.startY, rect.endY);

  return !(
    buttonRight < rectLeft ||
    buttonLeft > rectRight ||
    buttonBottom < rectTop ||
    buttonTop > rectBottom
  );
}
```

**Trade-offs**:
- ✅ ユーザー体験の向上（直感的な選択操作）
- ✅ 標準的なUIパターンに準拠
- ⚠️ 中心点判定よりわずかに計算量が増加（実用上は無視できるレベル）

**Follow-up**: Phase 1実装後のユーザーフィードバックで、必要に応じて設定で切り替え可能にする

### LAN同期プロトコル拡張

**Context**: 複数ボタンの一括操作をLAN同期で他クライアントに伝播する方法

**Sources Consulted**:
- 既存コード分析（types.ts: `SyncMessageType`, App.tsx: `handleSyncReceived`）
- Gap Analysis: 既存のLAN同期機構

**Findings**:
- **既存メッセージタイプ**: `'button-update'`, `'button-add'`, `'button-delete'`（単一ボタンのみ）
- **Socket.IOベース**: メッセージはJSON形式で送受信
- **ホスト→ゲスト配信**: ホストの変更を全ゲストにブロードキャスト

**Decision**: 新しいメッセージタイプの追加

**Selected Approach**: 一括操作専用のメッセージタイプ

```typescript
export type SyncMessageType =
  | 'full-sync'
  | 'page-update'
  | 'button-update'
  | 'button-add'
  | 'button-delete'
  | 'targets-update'
  | 'settings-update'
  | 'button-bulk-update'   // 新規: 複数ボタンの一括更新
  | 'button-bulk-delete'   // 新規: 複数ボタンの一括削除
  | 'button-bulk-move';    // 新規: 複数ボタンの一括移動
```

**Rationale**:
- 既存の単一ボタンメッセージタイプと明確に区別
- 将来的な最適化（バッチング、差分圧縮）が容易
- 受信側での処理ロジックが単純化（一括操作専用のハンドラー）

**Message Payload Example**:
```typescript
{
  type: 'button-bulk-update',
  data: {
    buttonIds: ['btn-1', 'btn-2', 'btn-3'],
    updates: { color: '#ff0000', width: 2 }  // Partial<PonButton>
  },
  timestamp: '2026-04-04T21:30:00Z'
}
```

**Trade-offs**:
- ✅ 効率的な一括操作の伝播
- ✅ 100個のボタン更新時も1つのメッセージで完結（ネットワーク効率向上）
- ❌ 既存の`SyncMessageType`の拡張が必要（types.ts、受信側ハンドラー）

**Follow-up**: Phase 3でメッセージサイズ最適化（差分のみ送信、gzip圧縮等）を検討

## Architecture Pattern Evaluation

| Option | Description | Strengths | Risks / Limitations | Notes |
|--------|-------------|-----------|---------------------|-------|
| **Option A: App.tsx直接拡張** | 既存のApp.tsxに`selectedButtons: Set<string>`を追加し、全ロジックを統合 | 最小限のファイル追加、既存パターン踏襲、学習コスト低 | App.tsxのさらなる肥大化（2558行→3000行超）、責務の集中 | Phase 1で採用、早期価値提供 |
| **Option B: カスタムフック分離** | `useMultiSelection.ts`, `useBulkEdit.ts`にロジック抽出 | 関心の分離、テスト容易性、App.txの肥大化防止 | 初期実装コスト増、インターフェース設計の複雑さ | Phase 2で移行、長期保守性向上 |
| **Option C: 新規コンポーネント作成** | `MultiButtonEditor.tsx`を単独コンポーネントとして作成 | 単一責務、既存ButtonEditorと分離 | ファイル数増加（26→30）、統合コスト | Phase 2でButtonEditor拡張から移行 |
| **Hybrid (採用決定)** | Phase 1でOption A、Phase 2でOption B+Cに段階的移行 | 早期リリース、リスク分散、柔軟性 | 複数回のリファクタリング、計画調整コスト | Gap Analysisの推奨アプローチ |

**Selected Pattern**: **Hybrid Approach（段階的移行）**

## Design Decisions

### Decision: `ButtonEditor`拡張 vs `MultiButtonEditor`新規作成

**Context**: 複数ボタン選択時の編集パネルUIをどう実装するか

**Alternatives Considered**:
1. **既存ButtonEditor拡張**: `buttons?: PonButton[]` propsを追加し、条件分岐で複数モード対応
2. **新規MultiButtonEditor**: 複数ボタン専用の独立したコンポーネントを作成

**Selected Approach**: **Phase 1でOption 1（拡張）、Phase 2でOption 2（新規）に移行**

**Rationale**:
- **Phase 1目標**: 最小限の変更で基本機能を3日以内にリリース
- **Phase 2目標**: 保守性向上のため、単一/複数編集パネルを分離

**Phase 1 Implementation**:
```typescript
interface ButtonEditorProps {
  button?: PonButton;           // 単一ボタン（従来）
  buttons?: PonButton[];        // 複数ボタン（新規）
  onUpdate: (updates: Partial<PonButton>) => void;  // 一括更新用に変更
  // ...
}

export function ButtonEditor({ button, buttons, ... }: ButtonEditorProps) {
  const isMultiMode = buttons && buttons.length > 1;

  if (isMultiMode) {
    // 複数ボタン編集モード
  } else {
    // 既存の単一ボタン編集モード
  }
}
```

**Trade-offs**:
- ✅ **Phase 1**: 開発速度優先、既存UIの再利用
- ⚠️ **Phase 1**: ButtonEditorの複雑度増加
- ✅ **Phase 2**: 保守性向上、単一責務原則の遵守

**Follow-up**: Phase 2で`MultiButtonEditor.tsx`を作成し、ButtonEditorから一括編集ロジックを完全分離

### Decision: 矩形選択の実装タイミング

**Context**: Phase 1に矩形選択を含めるか、Phase 2に延期するか

**Alternatives Considered**:
1. **Phase 1実装**: Ctrl+クリック、矩形選択、Ctrl+Aを同時リリース
2. **Phase 2延期**: Phase 1はCtrl+クリックのみ、Phase 2で矩形選択追加

**Selected Approach**: **Phase 2延期（Option 2）**

**Rationale**:
- **Phase 1の焦点**: 複数選択の基本機能（Ctrl+クリック、一括編集、一括削除）を確実に動作させる
- **矩形選択の複雑さ**: マウスイベント処理（`onMouseDown`, `onMouseMove`, `onMouseUp`）、ビジュアルオーバーレイ、ヒットテスト等の追加実装が必要
- **リスク軽減**: Phase 1を小規模に保ち、早期フィードバックを得る

**Trade-offs**:
- ✅ Phase 1のリリース時期短縮（2-3日）
- ✅ 基本機能の安定性優先
- ❌ ユーザーはPhase 1で矩形選択を使用不可（Ctrl+クリックで代替）

**Follow-up**: Phase 2で矩形選択を実装し、`SelectionRectangle.tsx`コンポーネントを追加

## Risks & Mitigations

- **Risk 1: App.tsxのさらなる肥大化（2558行→3000行超）**
  - Mitigation: Phase 2でカスタムフック化（`useMultiSelection`, `useBulkEdit`）を実施し、ロジックを分離

- **Risk 2: 100個選択時のパフォーマンス不確実性**
  - Mitigation: Phase 1完了後にReact DevTools Profilerで実測、必要に応じてPhase 3で`useMemo`/`useCallback`を適用

- **Risk 3: グループ編集との排他制御の複雑さ**
  - Mitigation: `selectedGroup`と`selectedButtons`の同時選択を禁止する条件分岐を追加（一方が選択されたら他方をクリア）

- **Risk 4: LAN同期の一括操作メッセージサイズ増大**
  - Mitigation: Phase 3でメッセージ圧縮（gzip）や差分更新を検討、Phase 1/2では実装しない

## References

- [React 18 公式ドキュメント](https://react.dev/) — Concurrent Features、useMemo、useCallback
- [TypeScript 5.6 公式ドキュメント](https://www.typescriptlang.org/) — 型安全性、Generics
- [Socket.IO 公式ドキュメント](https://socket.io/) — LAN同期のメッセージング基盤
- [React Performance Optimization Best Practices 2025](https://dev.to/frontendtoolstech/react-performance-optimization-best-practices-for-2025-2g6b) — パフォーマンス最適化の指針
- [JavaScript Set vs Array Performance](https://medium.com/@yuri-lima/javascript-performance-when-set-becomes-faster-than-array-includes-0adb3134f95b) — Set vs Arrayのベンチマーク
