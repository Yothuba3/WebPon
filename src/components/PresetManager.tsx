// ============================================
// プリセット管理コンポーネント
// ============================================
import { useState, useRef } from 'react'
import { Preset } from '../types'
import './PresetManager.css'

interface PresetManagerProps {
  presets: Preset[];
  currentPresetId: string;
  onSelectPreset: (presetId: string) => void;
  onCreatePreset: (name: string) => void;
  onDeletePreset: (presetId: string) => void;
  onRenamePreset: (presetId: string, newName: string) => void;
  onExportPreset: (presetId: string) => void;
  onImportPreset: (file: File) => void;
}

export function PresetManager({
  presets,
  currentPresetId,
  onSelectPreset,
  onCreatePreset,
  onDeletePreset,
  onRenamePreset,
  onExportPreset,
  onImportPreset,
}: PresetManagerProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentPreset = presets.find(p => p.id === currentPresetId);

  // 新規プリセット作成
  const handleCreate = () => {
    // デフォルト名で新規プリセットを作成
    const defaultName = `新しいプリセット ${new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}`;
    onCreatePreset(defaultName);
    setIsMenuOpen(false);
  };

  // プリセット削除
  const handleDelete = () => {
    if (presets.length <= 1) {
      // 最後のプリセットは削除できない（何もしない）
      return;
    }
    // 確認なしで削除（誤操作を防ぐため、1つしかないプリセットは削除不可にしている）
    if (currentPreset) {
      onDeletePreset(currentPresetId);
      setIsMenuOpen(false);
    }
  };

  // プリセット名変更
  const handleRename = () => {
    if (currentPreset) {
      setRenameValue(currentPreset.name);
      setIsRenaming(true);
      setIsMenuOpen(false);
    }
  };

  const handleRenameSubmit = () => {
    if (renameValue.trim()) {
      onRenamePreset(currentPresetId, renameValue.trim());
      setIsRenaming(false);
    }
  };

  const handleRenameCancel = () => {
    setIsRenaming(false);
    setRenameValue('');
  };

  // エクスポート
  const handleExport = () => {
    onExportPreset(currentPresetId);
    setIsMenuOpen(false);
  };

  // インポート
  const handleImportClick = () => {
    fileInputRef.current?.click();
    setIsMenuOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportPreset(file);
    }
    // ファイル入力をリセット（同じファイルを再度選択できるように）
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="preset-manager">
      {isRenaming ? (
        <div className="preset-rename">
          <input
            type="text"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRenameSubmit();
              if (e.key === 'Escape') handleRenameCancel();
            }}
            autoFocus
          />
          <button onClick={handleRenameSubmit} className="btn-rename-ok">✓</button>
          <button onClick={handleRenameCancel} className="btn-rename-cancel">✕</button>
        </div>
      ) : (
        <div className="preset-selector">
          <button
            className="preset-current"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            📁 {currentPreset?.name || 'プリセット'} ▼
          </button>

          {isMenuOpen && (
            <div className="preset-menu">
              <div className="preset-list">
                <div className="preset-menu-label">プリセット一覧:</div>
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    className={`preset-item ${preset.id === currentPresetId ? 'active' : ''}`}
                    onClick={() => {
                      onSelectPreset(preset.id);
                      setIsMenuOpen(false);
                    }}
                  >
                    {preset.id === currentPresetId && '✓ '}
                    {preset.name}
                  </button>
                ))}
              </div>

              <div className="preset-menu-divider"></div>

              <div className="preset-actions">
                <button onClick={handleCreate} className="preset-action-btn">
                  ➕ 新規プリセット作成
                </button>
                <button onClick={handleRename} className="preset-action-btn">
                  ✏️ 名前を変更
                </button>
                <button
                  onClick={handleDelete}
                  className="preset-action-btn"
                  disabled={presets.length <= 1}
                >
                  🗑️ 削除
                </button>
                <button onClick={handleExport} className="preset-action-btn">
                  💾 エクスポート
                </button>
                <button onClick={handleImportClick} className="preset-action-btn">
                  📂 インポート
                </button>
              </div>

              <button
                className="preset-menu-close"
                onClick={() => setIsMenuOpen(false)}
              >
                閉じる
              </button>
            </div>
          )}
        </div>
      )}

      {/* 非表示のファイル入力 */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".webpon,.json"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      {/* メニューが開いている時の背景オーバーレイ */}
      {isMenuOpen && (
        <div
          className="preset-menu-overlay"
          onClick={() => setIsMenuOpen(false)}
        />
      )}
    </div>
  );
}
