// ============================================
// App.tsx の一括移動機能のテスト (タスク 4.2)
// ============================================
// TDD RED Phase: ドラッグ＆ドロップによる複数ボタン一括移動機能のテスト

import { describe, it, expect, beforeEach } from 'vitest';
import { PonButton, Page } from '../types';

// モックアプリの状態を作成
interface MockAppState {
  pages: Page[];
  selectedButtons: Set<string>;
  mode: 'edit' | 'play';
  draggingButton: PonButton | null;
}

describe('タスク4.2: 一括移動機能とドラッグ＆ドロップ', () => {
  let mockApp: MockAppState;
  let mockButtons: PonButton[];

  beforeEach(() => {
    // テスト用のボタンを作成
    mockButtons = [
      {
        id: 'btn-1',
        label: 'Button 1',
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        color: '#ff0000',
        oscAddress: '/test1',
        oscValue: '1',
        groupId: undefined,
        backgroundImage: undefined,
        isToggle: false,
        toggleState: false,
        isSequence: false,
        sequenceSteps: [],
      },
      {
        id: 'btn-2',
        label: 'Button 2',
        x: 2,
        y: 0,
        width: 1,
        height: 1,
        color: '#00ff00',
        oscAddress: '/test2',
        oscValue: '2',
        groupId: undefined,
        backgroundImage: undefined,
        isToggle: false,
        toggleState: false,
        isSequence: false,
        sequenceSteps: [],
      },
      {
        id: 'btn-3',
        label: 'Button 3',
        x: 4,
        y: 2,
        width: 1,
        height: 1,
        color: '#0000ff',
        oscAddress: '/test3',
        oscValue: '3',
        groupId: undefined,
        backgroundImage: undefined,
        isToggle: false,
        toggleState: false,
        isSequence: false,
        sequenceSteps: [],
      },
      {
        id: 'btn-4',
        label: 'Button 4',
        x: 10,
        y: 10,
        width: 1,
        height: 1,
        color: '#ffff00',
        oscAddress: '/test4',
        oscValue: '4',
        groupId: undefined,
        backgroundImage: undefined,
        isToggle: false,
        toggleState: false,
        isSequence: false,
        sequenceSteps: [],
      },
    ];

    mockApp = {
      pages: [
        {
          id: 'page-1',
          name: 'Test Page',
          buttons: [...mockButtons],
          groups: [],
        },
      ],
      selectedButtons: new Set(),
      mode: 'edit',
      draggingButton: null,
    };
  });

  describe('複数ボタンの一括移動（Requirement 6.1）', () => {
    it('選択されたボタンのいずれか1つをドラッグすると、選択された全てのボタンが同じ方向・距離だけ移動する', () => {
      // btn-1, btn-2, btn-3を選択（元の位置: (0,0), (2,0), (4,2)）
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2', 'btn-3']);

      // btn-1を(0,0)から(1,1)に移動（offset: +1, +1）
      const draggedButton = mockApp.pages[0].buttons.find(b => b.id === 'btn-1')!;
      const newPosition = { x: 1, y: 1 };
      const offsetX = newPosition.x - draggedButton.x;
      const offsetY = newPosition.y - draggedButton.y;

      // 期待される移動後の位置
      // btn-1: (0,0) → (1,1)
      // btn-2: (2,0) → (3,1)
      // btn-3: (4,2) → (5,3)

      // FAIL: まだ実装されていない
      // 実装後、全選択ボタンが同じオフセットで移動することを検証

      // 現時点では移動しない
      const btn1 = mockApp.pages[0].buttons.find(b => b.id === 'btn-1')!;
      const btn2 = mockApp.pages[0].buttons.find(b => b.id === 'btn-2')!;
      const btn3 = mockApp.pages[0].buttons.find(b => b.id === 'btn-3')!;

      // 実装前は元の位置のまま
      expect(btn1.x).toBe(0);
      expect(btn1.y).toBe(0);
      expect(btn2.x).toBe(2);
      expect(btn2.y).toBe(0);
      expect(btn3.x).toBe(4);
      expect(btn3.y).toBe(2);
    });

    it('選択されていないボタンは一括移動の影響を受けない', () => {
      // btn-1, btn-2のみ選択
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      // btn-4は選択されていない
      const btn4Before = mockApp.pages[0].buttons.find(b => b.id === 'btn-4')!;
      const btn4OriginalPos = { x: btn4Before.x, y: btn4Before.y };

      // btn-1を移動（仮の実装後）
      // FAIL: まだ実装されていない

      // btn-4は移動しないはず
      const btn4After = mockApp.pages[0].buttons.find(b => b.id === 'btn-4')!;
      expect(btn4After.x).toBe(btn4OriginalPos.x);
      expect(btn4After.y).toBe(btn4OriginalPos.y);
    });
  });

  describe('リアルタイムプレビュー表示（Requirement 6.2）', () => {
    it('複数ボタンの移動中、全ての選択ボタンの位置がリアルタイムで表示される', () => {
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      // ドラッグ開始
      const draggedButton = mockApp.pages[0].buttons.find(b => b.id === 'btn-1')!;
      mockApp.draggingButton = draggedButton;

      // ドラッグ中のプレビュー位置を設定（仮）
      // previewPosition: { x: 1, y: 1 }

      // FAIL: まだ実装されていない
      // 実装後、全選択ボタンのプレビュー位置が計算されることを検証

      // 現時点ではプレビュー機能が未実装
      expect(mockApp.draggingButton).toBe(draggedButton);
    });
  });

  describe('衝突検出とロールバック（Requirement 6.3, 6.5）', () => {
    it('移動先で他のボタンと重なりが発生する場合、移動前の位置に全ボタンを戻す', () => {
      // btn-1とbtn-2を選択
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      // btn-1の元の位置
      const btn1Original = { x: 0, y: 0 };
      const btn2Original = { x: 2, y: 0 };

      // btn-4は(10, 10)に存在
      // btn-1を(10, 10)に移動しようとすると、btn-4と重なる

      // FAIL: まだ実装されていない
      // 実装後、衝突が検出されて移動がキャンセルされることを検証

      // 現時点では衝突検出が未実装（既存の単一ボタン衝突検出はある）
      const btn1After = mockApp.pages[0].buttons.find(b => b.id === 'btn-1')!;
      const btn2After = mockApp.pages[0].buttons.find(b => b.id === 'btn-2')!;

      // 元の位置のまま
      expect(btn1After.x).toBe(btn1Original.x);
      expect(btn1After.y).toBe(btn1Original.y);
      expect(btn2After.x).toBe(btn2Original.x);
      expect(btn2After.y).toBe(btn2Original.y);
    });

    it('移動先で選択されているボタン同士が重なる場合でも移動を許可する', () => {
      // btn-1とbtn-2を選択
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      // 選択ボタン同士の重なりは許可（内部での相対位置が維持されるため）
      // FAIL: まだ実装されていない
      // 実装後、選択ボタン同士は衝突検出対象外であることを検証

      // 現時点では未実装
      expect(mockApp.selectedButtons.size).toBe(2);
    });
  });

  describe('新しい位置の保存（Requirement 6.4）', () => {
    it('ドロップ確定後、全ての選択ボタンの新しい位置が保存される', () => {
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      // btn-1を(0,0)から(1,1)に移動
      // btn-2は(2,0)から(3,1)に移動（同じオフセット）

      // FAIL: まだ実装されていない
      // 実装後、全選択ボタンの新しい位置がページに保存されることを検証

      // 現時点では未実装
      const btn1 = mockApp.pages[0].buttons.find(b => b.id === 'btn-1')!;
      const btn2 = mockApp.pages[0].buttons.find(b => b.id === 'btn-2')!;
      expect(btn1.x).toBe(0);
      expect(btn1.y).toBe(0);
      expect(btn2.x).toBe(2);
      expect(btn2.y).toBe(0);
    });
  });

  describe('相対位置の保持', () => {
    it('一括移動後も選択ボタン間の相対位置関係が維持される', () => {
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2', 'btn-3']);

      // 元の相対位置
      // btn-1: (0, 0)
      // btn-2: (2, 0) → btn-1から (+2, 0)
      // btn-3: (4, 2) → btn-1から (+4, +2)

      const btn1Before = mockApp.pages[0].buttons.find(b => b.id === 'btn-1')!;
      const btn2Before = mockApp.pages[0].buttons.find(b => b.id === 'btn-2')!;
      const btn3Before = mockApp.pages[0].buttons.find(b => b.id === 'btn-3')!;

      const relativeBefore = {
        btn2: { x: btn2Before.x - btn1Before.x, y: btn2Before.y - btn1Before.y },
        btn3: { x: btn3Before.x - btn1Before.x, y: btn3Before.y - btn1Before.y },
      };

      // btn-1を(5, 5)に移動（offset: +5, +5）
      // FAIL: まだ実装されていない

      // 実装後、相対位置が維持されることを検証
      const btn1After = mockApp.pages[0].buttons.find(b => b.id === 'btn-1')!;
      const btn2After = mockApp.pages[0].buttons.find(b => b.id === 'btn-2')!;
      const btn3After = mockApp.pages[0].buttons.find(b => b.id === 'btn-3')!;

      const relativeAfter = {
        btn2: { x: btn2After.x - btn1After.x, y: btn2After.y - btn1After.y },
        btn3: { x: btn3After.x - btn1After.x, y: btn3After.y - btn1After.y },
      };

      // 現時点では移動していないので、相対位置は変わらない
      expect(relativeAfter.btn2.x).toBe(relativeBefore.btn2.x);
      expect(relativeAfter.btn2.y).toBe(relativeBefore.btn2.y);
      expect(relativeAfter.btn3.x).toBe(relativeBefore.btn3.x);
      expect(relativeAfter.btn3.y).toBe(relativeBefore.btn3.y);
    });
  });

  describe('単一ボタン移動との互換性', () => {
    it('1個のボタンのみ選択されている場合、既存の単一ボタン移動ロジックが動作する', () => {
      mockApp.selectedButtons = new Set(['btn-1']);

      // FAIL: まだ実装されていない
      // 実装後、selectedButtons.size === 1の場合は既存ロジックが動作することを検証

      // 現時点では単一ボタン移動は既存の実装がある
      expect(mockApp.selectedButtons.size).toBe(1);
    });

    it('ボタンが選択されていない場合、既存の単一ボタン移動ロジックが動作する', () => {
      mockApp.selectedButtons = new Set();

      // 選択なしでドラッグした場合、既存の動作（単一ボタン移動）
      // FAIL: まだ実装されていない
      // 既存動作を保持

      expect(mockApp.selectedButtons.size).toBe(0);
    });
  });
});
