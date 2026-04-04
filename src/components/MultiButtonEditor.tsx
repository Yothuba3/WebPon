/**
 * MultiButtonEditor - 複数ボタン一括編集パネル
 * Phase 2: タスク9.1
 *
 * ButtonEditorの複数モードロジックを完全移行した、複数ボタン専用編集コンポーネント
 *
 * Requirements: 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4
 */
import { useState } from 'react';
import { PonButton } from '../types';
import { useBulkEdit } from '../hooks/useBulkEdit';
import './MultiButtonEditor.css';

/**
 * MultiButtonEditor Props
 */
export interface MultiButtonEditorProps {
  /** 編集対象の複数ボタン（2個以上） */
  buttons: PonButton[];
  /** 一括更新時のコールバック（Partial<PonButton>を受け取る） */
  onUpdate: (updates: Partial<PonButton>) => void;
  /** パネルを閉じるコールバック */
  onClose: () => void;
}

/**
 * 複数ボタン一括編集パネル
 *
 * 混在値検出、適用チェックボックス、選択的プロパティ変更をサポート
 *
 * @param props - MultiButtonEditorProps
 */
export function MultiButtonEditor({ buttons, onUpdate, onClose }: MultiButtonEditorProps) {
  // useBulkEditフックから混在値検出ロジックを取得
  const { detectMixedValues } = useBulkEdit();

  // 最初のボタンを初期値として使用
  const firstButton = buttons[0];

  // プロパティ編集用のstate
  const [color, setColor] = useState(firstButton.color);
  const [width, setWidth] = useState<number | ''>(firstButton.width);
  const [height, setHeight] = useState<number | ''>(firstButton.height);
  const [oscAddress, setOscAddress] = useState(firstButton.oscAddress);
  const [oscValue, setOscValue] = useState(firstButton.oscValue);

  // 適用チェックボックスstate
  const [applyColor, setApplyColor] = useState(false);
  const [applyWidth, setApplyWidth] = useState(false);
  const [applyHeight, setApplyHeight] = useState(false);
  const [applyOscAddress, setApplyOscAddress] = useState(false);
  const [applyOscValue, setApplyOscValue] = useState(false);

  /**
   * 適用ボタンハンドラー
   *
   * 適用チェックボックスがONのプロパティのみを含むPartial<PonButton>を生成し、
   * onUpdateに渡す
   */
  const handleApply = () => {
    const updates: Partial<PonButton> = {};

    // 適用チェックボックスがONのプロパティのみ含める
    if (applyColor) updates.color = color;
    if (applyWidth) updates.width = Math.max(1, width === '' ? 1 : width);
    if (applyHeight) updates.height = Math.max(1, height === '' ? 1 : height);
    if (applyOscAddress) updates.oscAddress = oscAddress;
    if (applyOscValue) updates.oscValue = oscValue;

    // 1つもチェックされていない場合、警告を表示
    if (Object.keys(updates).length === 0) {
      alert('適用するプロパティを選択してください');
      return;
    }

    // 一括更新を実行
    onUpdate(updates);
    onClose();
  };

  return (
    <div className="multi-button-editor">
      <div className="editor-header">
        <h2>複数ボタン設定</h2>
        <button className="close-btn" onClick={onClose}>
          ✕
        </button>
      </div>

      <div className="editor-body">
        {/* ボタン数表示バナー */}
        <div className="info-banner">
          {buttons.length}個のボタンを編集中
        </div>

        {/* 色選択 */}
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={applyColor}
              onChange={(e) => setApplyColor(e.target.checked)}
              style={{ marginRight: '0.5rem' }}
            />
            色
            {detectMixedValues(buttons, 'color') && ' (混在)'}
          </label>
          <div className="color-picker-group">
            <input
              type="color"
              value={detectMixedValues(buttons, 'color') ? '#808080' : color}
              onChange={(e) => setColor(e.target.value)}
              disabled={!applyColor}
            />
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder={detectMixedValues(buttons, 'color') ? '混在' : '#4CAF50'}
              className="color-text"
              disabled={!applyColor}
            />
          </div>
        </div>

        {/* 幅設定 */}
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={applyWidth}
              onChange={(e) => setApplyWidth(e.target.checked)}
              style={{ marginRight: '0.5rem' }}
            />
            幅
            {detectMixedValues(buttons, 'width') && ' (混在)'}
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={width}
            onChange={(e) => {
              const value = e.target.value.replace(/[０-９]/g, (s) =>
                String.fromCharCode(s.charCodeAt(0) - 0xFEE0)
              );
              if (value === '') {
                setWidth('');
              } else if (/^\d+$/.test(value)) {
                setWidth(Math.max(1, Number(value)));
              }
            }}
            placeholder="50"
            disabled={!applyWidth}
          />
        </div>

        {/* 高さ設定 */}
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={applyHeight}
              onChange={(e) => setApplyHeight(e.target.checked)}
              style={{ marginRight: '0.5rem' }}
            />
            高さ
            {detectMixedValues(buttons, 'height') && ' (混在)'}
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={height}
            onChange={(e) => {
              const value = e.target.value.replace(/[０-９]/g, (s) =>
                String.fromCharCode(s.charCodeAt(0) - 0xFEE0)
              );
              if (value === '') {
                setHeight('');
              } else if (/^\d+$/.test(value)) {
                setHeight(Math.max(1, Number(value)));
              }
            }}
            placeholder="50"
            disabled={!applyHeight}
          />
        </div>

        {/* OSCアドレス */}
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={applyOscAddress}
              onChange={(e) => setApplyOscAddress(e.target.checked)}
              style={{ marginRight: '0.5rem' }}
            />
            OSCアドレス
            {detectMixedValues(buttons, 'oscAddress') && ' (混在)'}
          </label>
          <input
            type="text"
            value={oscAddress}
            onChange={(e) => setOscAddress(e.target.value)}
            placeholder={detectMixedValues(buttons, 'oscAddress') ? '混在' : '/button/1'}
            disabled={!applyOscAddress}
          />
        </div>

        {/* OSC値 */}
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={applyOscValue}
              onChange={(e) => setApplyOscValue(e.target.checked)}
              style={{ marginRight: '0.5rem' }}
            />
            OSC値
            {detectMixedValues(buttons, 'oscValue') && ' (混在)'}
          </label>
          <input
            type="text"
            value={oscValue}
            onChange={(e) => {
              const val = e.target.value;
              if (val === '') {
                setOscValue('');
                return;
              }
              const numVal = Number(val);
              if (!isNaN(numVal) && val.trim() !== '') {
                setOscValue(numVal);
              } else {
                setOscValue(val);
              }
            }}
            placeholder={detectMixedValues(buttons, 'oscValue') ? '混在' : '例: 1'}
            disabled={!applyOscValue}
          />
        </div>

      </div>

      <div className="editor-footer">
        <button
          className="apply-btn"
          onClick={handleApply}
          title="選択したプロパティを適用"
        >
          ✓ 適用
        </button>
        <div className="footer-spacer"></div>
        <button className="cancel-btn" onClick={onClose}>
          閉じる
        </button>
      </div>
    </div>
  );
}
