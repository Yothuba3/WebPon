/**
 * useBulkEdit カスタムフックのテスト
 * Phase 2: タスク8.2
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useBulkEdit } from '../hooks/useBulkEdit';
import { PonButton } from '../types';

describe('useBulkEdit', () => {
  let testButtons: PonButton[];

  beforeEach(() => {
    // テスト用のボタンデータを作成
    testButtons = [
      {
        id: 'btn-1',
        label: 'Button 1',
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        color: '#ff0000',
        oscAddress: '/test/1',
        oscValue: '1',
      },
      {
        id: 'btn-2',
        label: 'Button 2',
        x: 1,
        y: 0,
        width: 2,
        height: 2,
        color: '#00ff00',
        oscAddress: '/test/2',
        oscValue: '2',
      },
      {
        id: 'btn-3',
        label: 'Button 3',
        x: 2,
        y: 0,
        width: 1,
        height: 1,
        color: '#0000ff',
        oscAddress: '/test/3',
        oscValue: '3',
      },
    ];
  });

  describe('detectMixedValues', () => {
    it('全てのボタンで同じプロパティ値の場合、falseを返す', () => {
      const sameWidthButtons: PonButton[] = testButtons.map((btn) => ({
        ...btn,
        width: 1,
      }));

      const { result } = renderHook(() => useBulkEdit());

      expect(result.current.detectMixedValues(sameWidthButtons, 'width')).toBe(false);
    });

    it('ボタン間でプロパティ値が異なる場合、trueを返す', () => {
      const { result } = renderHook(() => useBulkEdit());

      // widthが1と2で混在
      expect(result.current.detectMixedValues(testButtons, 'width')).toBe(true);
    });

    it('文字列プロパティの混在も検出できる', () => {
      const { result } = renderHook(() => useBulkEdit());

      // colorがそれぞれ異なる
      expect(result.current.detectMixedValues(testButtons, 'color')).toBe(true);
    });

    it('全てのボタンで同じ文字列プロパティの場合、falseを返す', () => {
      const sameColorButtons: PonButton[] = testButtons.map((btn) => ({
        ...btn,
        color: '#ff0000',
      }));

      const { result } = renderHook(() => useBulkEdit());

      expect(result.current.detectMixedValues(sameColorButtons, 'color')).toBe(false);
    });

    it('ボタンが1個の場合、常にfalseを返す', () => {
      const { result } = renderHook(() => useBulkEdit());

      expect(result.current.detectMixedValues([testButtons[0]], 'width')).toBe(false);
    });

    it('ボタンが0個の場合、常にfalseを返す', () => {
      const { result } = renderHook(() => useBulkEdit());

      expect(result.current.detectMixedValues([], 'width')).toBe(false);
    });

    it('undefinedプロパティの混在も検出できる', () => {
      const buttonsWithOptional: PonButton[] = [
        { ...testButtons[0], isToggle: true },
        { ...testButtons[1] }, // isToggle未定義
      ];

      const { result } = renderHook(() => useBulkEdit());

      expect(result.current.detectMixedValues(buttonsWithOptional, 'isToggle')).toBe(true);
    });
  });

  describe('applyBulkUpdate', () => {
    it('全てのボタンに指定されたプロパティ更新を適用できる', () => {
      const { result } = renderHook(() => useBulkEdit());

      const updates = { color: '#ffffff', width: 3 };
      const updatedButtons = result.current.applyBulkUpdate(testButtons, updates);

      expect(updatedButtons).toHaveLength(3);
      updatedButtons.forEach((btn) => {
        expect(btn.color).toBe('#ffffff');
        expect(btn.width).toBe(3);
      });
    });

    it('更新されていないプロパティは既存値を保持する', () => {
      const { result } = renderHook(() => useBulkEdit());

      const updates = { color: '#ffffff' };
      const updatedButtons = result.current.applyBulkUpdate(testButtons, updates);

      expect(updatedButtons[0].color).toBe('#ffffff');
      expect(updatedButtons[0].label).toBe('Button 1'); // 保持
      expect(updatedButtons[0].x).toBe(0); // 保持
      expect(updatedButtons[0].y).toBe(0); // 保持
    });

    it('空の更新オブジェクトでも既存値を保持する', () => {
      const { result } = renderHook(() => useBulkEdit());

      const updates = {};
      const updatedButtons = result.current.applyBulkUpdate(testButtons, updates);

      expect(updatedButtons).toHaveLength(3);
      expect(updatedButtons[0]).toEqual(testButtons[0]);
      expect(updatedButtons[1]).toEqual(testButtons[1]);
      expect(updatedButtons[2]).toEqual(testButtons[2]);
    });

    it('ボタンIDは変更されない', () => {
      const { result } = renderHook(() => useBulkEdit());

      const updates = { color: '#000000' };
      const updatedButtons = result.current.applyBulkUpdate(testButtons, updates);

      expect(updatedButtons[0].id).toBe('btn-1');
      expect(updatedButtons[1].id).toBe('btn-2');
      expect(updatedButtons[2].id).toBe('btn-3');
    });

    it('トグルボタン機能を一括で有効化できる', () => {
      const { result } = renderHook(() => useBulkEdit());

      const updates = { isToggle: true, toggleState: false };
      const updatedButtons = result.current.applyBulkUpdate(testButtons, updates);

      updatedButtons.forEach((btn) => {
        expect(btn.isToggle).toBe(true);
        expect(btn.toggleState).toBe(false);
      });
    });

    it('シーケンス機能を一括で有効化できる', () => {
      const { result } = renderHook(() => useBulkEdit());

      const updates = {
        isSequence: true,
        sequenceSteps: [
          { oscAddress: '/seq/1', oscValue: '1', delay: 0 },
          { oscAddress: '/seq/2', oscValue: '2', delay: 100 },
        ],
      };
      const updatedButtons = result.current.applyBulkUpdate(testButtons, updates);

      updatedButtons.forEach((btn) => {
        expect(btn.isSequence).toBe(true);
        expect(btn.sequenceSteps).toHaveLength(2);
      });
    });

    it('背景画像を一括で設定できる', () => {
      const { result } = renderHook(() => useBulkEdit());

      const updates = { backgroundImage: 'data:image/png;base64,test' };
      const updatedButtons = result.current.applyBulkUpdate(testButtons, updates);

      updatedButtons.forEach((btn) => {
        expect(btn.backgroundImage).toBe('data:image/png;base64,test');
      });
    });

    it('グループIDを一括で設定できる', () => {
      const { result } = renderHook(() => useBulkEdit());

      const updates = { groupId: 'group-1' };
      const updatedButtons = result.current.applyBulkUpdate(testButtons, updates);

      updatedButtons.forEach((btn) => {
        expect(btn.groupId).toBe('group-1');
      });
    });

    it('Partial<PonButton>型の型安全性を保証する', () => {
      const { result } = renderHook(() => useBulkEdit());

      // TypeScriptの型チェックが通ることを確認
      const validUpdates: Partial<PonButton> = {
        color: '#ffffff',
        width: 3,
        height: 3,
      };

      const updatedButtons = result.current.applyBulkUpdate(testButtons, validUpdates);
      expect(updatedButtons).toHaveLength(3);
    });
  });
});
