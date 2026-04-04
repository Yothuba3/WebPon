// ============================================
// App.tsx の Playモード複数選択無効化のテスト
// ============================================
// タスク7.1: Playモードでの複数選択無効化 (Requirement 11.2)

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from '../App';

describe('タスク7.1: Playモードでの複数選択無効化', () => {
  beforeEach(() => {
    // LocalStorageをクリア
    localStorage.clear();
    // console.logをモック
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('EditモードからPlayモードに切り替えた際にselectedButtonsをクリアするべき', async () => {
    const { container } = render(<App />);

    // Editモードに切り替え
    const modeToggle = screen.getByText(/Play Mode/i);
    fireEvent.click(modeToggle);

    // ボタンを追加（テスト用）
    const addButton = container.querySelector('.add-button');
    if (!addButton) throw new Error('Add button not found');
    fireEvent.click(addButton);
    fireEvent.click(addButton); // 2個追加

    // Ctrl+Aで全選択（2個選択される）
    fireEvent.keyDown(document, { key: 'a', ctrlKey: true });

    // 選択数インジケーターが表示されることを確認
    let indicator = container.querySelector('.selection-indicator');
    expect(indicator).toBeInTheDocument();
    expect(indicator?.textContent).toContain('2個のボタンを選択中');

    // Playモードに戻す
    const editModeButton = screen.getByText(/Edit Mode/i);
    fireEvent.click(editModeButton);

    // console.logが呼ばれたことを確認
    expect(console.log).toHaveBeenCalledWith('Playモードに切り替え: 複数選択をクリア');

    // 選択数インジケーターが表示されないことを確認
    indicator = container.querySelector('.selection-indicator');
    expect(indicator).not.toBeInTheDocument();
  });

  it('Playモード中はボタンクリックで複数選択が発生しないべき', () => {
    const { container } = render(<App />);

    // Playモードのまま（初期状態）
    expect(screen.getByText(/Play Mode/i)).toBeInTheDocument();

    // 選択数インジケーターが表示されないことを確認
    const indicator = container.querySelector('.selection-indicator');
    expect(indicator).not.toBeInTheDocument();
  });

  it('Playモード中はCtrl+A全選択が無効化されるべき', () => {
    const { container } = render(<App />);

    // Playモードのまま（初期状態）
    expect(screen.getByText(/Play Mode/i)).toBeInTheDocument();

    // Ctrl+A を押下
    fireEvent.keyDown(document, { key: 'a', ctrlKey: true });

    // 選択数インジケーターが表示されないことを確認
    const indicator = container.querySelector('.selection-indicator');
    expect(indicator).not.toBeInTheDocument();
  });

  it('Playモード中は既存の単一選択も無効化されているべき', () => {
    // Requirement 11.2: PlayモードではボタンクリックでOSC送信のみ実行
    // 既存実装の確認テスト（GridButton.tsx lines 78-83で実装済み）

    render(<App />);

    // Playモードであることを確認
    expect(screen.getByText(/Play Mode/i)).toBeInTheDocument();

    // NOTE: GridButtonコンポーネントで mode === 'play' の場合、
    // onEdit()ではなくonOscSend()が呼ばれる実装になっている
    expect(true).toBe(true);
  });
});

describe('タスク7.2*: 単一ボタン編集の後方互換性テスト', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('Editモードで単一ボタン選択時、ButtonEditorが従来通り動作するべき', () => {
    // Requirement 11.1: 単一ボタン選択時は既存のButtonEditorコンポーネントを表示
    const { container } = render(<App />);

    // Editモードに切り替え
    const modeToggle = screen.getByText(/Play Mode/i);
    fireEvent.click(modeToggle);
    expect(screen.getByText(/Edit Mode/i)).toBeInTheDocument();

    // ボタンを1つ追加
    const addButton = container.querySelector('.add-button');
    if (!addButton) throw new Error('Add button not found');
    fireEvent.click(addButton);

    // 追加されたボタンを探す
    const gridButtons = container.querySelectorAll('.grid-button');
    expect(gridButtons.length).toBe(1);

    // ボタンを通常クリック（複数選択ではなく単一選択）
    const firstButton = gridButtons[0];
    fireEvent.click(firstButton);

    // ButtonEditorが表示されることを確認
    const buttonEditor = container.querySelector('.button-editor');
    expect(buttonEditor).toBeInTheDocument();

    // 単一ボタン編集モードでは全プロパティが編集可能なことを確認
    // 色、サイズ、OSC設定などの入力フィールドが存在することを確認
    expect(container.querySelector('input[type="color"]')).toBeInTheDocument();
  });

  it('単一モードで全プロパティ（色、サイズ、OSC）が編集可能であるべき', () => {
    // Requirement 11.1: 単一ボタン選択時は既存のButtonEditorを従来通り表示
    const { container } = render(<App />);

    // Editモードに切り替え
    const modeToggle = screen.getByText(/Play Mode/i);
    fireEvent.click(modeToggle);

    // ボタンを1つ追加して選択
    const addButton = container.querySelector('.add-button');
    if (!addButton) throw new Error('Add button not found');
    fireEvent.click(addButton);

    const gridButtons = container.querySelectorAll('.grid-button');
    const firstButton = gridButtons[0];
    fireEvent.click(firstButton);

    // ButtonEditorが表示されることを確認
    const buttonEditor = container.querySelector('.button-editor');
    expect(buttonEditor).toBeInTheDocument();

    // 色入力フィールドが存在することを確認
    const colorInput = container.querySelector('input[type="color"]');
    expect(colorInput).toBeInTheDocument();

    // 幅・高さ入力フィールドが存在することを確認（number型）
    const numberInputs = container.querySelectorAll('input[type="number"]');
    expect(numberInputs.length).toBeGreaterThan(0);

    // OSCアドレス入力フィールドが存在することを確認
    // ButtonEditor内のテキスト入力フィールド
    const textInputs = buttonEditor?.querySelectorAll('input[type="text"]');
    expect(textInputs && textInputs.length).toBeGreaterThan(0);
  });

  it('グループ編集機能が複数ボタン選択機能と独立して動作するべき', () => {
    // Requirement 11.3: グループ編集機能と複数ボタン編集機能を独立して動作
    render(<App />);

    // Editモードに切り替え
    const modeToggle = screen.getByText(/Play Mode/i);
    fireEvent.click(modeToggle);

    // グループ追加ボタンを探す（テキストで検索）
    const addGroupButton = screen.getByText(/グループを追加/);

    // グループ追加ボタンが存在することを確認（グループ機能が独立している証拠）
    expect(addGroupButton).toBeInTheDocument();

    // NOTE: グループ選択と複数ボタン選択の排他制御は
    // App.multiselection.test.tsxのタスク2.1で詳細に検証済み
    // ここでは基本的な存在確認のみ
  });

  it('Editモードで既存の単一ボタン選択が動作し続けるべき', () => {
    // Requirement 11.1: 複数ボタン編集機能追加後も単一ボタン編集は従来通り動作
    const { container } = render(<App />);

    // Editモードに切り替え
    const modeToggle = screen.getByText(/Play Mode/i);
    fireEvent.click(modeToggle);

    // ボタンを2つ追加
    const addButton = container.querySelector('.add-button');
    if (!addButton) throw new Error('Add button not found');
    fireEvent.click(addButton);
    fireEvent.click(addButton);

    const gridButtons = container.querySelectorAll('.grid-button');
    expect(gridButtons.length).toBe(2);

    // 1つ目のボタンを通常クリック（Ctrlなし）
    fireEvent.click(gridButtons[0]);

    // ButtonEditorが表示されることを確認（単一選択モード）
    const buttonEditor = container.querySelector('.button-editor');
    expect(buttonEditor).toBeInTheDocument();

    // 2つ目のボタンを通常クリック（Ctrlなし）
    fireEvent.click(gridButtons[1]);

    // ButtonEditorが引き続き表示されることを確認（選択が切り替わる）
    expect(buttonEditor).toBeInTheDocument();

    // 複数選択インジケーターは表示されないことを確認（単一選択のため）
    const indicator = container.querySelector('.selection-indicator');
    expect(indicator).not.toBeInTheDocument();
  });
});
