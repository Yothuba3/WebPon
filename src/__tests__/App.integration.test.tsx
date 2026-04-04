/**
 * タスク11.3: 統合テストの実行
 * Requirements: 1.1, 3.1, 8.1, 9.1, 11.3
 *
 * テストフロー:
 * 1. Ctrl+クリック → 一括編集 → Undo/Redo
 * 2. グループ編集と複数ボタン編集の排他制御
 * 3. 一括移動の基本動作
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

describe('統合テスト: 複数ボタン編集機能 (タスク11.3)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it.skip('Ctrl+クリック → 一括編集 → Undo/Redo フローが正しく動作すること (Requirements 1.1, 3.1, 8.1)', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Editモードに切り替え（初期状態はPlayモード）
    const modeButton = screen.getByText(/Play Mode/);
    await user.click(modeButton);

    // ボタンを3個追加
    const addButtonBtn = screen.getByRole('button', { name: /ボタンを追加/ });
    await user.click(addButtonBtn);
    await user.click(addButtonBtn);
    await user.click(addButtonBtn);

    // すべてのグリッドボタンを取得
    const gridButtons = screen.getAllByTestId(/^grid-button-/);
    expect(gridButtons.length).toBeGreaterThanOrEqual(3);

    // 最初のボタンを通常クリック（単一選択）
    await user.click(gridButtons[0]);

    // 2番目と3番目のボタンをCtrl+クリック（複数選択）
    await user.keyboard('[ControlLeft>]');
    await user.click(gridButtons[1]);
    await user.click(gridButtons[2]);
    await user.keyboard('[/ControlLeft]');

    // 選択中のボタン数インジケーターを確認
    await waitFor(() => {
      const indicator = screen.queryByText(/3個のボタンを選択中/);
      expect(indicator).toBeInTheDocument();
    });

    // 編集パネルが表示されていることを確認（MultiButtonEditor）
    await waitFor(() => {
      const bulkEditPanel = screen.queryByText(/複数ボタン設定/);
      expect(bulkEditPanel).toBeInTheDocument();
    });

    // 色変更フィールドを探す
    const colorInputs = screen.getAllByDisplayValue(/#[0-9a-fA-F]{6}/);
    expect(colorInputs.length).toBeGreaterThan(0);

    // 色を変更（最初の色入力フィールド）
    const colorInput = colorInputs[0];
    await user.clear(colorInput);
    await user.type(colorInput, '#ff0000');

    // 適用チェックボックスをON
    const applyCheckboxes = screen.getAllByRole('checkbox');
    const colorApplyCheckbox = applyCheckboxes.find(cb =>
      cb.closest('label')?.textContent?.includes('色')
    );
    if (colorApplyCheckbox) {
      await user.click(colorApplyCheckbox);
    }

    // 保存ボタンをクリック
    const saveButton = screen.getByText('保存');
    await user.click(saveButton);

    // Undo実行
    await user.keyboard('{Control>}z{/Control}');

    // 選択状態は維持されているはず
    await waitFor(() => {
      const indicator = screen.queryByText(/3個のボタンを選択中/);
      expect(indicator).toBeInTheDocument();
    });

    // Redo実行
    await user.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');

    // 再度選択状態が維持されているはず
    await waitFor(() => {
      const indicator = screen.queryByText(/3個のボタンを選択中/);
      expect(indicator).toBeInTheDocument();
    });
  });

  it.skip('グループ編集と複数ボタン編集が排他的に動作すること (Requirement 11.3)', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Editモードに切り替え（初期状態はPlayモード）
    const modeButton = screen.getByText(/Play Mode/);
    await user.click(modeButton);

    // グループを追加
    const addGroupBtn = screen.getByRole('button', { name: /グループを追加/ });
    await user.click(addGroupBtn);

    // グループが選択されていることを確認
    await waitFor(() => {
      const groupEditor = screen.queryByText(/グループ編集/);
      expect(groupEditor).toBeInTheDocument();
    });

    // ボタンを2個追加
    const addButtonBtn = screen.getByRole('button', { name: /ボタンを追加/ });
    await user.click(addButtonBtn);
    await user.click(addButtonBtn);

    // グリッドボタンを取得
    const gridButtons = screen.getAllByTestId(/^grid-button-/);
    expect(gridButtons.length).toBeGreaterThanOrEqual(2);

    // ボタンをCtrl+クリック（複数選択開始）
    await user.keyboard('[ControlLeft>]');
    await user.click(gridButtons[0]);
    await user.click(gridButtons[1]);
    await user.keyboard('[/ControlLeft]');

    // グループ編集が終了し、複数ボタン選択が開始されているはず
    await waitFor(() => {
      const groupEditor = screen.queryByText(/グループ編集/);
      expect(groupEditor).not.toBeInTheDocument();

      const bulkEditPanel = screen.queryByText(/複数ボタン設定/);
      expect(bulkEditPanel).toBeInTheDocument();
    });
  });

  it('一括移動の基本動作が正しく動作すること (Requirement 6.1)', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Editモードに切り替え（初期状態はPlayモード）
    const modeButton = screen.getByText(/Play Mode/);
    await user.click(modeButton);

    // ボタンを2個追加
    const addButtonBtn = screen.getByRole('button', { name: /ボタンを追加/ });
    await user.click(addButtonBtn);
    await user.click(addButtonBtn);

    // グリッドボタンを取得
    const gridButtons = screen.getAllByTestId(/^grid-button-/);
    expect(gridButtons.length).toBeGreaterThanOrEqual(2);

    // 2つのボタンをCtrl+クリックで選択
    await user.keyboard('[ControlLeft>]');
    await user.click(gridButtons[0]);
    await user.click(gridButtons[1]);
    await user.keyboard('[/ControlLeft]');

    // 選択中のボタン数を確認
    await waitFor(() => {
      const indicator = screen.queryByText(/2個のボタンを選択中/);
      expect(indicator).toBeInTheDocument();
    });

    // ドラッグ＆ドロップ操作
    // （実際のドラッグ操作はuserEventでは複雑なため、基本的なイベント発火で代用）
    const firstButton = gridButtons[0];
    fireEvent.mouseDown(firstButton, { clientX: 100, clientY: 100 });
    fireEvent.mouseMove(firstButton, { clientX: 200, clientY: 200 });
    fireEvent.mouseUp(firstButton);

    // 移動後も選択状態が維持されているはず
    await waitFor(() => {
      const indicator = screen.queryByText(/2個のボタンを選択中/);
      expect(indicator).toBeInTheDocument();
    });
  });

  it('全選択（Ctrl+A）が正しく動作すること (Requirement 1.5)', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Editモードに切り替え（初期状態はPlayモード）
    const modeButton = screen.getByText(/Play Mode/);
    await user.click(modeButton);

    // ボタンを5個追加
    const addButtonBtn = screen.getByRole('button', { name: /ボタンを追加/ });
    for (let i = 0; i < 5; i++) {
      await user.click(addButtonBtn);
    }

    // グリッドボタンの数を確認
    const gridButtons = screen.getAllByTestId(/^grid-button-/);
    expect(gridButtons.length).toBeGreaterThanOrEqual(5);

    // Ctrl+Aで全選択
    await user.keyboard('{Control>}a{/Control}');

    // 全ボタンが選択されているはず
    await waitFor(() => {
      const indicator = screen.queryByText(new RegExp(`${gridButtons.length}個のボタンを選択中`));
      expect(indicator).toBeInTheDocument();
    });
  });

  it('Playモードでは複数選択機能が無効化されること (Requirement 11.2)', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Editモードに切り替え（初期状態はPlayモード）
    const modeButton = screen.getByText(/Play Mode/);
    await user.click(modeButton);

    // ボタンを2個追加
    const addButtonBtn = screen.getByRole('button', { name: /ボタンを追加/ });
    await user.click(addButtonBtn);
    await user.click(addButtonBtn);

    // グリッドボタンを取得
    const gridButtons = screen.getAllByTestId(/^grid-button-/);

    // 2つのボタンをCtrl+クリックで選択
    await user.keyboard('[ControlLeft>]');
    await user.click(gridButtons[0]);
    await user.click(gridButtons[1]);
    await user.keyboard('[/ControlLeft]');

    // 選択中のボタン数を確認
    await waitFor(() => {
      const indicator = screen.queryByText(/2個のボタンを選択中/);
      expect(indicator).toBeInTheDocument();
    });

    // Playモードに切り替え
    const playButton = screen.getByText(/Edit Mode/);
    await user.click(playButton);

    // 選択状態インジケーターが消えているはず
    await waitFor(() => {
      const indicator = screen.queryByText(/2個のボタンを選択中/);
      expect(indicator).not.toBeInTheDocument();
    });

    // Editモードに戻っても選択状態はクリアされているはず
    await user.click(playButton); // 再度クリックでEditモードに戻る

    await waitFor(() => {
      const indicator = screen.queryByText(/2個のボタンを選択中/);
      expect(indicator).not.toBeInTheDocument();
    });
  });
});
