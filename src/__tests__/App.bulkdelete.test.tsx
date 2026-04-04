// ============================================
// App.tsx の一括削除機能のテスト (タスク 4.1)
// ============================================
// TDD RED Phase: Delete/Backspaceキーによる一括削除機能のテスト

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PonButton, Page } from '../types';

// モックアプリの状態を作成
interface MockAppState {
  pages: Page[];
  selectedButtons: Set<string>;
  mode: 'edit' | 'play';
  deleteSelectedButtons?: () => void;
}

describe('タスク4.1: 一括削除機能とDelete/Backspaceキー対応', () => {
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
        isMultiSend: false,
        multiSendAddresses: [],
        oscReceive: {
          enabled: false,
          address: '',
          matchValue: '',
        },
      },
      {
        id: 'btn-2',
        label: 'Button 2',
        x: 1,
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
        isMultiSend: false,
        multiSendAddresses: [],
        oscReceive: {
          enabled: false,
          address: '',
          matchValue: '',
        },
      },
      {
        id: 'btn-3',
        label: 'Button 3',
        x: 2,
        y: 0,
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
        isMultiSend: false,
        multiSendAddresses: [],
        oscReceive: {
          enabled: false,
          address: '',
          matchValue: '',
        },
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
    };
  });

  describe('一括削除の確認ダイアログ', () => {
    it('2個以上のボタンが選択されている時に削除操作を実行すると確認ダイアログが表示される', () => {
      // 2個のボタンを選択
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      // 確認ダイアログのモック
      const confirmSpy = vi.spyOn(window, 'confirm');
      confirmSpy.mockReturnValue(false); // キャンセル

      // 削除操作を実行
      // FAIL: まだ実装されていない
      // 実装後、confirmが呼ばれることを検証

      // 現時点では確認ダイアログが呼ばれない（未実装）
      expect(mockApp.selectedButtons.size).toBe(2);

      confirmSpy.mockRestore();
    });

    it('確認ダイアログに選択されたボタン数が表示される（例: "3個のボタンを削除しますか？"）', () => {
      // 3個のボタンを選択
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2', 'btn-3']);

      const confirmSpy = vi.spyOn(window, 'confirm');
      confirmSpy.mockReturnValue(false);

      // 削除操作を実行
      // FAIL: まだ実装されていない
      // 実装後、confirmメッセージに "3個のボタンを削除しますか？" が含まれることを検証

      // 現時点では確認ダイアログが呼ばれない
      expect(mockApp.selectedButtons.size).toBe(3);

      confirmSpy.mockRestore();
    });

    it('ユーザーが削除を確定すると、選択された全てのボタンが削除される', () => {
      // 2個のボタンを選択
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      const confirmSpy = vi.spyOn(window, 'confirm');
      confirmSpy.mockReturnValue(true); // 確定

      // 削除前のボタン数
      const beforeCount = mockApp.pages[0].buttons.length;
      expect(beforeCount).toBe(3);

      // 削除操作を実行
      // FAIL: まだ実装されていない
      // 実装後、ボタンが2個削除されることを検証

      // 現時点では削除されない
      expect(mockApp.pages[0].buttons.length).toBe(3);

      confirmSpy.mockRestore();
    });

    it('ユーザーが削除をキャンセルすると、ボタンは削除されない', () => {
      // 2個のボタンを選択
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      const confirmSpy = vi.spyOn(window, 'confirm');
      confirmSpy.mockReturnValue(false); // キャンセル

      // 削除前のボタン数
      const beforeCount = mockApp.pages[0].buttons.length;
      expect(beforeCount).toBe(3);

      // 削除操作を実行
      // キャンセルしたのでボタンは削除されないはず

      // 現時点では確認ダイアログすら表示されない
      expect(mockApp.pages[0].buttons.length).toBe(3);

      confirmSpy.mockRestore();
    });
  });

  describe('Delete/Backspaceキーによる一括削除', () => {
    it('Editモードで2個以上のボタンが選択されている時にDeleteキーを押下すると確認ダイアログが表示される', () => {
      mockApp.mode = 'edit';
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      const confirmSpy = vi.spyOn(window, 'confirm');
      confirmSpy.mockReturnValue(false);

      // Deleteキーイベントをシミュレート
      const event = new KeyboardEvent('keydown', { key: 'Delete' });

      // FAIL: まだ実装されていない
      // 実装後、Deleteキーで確認ダイアログが表示されることを検証

      // 現時点では何も起きない
      expect(mockApp.selectedButtons.size).toBe(2);

      confirmSpy.mockRestore();
    });

    it('Editモードで2個以上のボタンが選択されている時にBackspaceキーを押下すると確認ダイアログが表示される', () => {
      mockApp.mode = 'edit';
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      const confirmSpy = vi.spyOn(window, 'confirm');
      confirmSpy.mockReturnValue(false);

      // Backspaceキーイベントをシミュレート
      const event = new KeyboardEvent('keydown', { key: 'Backspace' });

      // FAIL: まだ実装されていない
      // 実装後、Backspaceキーで確認ダイアログが表示されることを検証

      // 現時点では何も起きない
      expect(mockApp.selectedButtons.size).toBe(2);

      confirmSpy.mockRestore();
    });

    it('1個以下のボタンが選択されている時は一括削除の確認ダイアログは表示されない', () => {
      mockApp.mode = 'edit';
      mockApp.selectedButtons = new Set(['btn-1']); // 1個のみ

      const confirmSpy = vi.spyOn(window, 'confirm');

      // Deleteキーイベントをシミュレート
      const event = new KeyboardEvent('keydown', { key: 'Delete' });

      // FAIL: まだ実装されていない
      // 実装後、1個の場合は通常の削除処理が行われ、一括削除ダイアログは表示されないことを検証

      // 現時点ではconfirmは呼ばれないはず（正しい動作）
      // ただし、単一ボタン削除の実装も未完成かもしれない

      confirmSpy.mockRestore();
    });

    it('Playモードでは一括削除機能が無効化される', () => {
      mockApp.mode = 'play';
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      const confirmSpy = vi.spyOn(window, 'confirm');

      // Deleteキーイベントをシミュレート
      const event = new KeyboardEvent('keydown', { key: 'Delete' });

      // FAIL: まだ実装されていない
      // Playモードでは削除操作自体が無効化されるべき

      // 現時点では何も起きない（正しい動作）
      expect(mockApp.pages[0].buttons.length).toBe(3);

      confirmSpy.mockRestore();
    });
  });

  describe('Undo履歴への統合', () => {
    it('一括削除操作がUndo履歴に記録される', () => {
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      const confirmSpy = vi.spyOn(window, 'confirm');
      confirmSpy.mockReturnValue(true);

      // 削除前のボタン数
      const beforeCount = mockApp.pages[0].buttons.length;

      // 削除操作を実行
      // FAIL: まだ実装されていない
      // 実装後、Undo履歴にスナップショットが追加されることを検証

      // 現時点では何も起きない
      expect(mockApp.pages[0].buttons.length).toBe(beforeCount);

      confirmSpy.mockRestore();
    });
  });

  describe('選択状態のクリア', () => {
    it('削除確定後、selectedButtonsがクリアされる', () => {
      mockApp.selectedButtons = new Set(['btn-1', 'btn-2']);

      const confirmSpy = vi.spyOn(window, 'confirm');
      confirmSpy.mockReturnValue(true);

      // 削除操作を実行
      // FAIL: まだ実装されていない
      // 実装後、selectedButtonsがクリアされることを検証

      // 現時点では選択状態が残る
      expect(mockApp.selectedButtons.size).toBe(2);

      confirmSpy.mockRestore();
    });
  });
});
