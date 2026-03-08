// ============================================
// ボタン設定編集パネル
// ============================================
import { useState, useEffect } from 'react'
import { PonButton, SequenceStep, OscAddressList, OscAddressMetadata, ButtonGroup } from '../types'
import { OscAddressSelector } from './OscAddressSelector'
import './ButtonEditor.css'

// 📚 React解説：
// - このコンポーネントは、選択されたボタンの設定を編集するためのパネルです
// - 親コンポーネント(App)から受け取ったボタンデータを編集して、
//   親に変更内容を返します

interface ButtonEditorProps {
  button: PonButton | null;  // 編集中のボタン（nullの場合は何も表示しない）
  onUpdate: (button: PonButton) => void;  // 更新を親に通知する関数
  onClose: () => void;  // パネルを閉じる関数
  onCopy?: (button: PonButton) => void;  // コピーボタンを押した時の関数
  oscAddressList?: OscAddressList | null;  // OSCアドレスリスト
  groups?: ButtonGroup[];  // 利用可能なグループのリスト
}

export function ButtonEditor({ button, onUpdate, onClose, onCopy, oscAddressList, groups }: ButtonEditorProps) {
  // 編集中のボタンがない場合は何も表示しない
  if (!button) return null;

  // ローカルの編集用state（一時的な編集内容を保持）
  const [label, setLabel] = useState(button.label);
  const [color, setColor] = useState(button.color);
  const [width, setWidth] = useState<number | ''>(button.width);
  const [height, setHeight] = useState<number | ''>(button.height);
  const [oscAddress, setOscAddress] = useState(button.oscAddress);
  const [oscValue, setOscValue] = useState(button.oscValue);
  const [groupId, setGroupId] = useState(button.groupId || '');

  // OSCアドレス入力モード（'dropdown' or 'manual'）
  const [addressInputMode, setAddressInputMode] = useState<'dropdown' | 'manual'>(
    oscAddressList ? 'dropdown' : 'manual'
  );
  const [backgroundImage, setBackgroundImage] = useState(button.backgroundImage || '');
  const [isToggle, setIsToggle] = useState(button.isToggle || false);
  const [defaultToggleState, setDefaultToggleState] = useState(button.defaultToggleState ?? false);
  const [onOscAddress, setOnOscAddress] = useState(button.onOscAddress || '');
  const [onOscValue, setOnOscValue] = useState<number | string>(button.onOscValue ?? '');
  const [offOscAddress, setOffOscAddress] = useState(button.offOscAddress || '');
  const [offOscValue, setOffOscValue] = useState<number | string>(button.offOscValue ?? '');
  const [isSequence, setIsSequence] = useState(button.isSequence || false);
  const [sequenceSteps, setSequenceSteps] = useState<SequenceStep[]>(button.sequenceSteps || []);
  const [onSequenceSteps, setOnSequenceSteps] = useState<SequenceStep[]>(button.onSequenceSteps || []);
  const [offSequenceSteps, setOffSequenceSteps] = useState<SequenceStep[]>(button.offSequenceSteps || []);
  const [multipleOscEnabled, setMultipleOscEnabled] = useState(button.multipleOscEnabled || false);
  const [multipleOscAddresses, setMultipleOscAddresses] = useState(button.multipleOscAddresses || []);
  const [receiveOscEnabled, setReceiveOscEnabled] = useState(button.receiveOscEnabled || false);
  const [receiveOscAddress, setReceiveOscAddress] = useState(button.receiveOscAddress || '');

  // ボタンが切り替わった際にローカルstateを更新（IDが変わった時のみ）
  useEffect(() => {
    setLabel(button.label);
    setColor(button.color);
    setWidth(button.width);
    setHeight(button.height);
    setOscAddress(button.oscAddress);
    setOscValue(button.oscValue);
    setGroupId(button.groupId || '');
    setBackgroundImage(button.backgroundImage || '');
    setIsToggle(button.isToggle || false);
    setDefaultToggleState(button.defaultToggleState ?? false);
    setOnOscAddress(button.onOscAddress || '');
    setOnOscValue(button.onOscValue ?? '');
    setOffOscAddress(button.offOscAddress || '');
    setOffOscValue(button.offOscValue ?? '');
    setIsSequence(button.isSequence || false);
    setSequenceSteps(button.sequenceSteps || []);
    setOnSequenceSteps(button.onSequenceSteps || []);
    setOffSequenceSteps(button.offSequenceSteps || []);
    setMultipleOscEnabled(button.multipleOscEnabled || false);
    setMultipleOscAddresses(button.multipleOscAddresses || []);
    setReceiveOscEnabled(button.receiveOscEnabled || false);
    setReceiveOscAddress(button.receiveOscAddress || '');
  }, [button.id]);

  // リアルタイム更新用のヘルパー関数（オーバーライド可能な値を渡せる）
  const getUpdatedButton = (overrides: Partial<PonButton> = {}): PonButton => {
    const validWidth = Math.max(1, width === '' ? 1 : width);
    const validHeight = Math.max(1, height === '' ? 1 : height);

    return {
      ...button,
      label,
      color,
      width: validWidth,
      height: validHeight,
      oscAddress,
      oscValue,
      groupId: groupId || undefined,
      backgroundImage: backgroundImage || undefined,
      isToggle,
      defaultToggleState: isToggle ? defaultToggleState : undefined,
      toggleState: isToggle ? (button.toggleState ?? defaultToggleState) : undefined,
      onOscAddress: isToggle ? onOscAddress : undefined,
      onOscValue: isToggle ? onOscValue : undefined,
      offOscAddress: isToggle ? offOscAddress : undefined,
      offOscValue: isToggle ? offOscValue : undefined,
      isSequence,
      sequenceSteps: isSequence && !isToggle && sequenceSteps.length > 0 ? sequenceSteps : undefined,
      onSequenceSteps: isSequence && isToggle && onSequenceSteps.length > 0 ? onSequenceSteps : undefined,
      offSequenceSteps: isSequence && isToggle && offSequenceSteps.length > 0 ? offSequenceSteps : undefined,
      multipleOscEnabled,
      multipleOscAddresses: multipleOscEnabled && multipleOscAddresses.length > 0 ? multipleOscAddresses : undefined,
      receiveOscEnabled,
      receiveOscAddress: receiveOscEnabled ? receiveOscAddress : undefined,
      ...overrides,
    };
  };

  // state変更時にリアルタイム更新（button.idが変わった時は除外）
  useEffect(() => {
    // width/heightが空文字の場合は更新しない
    if (width === '' || height === '') return;

    onUpdate(getUpdatedButton());
  }, [label, color, width, height, oscAddress, oscValue, groupId, backgroundImage,
      isToggle, defaultToggleState, onOscAddress, onOscValue, offOscAddress, offOscValue,
      isSequence, sequenceSteps, onSequenceSteps, offSequenceSteps,
      multipleOscEnabled, multipleOscAddresses,
      receiveOscEnabled, receiveOscAddress]);

  // 画像アップロード処理
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 画像ファイルのみ受け入れ
    if (!file.type.startsWith('image/')) {
      console.error('画像ファイルを選択してください。');
      return;
    }

    // ファイルサイズ制限（5MB）
    if (file.size > 5 * 1024 * 1024) {
      console.error('画像サイズは5MB以下にしてください。');
      return;
    }

    // base64に変換
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === 'string') {
        setBackgroundImage(result);
      }
    };
    reader.readAsDataURL(file);
  };

  // 画像削除
  const handleRemoveImage = () => {
    setBackgroundImage('');
  };

  // 複数OSCアドレス管理関数
  const addMultipleOscAddress = () => {
    const newAddress = {
      id: `osc_${Date.now()}`,
      address: '',
      value: '',
    };
    setMultipleOscAddresses([...multipleOscAddresses, newAddress]);
  };

  const updateMultipleOscAddress = (index: number, field: 'address' | 'value', value: string | number) => {
    const updated = [...multipleOscAddresses];
    updated[index] = { ...updated[index], [field]: value };
    setMultipleOscAddresses(updated);
  };

  const deleteMultipleOscAddress = (index: number) => {
    setMultipleOscAddresses(multipleOscAddresses.filter((_, i) => i !== index));
  };

  // シーケンスステップ管理関数
  const addSequenceStep = (stepsArray: SequenceStep[], setter: (steps: SequenceStep[]) => void) => {
    const newStep: SequenceStep = {
      id: `step_${Date.now()}`,
      oscAddress: '',
      oscValue: '',
      delayMs: 0,
      label: `Step ${stepsArray.length + 1}`,
    };
    setter([...stepsArray, newStep]);
  };

  const updateSequenceStep = (
    stepsArray: SequenceStep[],
    setter: (steps: SequenceStep[]) => void,
    index: number,
    field: keyof SequenceStep,
    value: any
  ) => {
    const updated = [...stepsArray];
    updated[index] = { ...updated[index], [field]: value };
    setter(updated);
  };

  const deleteSequenceStep = (
    stepsArray: SequenceStep[],
    setter: (steps: SequenceStep[]) => void,
    index: number
  ) => {
    setter(stepsArray.filter((_, i) => i !== index));
  };


  return (
    <div className="button-editor">
      <div className="editor-header">
        <h2>ボタン設定</h2>
        <button className="close-btn" onClick={onClose}>
          ✕
        </button>
      </div>

      <div className="editor-body">
        {/* ラベル入力 */}
        <div className="form-group">
          <label>ラベル</label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="ボタンの表示名"
          />
        </div>

        {/* 色選択 */}
        <div className="form-group">
          <label>色</label>
          <div className="color-picker-group">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
            />
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="#4CAF50"
              className="color-text"
            />
          </div>
        </div>

        {/* サイズ設定 */}
        <div className="form-group">
          <label>サイズ（グリッド単位）</label>
          <div className="size-input-group">
            <div className="size-input">
              <span>幅:</span>
              <input
                type="text"
                inputMode="numeric"
                value={width}
                onChange={(e) => {
                  // 全角数字を半角に変換
                  const value = e.target.value.replace(/[０-９]/g, (s) =>
                    String.fromCharCode(s.charCodeAt(0) - 0xFEE0)
                  );
                  // 数字のみ許可（空文字も許可）
                  if (value === '') {
                    setWidth('');
                  } else if (/^\d+$/.test(value)) {
                    const num = Number(value);
                    setWidth(Math.max(num, 1)); // 最小値1
                  }
                }}
                onKeyDown={(e) => {
                  // IMEが有効な場合は無視
                  if (e.nativeEvent.isComposing) return;
                  // 数字、Backspace、Delete、Tab、Arrow以外は無効化
                  if (
                    !/[0-9]/.test(e.key) &&
                    !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
                    !(e.ctrlKey || e.metaKey)
                  ) {
                    e.preventDefault();
                  }
                }}
                style={{ imeMode: 'disabled' }}
              />
            </div>
            <div className="size-input">
              <span>高さ:</span>
              <input
                type="text"
                inputMode="numeric"
                value={height}
                onChange={(e) => {
                  // 全角数字を半角に変換
                  const value = e.target.value.replace(/[０-９]/g, (s) =>
                    String.fromCharCode(s.charCodeAt(0) - 0xFEE0)
                  );
                  // 数字のみ許可（空文字も許可）
                  if (value === '') {
                    setHeight('');
                  } else if (/^\d+$/.test(value)) {
                    const num = Number(value);
                    setHeight(Math.max(num, 1)); // 最小値1
                  }
                }}
                onKeyDown={(e) => {
                  // IMEが有効な場合は無視
                  if (e.nativeEvent.isComposing) return;
                  // 数字、Backspace、Delete、Tab、Arrow以外は無効化
                  if (
                    !/[0-9]/.test(e.key) &&
                    !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
                    !(e.ctrlKey || e.metaKey)
                  ) {
                    e.preventDefault();
                  }
                }}
                style={{ imeMode: 'disabled' }}
              />
            </div>
          </div>
        </div>

        {/* グループ選択 */}
        <div className="form-group">
          <label>グループ</label>
          <select
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            style={{
              width: '100%',
              padding: '0.5rem',
              background: '#1a1f28',
              border: '1px solid #2a3441',
              borderRadius: '2px',
              color: '#d4d4d4',
              fontSize: '0.85rem',
            }}
          >
            <option value="">グループなし</option>
            {groups && groups.map(group => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </div>

        {/* OSCアドレス */}
        <div className="form-group">
          <div className="form-group-header">
            <label>OSC アドレス</label>
            <div className="input-mode-toggle">
              {oscAddressList && (
                <>
                  <button
                    type="button"
                    className={`toggle-button ${addressInputMode === 'dropdown' ? 'active' : ''}`}
                    onClick={() => setAddressInputMode('dropdown')}
                    title="リストから選択"
                  >
                    🔽 リスト
                  </button>
                  <button
                    type="button"
                    className={`toggle-button ${addressInputMode === 'manual' ? 'active' : ''}`}
                    onClick={() => setAddressInputMode('manual')}
                    title="手入力"
                  >
                    ✏️ 手入力
                  </button>
                </>
              )}
            </div>
          </div>

          {addressInputMode === 'dropdown' && oscAddressList ? (
            <OscAddressSelector
              oscAddressList={oscAddressList}
              selectedAddress={oscAddress}
              onSelect={(address, metadata?: OscAddressMetadata) => {
                setOscAddress(address);
                // メタデータから推奨値を設定
                if (metadata?.range?.default !== undefined) {
                  setOscValue(metadata.range.default);
                }
              }}
            />
          ) : (
            <input
              type="text"
              value={oscAddress}
              onChange={(e) => setOscAddress(e.target.value)}
              placeholder="/button/1"
            />
          )}
        </div>

        {/* OSC値 */}
        <div className="form-group">
          <label>OSC 値</label>
          <input
            type="text"
            value={oscValue}
            onChange={(e) => {
              const val = e.target.value;
              // 空文字の場合はそのまま保存（バックスペースで消せるように）
              if (val === '') {
                setOscValue('');
                return;
              }
              // 数値として解釈できる場合は number 型で保存
              const numVal = Number(val);
              if (!isNaN(numVal) && val.trim() !== '') {
                setOscValue(numVal);
              } else {
                // それ以外は文字列として保存
                setOscValue(val);
              }
            }}
            placeholder="例: 1 または Hello"
          />
        </div>

        {/* トグル設定 */}
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={isToggle}
              onChange={(e) => setIsToggle(e.target.checked)}
            />
            トグルボタンとして使用
          </label>
        </div>

        {isToggle && (
          <div className="toggle-settings">
            {/* 初期状態 */}
            <div className="form-group">
              <label>初期状態</label>
              <div className="radio-group">
                <label>
                  <input
                    type="radio"
                    checked={defaultToggleState === false}
                    onChange={() => setDefaultToggleState(false)}
                  />
                  OFF
                </label>
                <label>
                  <input
                    type="radio"
                    checked={defaultToggleState === true}
                    onChange={() => setDefaultToggleState(true)}
                  />
                  ON
                </label>
              </div>
            </div>

            {/* ON状態のOSC設定 */}
            <div className="form-group">
              <label>ON状態のOSCアドレス</label>
              <input
                type="text"
                value={onOscAddress}
                onChange={(e) => setOnOscAddress(e.target.value)}
                placeholder="/light/on"
              />
            </div>

            <div className="form-group">
              <label>ON状態のOSC値</label>
              <input
                type="text"
                value={onOscValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    setOnOscValue('');
                    return;
                  }
                  const numVal = Number(val);
                  if (!isNaN(numVal) && val.trim() !== '') {
                    setOnOscValue(numVal);
                  } else {
                    setOnOscValue(val);
                  }
                }}
                placeholder="1"
              />
            </div>

            {/* OFF状態のOSC設定 */}
            <div className="form-group">
              <label>OFF状態のOSCアドレス</label>
              <input
                type="text"
                value={offOscAddress}
                onChange={(e) => setOffOscAddress(e.target.value)}
                placeholder="/light/off"
              />
            </div>

            <div className="form-group">
              <label>OFF状態のOSC値</label>
              <input
                type="text"
                value={offOscValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    setOffOscValue('');
                    return;
                  }
                  const numVal = Number(val);
                  if (!isNaN(numVal) && val.trim() !== '') {
                    setOffOscValue(numVal);
                  } else {
                    setOffOscValue(val);
                  }
                }}
                placeholder="0"
              />
            </div>
          </div>
        )}

        {/* 複数OSC同時送信設定 */}
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={multipleOscEnabled}
              onChange={(e) => setMultipleOscEnabled(e.target.checked)}
            />
            複数のOSCアドレスに同時送信
          </label>
        </div>

        {multipleOscEnabled && (
          <div className="form-group">
            <label>送信先OSCアドレス</label>
            <div className="multiple-osc-list">
              {multipleOscAddresses.map((addr, index) => (
                <div key={addr.id} className="osc-address-item">
                  <input
                    type="text"
                    value={addr.address}
                    onChange={(e) => updateMultipleOscAddress(index, 'address', e.target.value)}
                    placeholder="/avatar/parameter"
                  />
                  <input
                    type="text"
                    value={addr.value}
                    onChange={(e) => updateMultipleOscAddress(index, 'value', e.target.value)}
                    placeholder="1"
                  />
                  <button
                    type="button"
                    className="delete-step-btn"
                    onClick={() => deleteMultipleOscAddress(index)}
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="add-step-btn"
                onClick={addMultipleOscAddress}
              >
                + アドレスを追加
              </button>
            </div>
          </div>
        )}

        {/* シーケンス設定 */}
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={isSequence}
              onChange={(e) => setIsSequence(e.target.checked)}
            />
            シーケンスボタンとして使用
          </label>
        </div>

        {isSequence && (
          <div className="sequence-settings">
            {/* トグルと併用する場合の説明 */}
            {isToggle && (
              <div className="info-hint" style={{ marginBottom: '1rem' }}>
                トグルモード：ON/OFF それぞれのシーケンスを設定できます
              </div>
            )}

            {/* 通常モードまたはONシーケンス */}
            <div className="sequence-group">
              <h4>{isToggle ? 'ON シーケンス' : 'シーケンス設定'}</h4>
              <div className="sequence-steps">
                {(isToggle ? onSequenceSteps : sequenceSteps).map((step, index) => (
                  <div key={step.id} className="sequence-step">
                    <div className="step-header">
                      <span className="step-number">Step {index + 1}</span>
                      <button
                        type="button"
                        className="delete-step-btn"
                        onClick={() => deleteSequenceStep(
                          isToggle ? onSequenceSteps : sequenceSteps,
                          isToggle ? setOnSequenceSteps : setSequenceSteps,
                          index
                        )}
                        title="削除"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="step-inputs">
                      <input
                        type="text"
                        placeholder="OSC Address"
                        value={step.oscAddress}
                        onChange={(e) => updateSequenceStep(
                          isToggle ? onSequenceSteps : sequenceSteps,
                          isToggle ? setOnSequenceSteps : setSequenceSteps,
                          index,
                          'oscAddress',
                          e.target.value
                        )}
                      />
                      <input
                        type="text"
                        placeholder="OSC Value"
                        value={step.oscValue}
                        onChange={(e) => {
                          const val = e.target.value;
                          const numVal = Number(val);
                          const value = !isNaN(numVal) && val.trim() !== '' ? numVal : val;
                          updateSequenceStep(
                            isToggle ? onSequenceSteps : sequenceSteps,
                            isToggle ? setOnSequenceSteps : setSequenceSteps,
                            index,
                            'oscValue',
                            value
                          );
                        }}
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Delay (ms)"
                        value={step.delayMs}
                        onChange={(e) => {
                          // 全角数字を半角に変換
                          const value = e.target.value.replace(/[０-９]/g, (s) =>
                            String.fromCharCode(s.charCodeAt(0) - 0xFEE0)
                          );
                          // 数字のみ許可（空文字も許可）
                          if (value === '' || /^\d+$/.test(value)) {
                            const num = value === '' ? 0 : Number(value);
                            updateSequenceStep(
                              isToggle ? onSequenceSteps : sequenceSteps,
                              isToggle ? setOnSequenceSteps : setSequenceSteps,
                              index,
                              'delayMs',
                              num
                            );
                          }
                        }}
                        onKeyDown={(e) => {
                          // IMEが有効な場合は無視
                          if (e.nativeEvent.isComposing) return;
                          // 数字、Backspace、Delete、Tab、Arrow以外は無効化
                          if (
                            !/[0-9]/.test(e.key) &&
                            !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
                            !(e.ctrlKey || e.metaKey)
                          ) {
                            e.preventDefault();
                          }
                        }}
                        style={{ imeMode: 'disabled' }}
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="add-step-btn"
                  onClick={() => addSequenceStep(
                    isToggle ? onSequenceSteps : sequenceSteps,
                    isToggle ? setOnSequenceSteps : setSequenceSteps
                  )}
                >
                  ➕ ステップを追加
                </button>
              </div>
            </div>

            {/* OFFシーケンス（トグルモードのみ） */}
            {isToggle && (
              <div className="sequence-group">
                <h4>OFF シーケンス</h4>
                <div className="sequence-steps">
                  {offSequenceSteps.map((step, index) => (
                    <div key={step.id} className="sequence-step">
                      <div className="step-header">
                        <span className="step-number">Step {index + 1}</span>
                        <button
                          type="button"
                          className="delete-step-btn"
                          onClick={() => deleteSequenceStep(offSequenceSteps, setOffSequenceSteps, index)}
                          title="削除"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="step-inputs">
                        <input
                          type="text"
                          placeholder="OSC Address"
                          value={step.oscAddress}
                          onChange={(e) => updateSequenceStep(offSequenceSteps, setOffSequenceSteps, index, 'oscAddress', e.target.value)}
                        />
                        <input
                          type="text"
                          placeholder="OSC Value"
                          value={step.oscValue}
                          onChange={(e) => {
                            const val = e.target.value;
                            const numVal = Number(val);
                            const value = !isNaN(numVal) && val.trim() !== '' ? numVal : val;
                            updateSequenceStep(offSequenceSteps, setOffSequenceSteps, index, 'oscValue', value);
                          }}
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="Delay (ms)"
                          value={step.delayMs}
                          onChange={(e) => {
                            // 全角数字を半角に変換
                            const value = e.target.value.replace(/[０-９]/g, (s) =>
                              String.fromCharCode(s.charCodeAt(0) - 0xFEE0)
                            );
                            // 数字のみ許可（空文字も許可）
                            if (value === '' || /^\d+$/.test(value)) {
                              const num = value === '' ? 0 : Number(value);
                              updateSequenceStep(offSequenceSteps, setOffSequenceSteps, index, 'delayMs', num);
                            }
                          }}
                          onKeyDown={(e) => {
                            // IMEが有効な場合は無視
                            if (e.nativeEvent.isComposing) return;
                            // 数字、Backspace、Delete、Tab、Arrow以外は無効化
                            if (
                              !/[0-9]/.test(e.key) &&
                              !['Backspace', 'Delete', 'Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
                              !(e.ctrlKey || e.metaKey)
                            ) {
                              e.preventDefault();
                            }
                          }}
                          style={{ imeMode: 'disabled' }}
                        />
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="add-step-btn"
                    onClick={() => addSequenceStep(offSequenceSteps, setOffSequenceSteps)}
                  >
                    ➕ ステップを追加
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 背景画像 */}
        <div className="form-group">
          <label>背景画像</label>
          <div className="image-upload-group">
            {backgroundImage ? (
              <div className="image-preview">
                <img src={backgroundImage} alt="背景画像" />
                <button
                  type="button"
                  className="remove-image-btn"
                  onClick={handleRemoveImage}
                  title="画像を削除"
                >
                  ✕
                </button>
              </div>
            ) : (
              <label className="image-upload-label">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  style={{ display: 'none' }}
                />
                <div className="upload-placeholder">
                  📷 画像を選択
                </div>
              </label>
            )}
          </div>
          <div className="info-hint">
            PNG, JPG, GIF (最大5MB)
          </div>
        </div>

        {/* OSC受信設定 */}
        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={receiveOscEnabled}
              onChange={(e) => setReceiveOscEnabled(e.target.checked)}
            />
            OSC受信を有効化
          </label>
        </div>

        {receiveOscEnabled && (
          <div className="form-group">
            <label>受信OSCアドレス</label>
            <input
              type="text"
              value={receiveOscAddress}
              onChange={(e) => setReceiveOscAddress(e.target.value)}
              placeholder="/receive/button"
            />
            <div className="info-hint">
              このアドレスでOSCを受信すると、値に応じてボタンが動作します
            </div>
          </div>
        )}

        {/* 位置情報表示 */}
        <div className="info-group">
          <div className="info-item">
            <span>グリッド位置:</span>
            <span>X: {button.x}, Y: {button.y}</span>
          </div>
          <div className="info-hint">
            ドラッグ&ドロップで位置を変更できます
          </div>
        </div>
      </div>

      <div className="editor-footer">
        <button
          className="copy-btn"
          onClick={() => {
            onCopy?.(button);
            onClose();
          }}
          title="このボタンをコピー"
        >
          📋 コピー
        </button>
        <div className="footer-spacer"></div>
        <button className="cancel-btn" onClick={onClose}>
          閉じる
        </button>
      </div>
    </div>
  );
}
