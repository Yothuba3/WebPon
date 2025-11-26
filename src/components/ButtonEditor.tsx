// ============================================
// ボタン設定編集パネル
// ============================================
import { useState, useEffect } from 'react'
import { PonButton } from '../types'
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
}

export function ButtonEditor({ button, onUpdate, onClose, onCopy }: ButtonEditorProps) {
  // 編集中のボタンがない場合は何も表示しない
  if (!button) return null;

  // ローカルの編集用state（一時的な編集内容を保持）
  const [label, setLabel] = useState(button.label);
  const [color, setColor] = useState(button.color);
  const [width, setWidth] = useState(button.width);
  const [height, setHeight] = useState(button.height);
  const [oscAddress, setOscAddress] = useState(button.oscAddress);
  const [oscValue, setOscValue] = useState(button.oscValue);
  const [backgroundImage, setBackgroundImage] = useState(button.backgroundImage || '');
  const [isToggle, setIsToggle] = useState(button.isToggle || false);
  const [defaultToggleState, setDefaultToggleState] = useState(button.defaultToggleState ?? false);
  const [onOscAddress, setOnOscAddress] = useState(button.onOscAddress || '');
  const [onOscValue, setOnOscValue] = useState<number | string>(button.onOscValue ?? '');
  const [offOscAddress, setOffOscAddress] = useState(button.offOscAddress || '');
  const [offOscValue, setOffOscValue] = useState<number | string>(button.offOscValue ?? '');

  // ボタンが切り替わった際にローカルstateを更新
  useEffect(() => {
    setLabel(button.label);
    setColor(button.color);
    setWidth(button.width);
    setHeight(button.height);
    setOscAddress(button.oscAddress);
    setOscValue(button.oscValue);
    setBackgroundImage(button.backgroundImage || '');
    setIsToggle(button.isToggle || false);
    setDefaultToggleState(button.defaultToggleState ?? false);
    setOnOscAddress(button.onOscAddress || '');
    setOnOscValue(button.onOscValue ?? '');
    setOffOscAddress(button.offOscAddress || '');
    setOffOscValue(button.offOscValue ?? '');
  }, [button]);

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

  // 保存ボタンを押した時の処理
  const handleSave = () => {
    // サイズの最小値チェック（最小1マス）
    const validWidth = Math.max(1, Math.min(width, 12));  // 最大12マス
    const validHeight = Math.max(1, Math.min(height, 8)); // 最大8マス

    // 編集した内容で新しいボタンオブジェクトを作成
    const updatedButton: PonButton = {
      ...button,  // 既存のプロパティをコピー（id, x, y）
      label,
      color,
      width: validWidth,
      height: validHeight,
      oscAddress,
      oscValue,
      backgroundImage: backgroundImage || undefined,  // 空文字の場合はundefined
      // トグル設定
      isToggle,
      defaultToggleState: isToggle ? defaultToggleState : undefined,
      toggleState: isToggle ? defaultToggleState : undefined, // 保存時は初期状態を設定
      onOscAddress: isToggle ? onOscAddress : undefined,
      onOscValue: isToggle ? onOscValue : undefined,
      offOscAddress: isToggle ? offOscAddress : undefined,
      offOscValue: isToggle ? offOscValue : undefined,
    };
    onUpdate(updatedButton);  // 親コンポーネントに変更を通知
    onClose();  // パネルを閉じる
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
                type="number"
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                min="1"
                max="12"
              />
            </div>
            <div className="size-input">
              <span>高さ:</span>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                min="1"
                max="8"
              />
            </div>
          </div>
        </div>

        {/* OSCアドレス */}
        <div className="form-group">
          <label>OSC アドレス</label>
          <input
            type="text"
            value={oscAddress}
            onChange={(e) => setOscAddress(e.target.value)}
            placeholder="/button/1"
          />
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
          キャンセル
        </button>
        <button className="save-btn" onClick={handleSave}>
          保存
        </button>
      </div>
    </div>
  );
}
