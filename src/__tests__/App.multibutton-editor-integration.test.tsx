/**
 * App.tsx - MultiButtonEditor統合テスト
 * Phase 2: タスク9.2
 *
 * ButtonEditorとMultiButtonEditorの切り替えロジックをテスト
 *
 * Requirements: 11.1
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';

describe('App - MultiButtonEditor統合 (Task 9.2)', () => {
  beforeEach(() => {
    // localStorageをクリア
    localStorage.clear();
    // モック関数をリセット
    vi.clearAllMocks();
  });

  describe('Requirement 11.1: 単一ボタン選択時はButtonEditorを表示', () => {
    it('単一ボタンを選択するとButtonEditorが表示される', async () => {
      render(<App />);

      // 初期状態はPlayモード、mode-buttonをクリックしてEditモードに切り替え
      const modeButton = screen.getByText(/Play Mode/);
      fireEvent.click(modeButton);

      // ボタンを追加
      const addButton = screen.getByText('➕ ボタンを追加');
      fireEvent.click(addButton);

      // ボタンをクリックして選択
      await waitFor(() => {
        const gridButtons = document.querySelectorAll('.grid-button');
        expect(gridButtons.length).toBeGreaterThan(0);
      });

      const gridButton = document.querySelector('.grid-button') as HTMLElement;
      fireEvent.click(gridButton);

      // ButtonEditorが表示される（"ボタン設定"ヘッダー）
      await waitFor(() => {
        expect(screen.getByText('ボタン設定')).toBeInTheDocument();
      });

      // "複数ボタン設定"ヘッダーは表示されない
      expect(screen.queryByText('複数ボタン設定')).not.toBeInTheDocument();
    });
  });

  describe('Phase 2: 複数ボタン選択時はMultiButtonEditorを表示', () => {
    it('2個以上のボタンを選択するとMultiButtonEditorが表示される', async () => {
      render(<App />);

      // Editモードに切り替え
      const modeButton = screen.getByText(/Play Mode/);
      fireEvent.click(modeButton);

      // ボタンを3個追加
      const addButton = screen.getByText('➕ ボタンを追加');
      fireEvent.click(addButton);
      fireEvent.click(addButton);
      fireEvent.click(addButton);

      // 全てのボタンを取得
      await waitFor(() => {
        const gridButtons = document.querySelectorAll('.grid-button');
        expect(gridButtons.length).toBe(3);
      });

      const gridButtons = Array.from(document.querySelectorAll('.grid-button')) as HTMLElement[];

      // 最初のボタンをCtrl+クリック
      fireEvent.click(gridButtons[0], { ctrlKey: true });

      // 2番目のボタンをCtrl+クリック
      fireEvent.click(gridButtons[1], { ctrlKey: true });

      // MultiButtonEditorが表示される（"複数ボタン設定"ヘッダー）
      await waitFor(() => {
        expect(screen.getByText('複数ボタン設定')).toBeInTheDocument();
      });

      // "ボタン設定"ヘッダーは表示されない（単一モード用）
      expect(screen.queryByText('ボタン設定')).not.toBeInTheDocument();

      // "2個のボタンを編集中"が表示される
      expect(screen.getByText('2個のボタンを編集中')).toBeInTheDocument();
    });

    it('複数選択を解除すると、ButtonEditorに戻る', async () => {
      render(<App />);

      // Editモードに切り替え
      const modeButton = screen.getByText(/Play Mode/);
      fireEvent.click(modeButton);

      // ボタンを2個追加
      const addButton = screen.getByText('➕ ボタンを追加');
      fireEvent.click(addButton);
      fireEvent.click(addButton);

      await waitFor(() => {
        const gridButtons = document.querySelectorAll('.grid-button');
        expect(gridButtons.length).toBe(2);
      });

      const gridButtons = Array.from(document.querySelectorAll('.grid-button')) as HTMLElement[];

      // 最初のボタンをCtrl+クリック
      fireEvent.click(gridButtons[0], { ctrlKey: true });

      // 2番目のボタンをCtrl+クリック
      fireEvent.click(gridButtons[1], { ctrlKey: true });

      // MultiButtonEditorが表示される
      await waitFor(() => {
        expect(screen.getByText('複数ボタン設定')).toBeInTheDocument();
      });

      // MultiButtonEditorを閉じる
      const closeButton = screen.getByText('✕');
      fireEvent.click(closeButton);

      // 最初のボタンを通常クリック（複数選択解除）
      fireEvent.click(gridButtons[0]);

      // ButtonEditorが表示される
      await waitFor(() => {
        expect(screen.getByText('ボタン設定')).toBeInTheDocument();
      });

      // MultiButtonEditorは表示されない
      expect(screen.queryByText('複数ボタン設定')).not.toBeInTheDocument();
    });
  });
});
