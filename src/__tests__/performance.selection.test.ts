/**
 * パフォーマンステスト: 複数ボタン選択操作とレンダリング
 * Phase 2: タスク11.1
 *
 * 要件:
 * - 50個選択時の応答時間: 500ms以内
 * - 100個選択時の応答時間: 500ms以内
 * - 50個一括編集時のUI更新時間: 1秒以内
 * - 100個一括編集時のUI更新時間: 1秒以内
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMultiSelection } from '../hooks/useMultiSelection';
import { useBulkEdit } from '../hooks/useBulkEdit';
import { PonButton } from '../types';

describe('パフォーマンステスト: 複数ボタン選択', () => {
  let buttons50: PonButton[];
  let buttons100: PonButton[];

  beforeEach(() => {
    // 50個のボタンデータを生成
    buttons50 = Array.from({ length: 50 }, (_, i) => ({
      id: `btn-${i}`,
      label: `Button ${i}`,
      x: (i % 10) * 100,
      y: Math.floor(i / 10) * 100,
      width: 80,
      height: 80,
      color: '#ff0000',
      oscAddress: `/test/${i}`,
      oscValue: String(i),
    }));

    // 100個のボタンデータを生成
    buttons100 = Array.from({ length: 100 }, (_, i) => ({
      id: `btn-${i}`,
      label: `Button ${i}`,
      x: (i % 10) * 100,
      y: Math.floor(i / 10) * 100,
      width: 80,
      height: 80,
      color: '#00ff00',
      oscAddress: `/test/${i}`,
      oscValue: String(i),
    }));
  });

  describe('選択操作のパフォーマンス', () => {
    it('50個のボタンを一度に選択する処理が500ms以内に完了する', () => {
      const { result } = renderHook(() => useMultiSelection(buttons50));

      const startTime = performance.now();

      act(() => {
        result.current.selectAll();
      });

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 50個選択: ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(500);
      expect(result.current.selectedButtons.size).toBe(50);
    });

    it('100個のボタンを一度に選択する処理が500ms以内に完了する', () => {
      const { result } = renderHook(() => useMultiSelection(buttons100));

      const startTime = performance.now();

      act(() => {
        result.current.selectAll();
      });

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 100個選択: ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(500);
      expect(result.current.selectedButtons.size).toBe(100);
    });

    it('50個のボタンを個別にトグル選択する処理が500ms以内に完了する', () => {
      const { result } = renderHook(() => useMultiSelection(buttons50));

      const startTime = performance.now();

      act(() => {
        for (let i = 0; i < 50; i++) {
          result.current.toggleSelection(`btn-${i}`);
        }
      });

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 50個個別トグル選択: ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(500);
      expect(result.current.selectedButtons.size).toBe(50);
    });

    it('100個のボタンを個別にトグル選択する処理が500ms以内に完了する', () => {
      const { result } = renderHook(() => useMultiSelection(buttons100));

      const startTime = performance.now();

      act(() => {
        for (let i = 0; i < 100; i++) {
          result.current.toggleSelection(`btn-${i}`);
        }
      });

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 100個個別トグル選択: ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(500);
      expect(result.current.selectedButtons.size).toBe(100);
    });

    it('選択状態の確認（isSelected）が高速に動作する（Set.has O(1)）', () => {
      const { result } = renderHook(() => useMultiSelection(buttons100));

      act(() => {
        result.current.selectAll();
      });

      // 100回のisSelected呼び出しを測定
      const startTime = performance.now();

      for (let i = 0; i < 100; i++) {
        result.current.isSelected(`btn-${i}`);
      }

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 100回のisSelected呼び出し: ${duration.toFixed(2)}ms`);
      // 100回の確認が10ms以内（平均0.1ms/回）
      expect(duration).toBeLessThan(10);
    });

    it('選択クリアが高速に動作する', () => {
      const { result } = renderHook(() => useMultiSelection(buttons100));

      act(() => {
        result.current.selectAll();
      });

      const startTime = performance.now();

      act(() => {
        result.current.clearSelection();
      });

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 100個の選択クリア: ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(10);
      expect(result.current.selectedButtons.size).toBe(0);
    });
  });

  describe('一括編集のパフォーマンス', () => {
    it('50個のボタンへの一括更新適用が1秒以内に完了する', () => {
      const { result: bulkEditResult } = renderHook(() => useBulkEdit());

      // 50個全て選択
      const selectedButtons = buttons50;

      const updates = {
        color: '#0000ff',
        width: 100,
        height: 100,
        oscAddress: '/updated/address',
        oscValue: '999',
      };

      const startTime = performance.now();

      const updatedButtons = bulkEditResult.current.applyBulkUpdate(selectedButtons, updates);

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 50個一括更新: ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(1000);
      expect(updatedButtons).toHaveLength(50);
      expect(updatedButtons[0].color).toBe('#0000ff');
      expect(updatedButtons[49].color).toBe('#0000ff');
    });

    it('100個のボタンへの一括更新適用が1秒以内に完了する', () => {
      const { result: bulkEditResult } = renderHook(() => useBulkEdit());

      // 100個全て選択
      const selectedButtons = buttons100;

      const updates = {
        color: '#ff00ff',
        width: 120,
        height: 120,
      };

      const startTime = performance.now();

      const updatedButtons = bulkEditResult.current.applyBulkUpdate(selectedButtons, updates);

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 100個一括更新: ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(1000);
      expect(updatedButtons).toHaveLength(100);
      expect(updatedButtons[0].color).toBe('#ff00ff');
      expect(updatedButtons[99].color).toBe('#ff00ff');
    });

    it('混在値検出が高速に動作する（50個）', () => {
      const { result: bulkEditResult } = renderHook(() => useBulkEdit());

      // 異なる色を持つボタン群
      const mixedButtons = buttons50.map((btn, i) => ({
        ...btn,
        color: i % 2 === 0 ? '#ff0000' : '#00ff00',
      }));

      const startTime = performance.now();

      const hasMixedColors = bulkEditResult.current.detectMixedValues(mixedButtons, 'color');

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 50個の混在値検出: ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(10);
      expect(hasMixedColors).toBe(true);
    });

    it('混在値検出が高速に動作する（100個）', () => {
      const { result: bulkEditResult } = renderHook(() => useBulkEdit());

      // 異なる幅を持つボタン群
      const mixedButtons = buttons100.map((btn, i) => ({
        ...btn,
        width: 80 + (i % 5) * 10,
      }));

      const startTime = performance.now();

      const hasMixedWidths = bulkEditResult.current.detectMixedValues(mixedButtons, 'width');

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 100個の混在値検出: ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(10);
      expect(hasMixedWidths).toBe(true);
    });

    it('同一値の検出が高速に動作する（早期終了なし）', () => {
      const { result: bulkEditResult } = renderHook(() => useBulkEdit());

      // 全て同じ色を持つボタン群
      const uniformButtons = buttons100.map((btn) => ({
        ...btn,
        color: '#ff0000',
      }));

      const startTime = performance.now();

      const hasMixedColors = bulkEditResult.current.detectMixedValues(uniformButtons, 'color');

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 100個の同一値検出: ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(10);
      expect(hasMixedColors).toBe(false);
    });
  });

  describe('メモリ効率性', () => {
    it('Set<string>は100個のIDを効率的に保持する', () => {
      const { result } = renderHook(() => useMultiSelection(buttons100));

      act(() => {
        result.current.selectAll();
      });

      // Set<string>のメモリ使用量を概算
      // 各ID（'btn-0'〜'btn-99'）は約5-6 bytes
      // 100個で約500-600 bytes
      const selectedIds = Array.from(result.current.selectedButtons);
      const estimatedMemory = selectedIds.reduce((sum, id) => sum + id.length * 2, 0); // UTF-16なので2倍

      console.log(`[Performance] 100個のID保持の推定メモリ使用量: ${estimatedMemory} bytes`);

      // 10KB以下であることを確認（十分に軽量）
      expect(estimatedMemory).toBeLessThan(10000);
    });

    it('一括更新はイミュータブルに新しい配列を返す', () => {
      const { result: bulkEditResult } = renderHook(() => useBulkEdit());

      const originalButtons = buttons50;
      const updates = { color: '#0000ff' };

      const updatedButtons = bulkEditResult.current.applyBulkUpdate(originalButtons, updates);

      // 元の配列は変更されていない
      expect(originalButtons[0].color).toBe('#ff0000');
      // 新しい配列は更新されている
      expect(updatedButtons[0].color).toBe('#0000ff');
      // 参照が異なる
      expect(updatedButtons).not.toBe(originalButtons);
      expect(updatedButtons[0]).not.toBe(originalButtons[0]);
    });
  });

  describe('スケーラビリティ（上限100個の検証）', () => {
    it('100個ちょうどの選択は正常に動作する', () => {
      const { result } = renderHook(() => useMultiSelection(buttons100));

      const startTime = performance.now();

      act(() => {
        result.current.selectAll();
      });

      const endTime = performance.now();
      const duration = endTime - startTime;

      console.log(`[Performance] 上限100個の選択: ${duration.toFixed(2)}ms`);
      expect(duration).toBeLessThan(500);
      expect(result.current.selectedButtons.size).toBe(100);
    });

    it('100個を超える選択は100個に制限される', () => {
      const buttons150 = Array.from({ length: 150 }, (_, i) => ({
        id: `btn-${i}`,
        label: `Button ${i}`,
        x: (i % 10) * 100,
        y: Math.floor(i / 10) * 100,
        width: 80,
        height: 80,
        color: '#ff0000',
        oscAddress: `/test/${i}`,
        oscValue: String(i),
      }));

      const { result } = renderHook(() => useMultiSelection(buttons150));

      act(() => {
        result.current.selectAll();
      });

      // 最大100個まで
      expect(result.current.selectedButtons.size).toBe(100);
    });
  });
});
