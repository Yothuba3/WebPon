/**
 * MultiButtonEditor - 複数ボタン一括編集パネルのテスト
 * Phase 2: タスク9.1
 *
 * Requirements: 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MultiButtonEditor } from '../components/MultiButtonEditor';
import { PonButton } from '../types';

describe('MultiButtonEditor', () => {
  // テスト用のボタンデータ
  const mockButtons: PonButton[] = [
    {
      id: 'btn-1',
      label: 'Button 1',
      x: 0,
      y: 0,
      width: 1,
      height: 1,
      color: '#ff0000',
      oscAddress: '/test/1',
      oscValue: 1,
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
      oscValue: 2,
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
      oscValue: 3,
    },
  ];

  const mockOnUpdate = vi.fn();
  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Requirement 3.1: 複数ボタン編集モードの表示', () => {
    it('複数ボタン専用のヘッダーを表示する', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      expect(screen.getByText('複数ボタン設定')).toBeInTheDocument();
    });

    it('選択されたボタン数を表示する', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      expect(screen.getByText('3個のボタンを編集中')).toBeInTheDocument();
    });

    it('単一ボタンモード向けのコピーボタンを表示しない', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      // "📋 コピー"ボタンは存在しない
      expect(screen.queryByText(/コピー/)).not.toBeInTheDocument();
      // "✓ 適用"ボタンが存在する
      expect(screen.getByText(/適用/)).toBeInTheDocument();
    });
  });

  describe('Requirement 3.2, 4.1: 混在値検出と適用チェックボックス', () => {
    it('色が混在している場合、ラベルに"(混在)"と表示する', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      // 色は全ボタンで異なるので混在
      expect(screen.getByText(/色.*\(混在\)/)).toBeInTheDocument();
    });

    it('色が全て同じ場合、"(混在)"を表示しない', () => {
      const sameColorButtons = mockButtons.map((btn) => ({
        ...btn,
        color: '#ffffff',
      }));

      render(
        <MultiButtonEditor
          buttons={sameColorButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      // "色"はあるが"(混在)"は含まれない
      const colorLabel = screen.getByText(/^色$/);
      expect(colorLabel).toBeInTheDocument();
    });

    it('各プロパティに適用チェックボックスが存在する', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      // 適用チェックボックスは複数存在（色、幅、高さ、OSCアドレス、OSC値、グループID）
      const checkboxes = screen.getAllByRole('checkbox');
      // 最低6つのチェックボックスが存在（適用チェック用）
      expect(checkboxes.length).toBeGreaterThanOrEqual(6);
    });

    it('適用チェックボックスがOFFの場合、入力欄が無効化される', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      // カラーピッカーを探す（type="color"）
      const colorInput = screen.getByDisplayValue(mockButtons[0].color);
      expect(colorInput).toBeDisabled();
    });

    it('適用チェックボックスをONにすると、入力欄が有効化される', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      // 色の適用チェックボックスを探してクリック
      const colorCheckbox = screen.getByRole('checkbox', { name: /色/ });
      fireEvent.click(colorCheckbox);

      // カラーピッカーが有効化される
      const colorInput = screen.getByDisplayValue(mockButtons[0].color);
      expect(colorInput).not.toBeDisabled();
    });
  });

  describe('Requirement 3.3, 4.2, 4.3: 一括更新と選択的プロパティ適用', () => {
    it('適用ボタンをクリックすると、チェックONのプロパティのみonUpdateに渡される', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      // 色の適用チェックボックスをON
      const colorCheckbox = screen.getByRole('checkbox', { name: /色/ });
      fireEvent.click(colorCheckbox);

      // 色を変更（class="color-text"を持つ入力欄）
      const colorTextInput = document.querySelector('.color-text') as HTMLInputElement;
      fireEvent.change(colorTextInput, { target: { value: '#ffffff' } });

      // 適用ボタンをクリック
      const applyButton = screen.getByText(/適用/);
      fireEvent.click(applyButton);

      // onUpdateが呼ばれ、colorのみ含まれる
      expect(mockOnUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          color: '#ffffff',
        })
      );

      // width, height, oscAddress, oscValue等は含まれない（適用チェックOFFのため）
      const updateArg = mockOnUpdate.mock.calls[0][0];
      expect(updateArg).not.toHaveProperty('width');
      expect(updateArg).not.toHaveProperty('height');
      expect(updateArg).not.toHaveProperty('oscAddress');
      expect(updateArg).not.toHaveProperty('oscValue');
    });

    it('適用チェックボックスが全てOFFの場合、警告を表示する', () => {
      // window.alertをモック
      const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {});

      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      // 適用ボタンをクリック（全チェックOFF状態）
      const applyButton = screen.getByText(/適用/);
      fireEvent.click(applyButton);

      // 警告が表示される
      expect(alertMock).toHaveBeenCalledWith('適用するプロパティを選択してください');

      // onUpdateは呼ばれない
      expect(mockOnUpdate).not.toHaveBeenCalled();

      alertMock.mockRestore();
    });

    it('複数のプロパティを同時に適用できる', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      // 色と幅の適用チェックボックスをON
      const colorCheckbox = screen.getByRole('checkbox', { name: /色/ });
      const widthCheckbox = screen.getByRole('checkbox', { name: /幅/ });
      fireEvent.click(colorCheckbox);
      fireEvent.click(widthCheckbox);

      // 色と幅を変更
      const colorTextInput = document.querySelector('.color-text') as HTMLInputElement;
      fireEvent.change(colorTextInput, { target: { value: '#aabbcc' } });

      // 幅の入力欄を探す（disabled属性がない、inputmode="numeric"を持つもの）
      const widthInputs = screen.getAllByDisplayValue(mockButtons[0].width);
      const widthInput = widthInputs.find((input) => !input.hasAttribute('disabled') && input.getAttribute('inputmode') === 'numeric') as HTMLInputElement;
      fireEvent.change(widthInput, { target: { value: '5' } });

      // 適用ボタンをクリック
      const applyButton = screen.getByText(/適用/);
      fireEvent.click(applyButton);

      // onUpdateがcolorとwidthを含む
      expect(mockOnUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          color: '#aabbcc',
          width: 5,
        })
      );
    });
  });

  describe('Requirement 4.4: プロパティ未変更時の既存値保持', () => {
    it('適用チェックOFFのプロパティはonUpdateに含まれない', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      // 色の適用チェックのみON
      const colorCheckbox = screen.getByRole('checkbox', { name: /色/ });
      fireEvent.click(colorCheckbox);

      // 色を変更
      const colorTextInput = document.querySelector('.color-text') as HTMLInputElement;
      fireEvent.change(colorTextInput, { target: { value: '#123456' } });

      // 適用ボタンをクリック
      const applyButton = screen.getByText(/適用/);
      fireEvent.click(applyButton);

      // onUpdateの引数を確認
      const updateArg = mockOnUpdate.mock.calls[0][0];

      // colorのみ含まれる
      expect(updateArg).toHaveProperty('color', '#123456');

      // その他のプロパティは含まれない（既存値を保持）
      expect(updateArg).not.toHaveProperty('width');
      expect(updateArg).not.toHaveProperty('height');
      expect(updateArg).not.toHaveProperty('oscAddress');
      expect(updateArg).not.toHaveProperty('oscValue');
      expect(updateArg).not.toHaveProperty('groupId');
    });
  });

  describe('閉じる機能', () => {
    it('閉じるボタンをクリックするとonCloseが呼ばれる', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      const closeButton = screen.getByText('✕');
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('適用ボタンをクリックするとonUpdateとonCloseが呼ばれる', () => {
      render(
        <MultiButtonEditor
          buttons={mockButtons}
          onUpdate={mockOnUpdate}
          onClose={mockOnClose}
        />
      );

      // 色の適用チェックをON
      const colorCheckbox = screen.getByRole('checkbox', { name: /色/ });
      fireEvent.click(colorCheckbox);

      // 適用ボタンをクリック
      const applyButton = screen.getByText(/適用/);
      fireEvent.click(applyButton);

      expect(mockOnUpdate).toHaveBeenCalledTimes(1);
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });
});
