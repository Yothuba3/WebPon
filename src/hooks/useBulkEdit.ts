/**
 * useBulkEdit - 一括編集ロジックのカスタムフック
 * Phase 2: タスク8.2
 *
 * 複数ボタンの一括編集に関するロジックを提供します:
 * - 混在値検出（detectMixedValues）
 * - 一括更新適用（applyBulkUpdate）
 *
 * Requirements: 3.4, 4.2, 4.3
 */
import { useCallback } from 'react';
import { PonButton } from '../types';

/**
 * useBulkEditの戻り値の型定義
 */
export interface UseBulkEditResult {
  /** 選択されたボタン間でプロパティ値が混在しているか検出 */
  detectMixedValues: <K extends keyof PonButton>(buttons: PonButton[], key: K) => boolean;

  /** 複数ボタンに一括更新を適用 */
  applyBulkUpdate: (buttons: PonButton[], updates: Partial<PonButton>) => PonButton[];
}

/**
 * 一括編集ロジックのカスタムフック
 *
 * @returns 混在値検出と一括更新の関数
 */
export function useBulkEdit(): UseBulkEditResult {
  /**
   * 選択されたボタン間でプロパティ値が混在しているか検出
   *
   * Requirement 3.4: 混在値の検出と「混在」プレースホルダー表示
   *
   * @param buttons - 選択されたボタン配列
   * @param key - 検出対象のプロパティキー
   * @returns 混在している場合true、全て同じ値の場合false
   *
   * @example
   * const buttons = [
   *   { id: '1', color: '#ff0000', ... },
   *   { id: '2', color: '#00ff00', ... }
   * ];
   * detectMixedValues(buttons, 'color'); // true (混在)
   *
   * @example
   * const buttons = [
   *   { id: '1', color: '#ff0000', ... },
   *   { id: '2', color: '#ff0000', ... }
   * ];
   * detectMixedValues(buttons, 'color'); // false (全て同じ)
   */
  const detectMixedValues = useCallback(<K extends keyof PonButton>(
    buttons: PonButton[],
    key: K
  ): boolean => {
    // ボタンが0個または1個の場合、混在は発生しない
    if (buttons.length < 2) {
      return false;
    }

    // 最初のボタンの値を基準とする
    const firstValue = buttons[0][key];

    // 2番目以降のボタンで、最初のボタンと異なる値があるか確認
    return buttons.some((btn) => btn[key] !== firstValue);
  }, []);

  /**
   * 複数ボタンに一括更新を適用
   *
   * Requirement 4.2, 4.3: 選択的プロパティ変更、一括更新
   *
   * @param buttons - 更新対象のボタン配列
   * @param updates - 適用するプロパティ更新（Partial<PonButton>）
   * @returns 更新後のボタン配列
   *
   * @example
   * const buttons = [
   *   { id: '1', color: '#ff0000', width: 1, ... },
   *   { id: '2', color: '#00ff00', width: 2, ... }
   * ];
   * const updates = { color: '#ffffff', width: 3 };
   * applyBulkUpdate(buttons, updates);
   * // => [
   * //   { id: '1', color: '#ffffff', width: 3, ... },
   * //   { id: '2', color: '#ffffff', width: 3, ... }
   * // ]
   */
  const applyBulkUpdate = useCallback((
    buttons: PonButton[],
    updates: Partial<PonButton>
  ): PonButton[] => {
    return buttons.map((btn) => ({
      ...btn,
      ...updates,
    }));
  }, []);

  return {
    detectMixedValues,
    applyBulkUpdate,
  };
}
