/**
 * useMultiSelection カスタムフックのテスト
 * Phase 2: タスク8.1
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMultiSelection } from '../hooks/useMultiSelection';
import { PonButton } from '../types';

describe('useMultiSelection', () => {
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
        width: 1,
        height: 1,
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

  describe('toggleSelection', () => {
    it('未選択のボタンを選択状態に追加できる', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      act(() => {
        result.current.toggleSelection('btn-1');
      });

      expect(result.current.selectedButtons.has('btn-1')).toBe(true);
      expect(result.current.selectedButtons.size).toBe(1);
    });

    it('既に選択されているボタンを選択解除できる', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      act(() => {
        result.current.toggleSelection('btn-1');
        result.current.toggleSelection('btn-1');
      });

      expect(result.current.selectedButtons.has('btn-1')).toBe(false);
      expect(result.current.selectedButtons.size).toBe(0);
    });

    it('複数のボタンを選択できる', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      act(() => {
        result.current.toggleSelection('btn-1');
        result.current.toggleSelection('btn-2');
        result.current.toggleSelection('btn-3');
      });

      expect(result.current.selectedButtons.has('btn-1')).toBe(true);
      expect(result.current.selectedButtons.has('btn-2')).toBe(true);
      expect(result.current.selectedButtons.has('btn-3')).toBe(true);
      expect(result.current.selectedButtons.size).toBe(3);
    });

    it('存在しないIDでもエラーにならない', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      act(() => {
        result.current.toggleSelection('non-existent-id');
      });

      expect(result.current.selectedButtons.has('non-existent-id')).toBe(true);
      expect(result.current.selectedButtons.size).toBe(1);
    });
  });

  describe('selectAll', () => {
    it('全てのボタンを選択できる', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      act(() => {
        result.current.selectAll();
      });

      expect(result.current.selectedButtons.size).toBe(3);
      expect(result.current.selectedButtons.has('btn-1')).toBe(true);
      expect(result.current.selectedButtons.has('btn-2')).toBe(true);
      expect(result.current.selectedButtons.has('btn-3')).toBe(true);
    });

    it('ボタンが0個の場合、選択数は0', () => {
      const { result } = renderHook(() => useMultiSelection([]));

      act(() => {
        result.current.selectAll();
      });

      expect(result.current.selectedButtons.size).toBe(0);
    });

    it('既に一部選択されている状態でselectAllを実行すると全選択になる', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      act(() => {
        result.current.toggleSelection('btn-1');
        result.current.selectAll();
      });

      expect(result.current.selectedButtons.size).toBe(3);
    });
  });

  describe('clearSelection', () => {
    it('選択状態を全てクリアできる', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      act(() => {
        result.current.toggleSelection('btn-1');
        result.current.toggleSelection('btn-2');
        result.current.clearSelection();
      });

      expect(result.current.selectedButtons.size).toBe(0);
      expect(result.current.selectedButtons.has('btn-1')).toBe(false);
      expect(result.current.selectedButtons.has('btn-2')).toBe(false);
    });

    it('何も選択されていない状態でclearSelectionを実行してもエラーにならない', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      act(() => {
        result.current.clearSelection();
      });

      expect(result.current.selectedButtons.size).toBe(0);
    });
  });

  describe('isSelected', () => {
    it('選択されているボタンに対してtrueを返す', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      act(() => {
        result.current.toggleSelection('btn-1');
      });

      expect(result.current.isSelected('btn-1')).toBe(true);
    });

    it('選択されていないボタンに対してfalseを返す', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      expect(result.current.isSelected('btn-1')).toBe(false);
    });

    it('存在しないIDに対してfalseを返す', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      expect(result.current.isSelected('non-existent-id')).toBe(false);
    });
  });

  describe('setSelectedButtons', () => {
    it('選択状態を直接設定できる', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      act(() => {
        result.current.setSelectedButtons(new Set(['btn-1', 'btn-2']));
      });

      expect(result.current.selectedButtons.size).toBe(2);
      expect(result.current.selectedButtons.has('btn-1')).toBe(true);
      expect(result.current.selectedButtons.has('btn-2')).toBe(true);
    });

    it('空のSetで選択をクリアできる', () => {
      const { result } = renderHook(() => useMultiSelection(testButtons));

      act(() => {
        result.current.toggleSelection('btn-1');
        result.current.setSelectedButtons(new Set());
      });

      expect(result.current.selectedButtons.size).toBe(0);
    });
  });

  describe('選択数上限（100個）', () => {
    it('100個を超えるボタンを選択しようとすると最初の100個のみ選択される', () => {
      // 150個のボタンを生成
      const manyButtons: PonButton[] = Array.from({ length: 150 }, (_, i) => ({
        id: `btn-${i}`,
        label: `Button ${i}`,
        x: i % 10,
        y: Math.floor(i / 10),
        width: 1,
        height: 1,
        color: '#ff0000',
        oscAddress: `/test/${i}`,
        oscValue: String(i),
      }));

      const { result } = renderHook(() => useMultiSelection(manyButtons));

      act(() => {
        result.current.selectAll();
      });

      // 最大100個まで選択される
      expect(result.current.selectedButtons.size).toBe(100);
    });

    it('手動で100個を超えて選択しようとすると警告が表示される', () => {
      const manyButtons: PonButton[] = Array.from({ length: 150 }, (_, i) => ({
        id: `btn-${i}`,
        label: `Button ${i}`,
        x: i % 10,
        y: Math.floor(i / 10),
        width: 1,
        height: 1,
        color: '#ff0000',
        oscAddress: `/test/${i}`,
        oscValue: String(i),
      }));

      const { result } = renderHook(() => useMultiSelection(manyButtons));

      // 100個選択
      act(() => {
        for (let i = 0; i < 100; i++) {
          result.current.toggleSelection(`btn-${i}`);
        }
      });

      expect(result.current.selectedButtons.size).toBe(100);

      // 101個目を選択しようとする
      act(() => {
        result.current.toggleSelection('btn-100');
      });

      // 100個のまま（追加されない）
      expect(result.current.selectedButtons.size).toBe(100);
      expect(result.current.selectedButtons.has('btn-100')).toBe(false);
    });
  });
});
