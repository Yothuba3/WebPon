/**
 * useMultiSelection - 複数選択状態管理カスタムフック
 * Phase 2: タスク8.1
 *
 * 複数ボタンの選択状態（Set<string>）を管理し、
 * toggleSelection, selectAll, clearSelection等の操作を提供します。
 *
 * Requirements: 1.1, 1.2, 1.5, 1.7, 1.8, 10.1, 10.4
 */
import { useState, useCallback } from 'react';
import { PonButton } from '../types';

/**
 * useMultiSelectionの戻り値の型定義
 */
export interface UseMultiSelectionResult {
  /** 選択されているボタンIDのSet */
  selectedButtons: Set<string>;

  /** ボタンの選択状態をトグル（追加/削除） */
  toggleSelection: (id: string) => void;

  /** 全てのボタンを選択（最大100個まで） */
  selectAll: () => void;

  /** 全ての選択状態をクリア */
  clearSelection: () => void;

  /** 指定されたIDのボタンが選択されているか確認 */
  isSelected: (id: string) => boolean;

  /** 選択状態を直接設定（App.tsx側での柔軟な操作用） */
  setSelectedButtons: (buttons: Set<string>) => void;
}

/**
 * 複数選択状態管理カスタムフック
 *
 * @param buttons - 現在のページのボタン配列
 * @returns 選択状態と操作関数
 */
export function useMultiSelection(buttons: PonButton[]): UseMultiSelectionResult {
  const [selectedButtons, setSelectedButtons] = useState<Set<string>>(new Set());

  /**
   * 選択数の上限（Requirement 10.1, 10.4）
   */
  const MAX_SELECTION = 100;

  /**
   * ボタンの選択状態をトグル（追加/削除）
   *
   * Requirement 1.1, 1.2:
   * - Ctrl+クリックで既存選択を維持したまま追加
   * - 既に選択されている場合は解除
   */
  const toggleSelection = useCallback((id: string) => {
    setSelectedButtons((prev) => {
      const next = new Set(prev);

      if (next.has(id)) {
        // 既に選択されている場合は解除
        next.delete(id);
      } else {
        // 選択数上限チェック（Requirement 10.1, 10.4）
        if (next.size >= MAX_SELECTION) {
          alert(`選択できるボタンは最大${MAX_SELECTION}個です。`);
          return prev; // 変更せずに現在の状態を返す
        }
        // 未選択の場合は追加
        next.add(id);
      }

      return next;
    });
  }, []);

  /**
   * 全てのボタンを選択
   *
   * Requirement 1.5: Ctrl+A全選択機能
   * Requirement 10.1, 10.4: 最大100個まで選択
   */
  const selectAll = useCallback(() => {
    const allIds = buttons.map((btn) => btn.id).slice(0, MAX_SELECTION);
    setSelectedButtons(new Set(allIds));

    // 100個を超える場合は警告
    if (buttons.length > MAX_SELECTION) {
      alert(`選択できるボタンは最大${MAX_SELECTION}個です。最初の${MAX_SELECTION}個のみ選択されます。`);
    }
  }, [buttons]);

  /**
   * 全ての選択状態をクリア
   *
   * Requirement 1.7, 1.8:
   * - 通常クリックで全選択解除
   * - 空白エリアクリックで全選択解除
   */
  const clearSelection = useCallback(() => {
    setSelectedButtons(new Set());
  }, []);

  /**
   * 指定されたIDのボタンが選択されているか確認
   *
   * @param id - ボタンID
   * @returns 選択されている場合true
   */
  const isSelected = useCallback((id: string): boolean => {
    return selectedButtons.has(id);
  }, [selectedButtons]);

  return {
    selectedButtons,
    toggleSelection,
    selectAll,
    clearSelection,
    isSelected,
    setSelectedButtons,
  };
}
