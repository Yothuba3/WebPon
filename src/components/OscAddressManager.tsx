// ============================================
// OSCアドレスリスト管理コンポーネント
// ============================================
import { useRef } from 'react';
import { OscAddressList } from '../types';
import './OscAddressManager.css';

interface OscAddressManagerProps {
  oscAddressList: OscAddressList | null;
  onImport: (file: File) => void;
  onClear: () => void;
  onClose: () => void;
}

export function OscAddressManager({
  oscAddressList,
  onImport,
  onClear,
  onClose
}: OscAddressManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ファイル選択ボタンのクリック
  const handleSelectFile = () => {
    fileInputRef.current?.click();
  };

  // ファイルが選択された
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImport(file);
      // ファイル入力をリセット（同じファイルを再度選択できるように）
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // クリア確認
  const handleClear = () => {
    if (window.confirm('OSCアドレスリストをクリアしますか？\nこの操作は取り消せません。')) {
      onClear();
    }
  };

  // カテゴリごとのアドレス数を計算
  const getCategoryCounts = () => {
    if (!oscAddressList) return [];

    const categoryCounts: { [key: string]: number } = {};

    oscAddressList.oscAddresses.forEach(addr => {
      categoryCounts[addr.category] = (categoryCounts[addr.category] || 0) + 1;
    });

    return Object.entries(categoryCounts).map(([category, count]) => ({
      category,
      count
    }));
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content osc-address-manager" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📂 OSCアドレスリスト管理</h2>
          <button className="close-button" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* インポートセクション */}
          <div className="manager-section">
            <h3>📥 JSONファイルをインポート</h3>
            <p className="help-text">
              Unity側でエクスポートしたOSCアドレスリストのJSONファイルを選択してください。
            </p>
            <button onClick={handleSelectFile} className="import-button">
              📁 ファイルを選択
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </div>

          {/* 現在のリスト情報 */}
          {oscAddressList ? (
            <>
              <div className="manager-section">
                <h3>📊 現在のリスト情報</h3>
                <div className="list-info">
                  <div className="info-row">
                    <span className="info-label">アプリケーション名:</span>
                    <span className="info-value">
                      {oscAddressList.metadata.applicationName || '不明'}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">エクスポート日時:</span>
                    <span className="info-value">
                      {new Date(oscAddressList.metadata.exportedAt).toLocaleString('ja-JP')}
                    </span>
                  </div>
                  {oscAddressList.metadata.exportedBy && (
                    <div className="info-row">
                      <span className="info-label">エクスポート元:</span>
                      <span className="info-value">
                        {oscAddressList.metadata.exportedBy}
                      </span>
                    </div>
                  )}
                  <div className="info-row">
                    <span className="info-label">アドレス数:</span>
                    <span className="info-value highlight">
                      {oscAddressList.oscAddresses.length}個
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">バージョン:</span>
                    <span className="info-value">
                      {oscAddressList.version}
                    </span>
                  </div>
                </div>
              </div>

              {/* カテゴリ情報 */}
              {getCategoryCounts().length > 0 && (
                <div className="manager-section">
                  <h3>🏷️ カテゴリ別アドレス数</h3>
                  <div className="category-counts">
                    {getCategoryCounts().map(({ category, count }) => (
                      <div key={category} className="category-count-item">
                        <span className="category-name">{category}</span>
                        <span className="category-count">{count}個</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* アドレスプレビュー */}
              <div className="manager-section">
                <h3>📋 アドレスプレビュー（最初の10件）</h3>
                <div className="address-preview">
                  {oscAddressList.oscAddresses.slice(0, 10).map(addr => (
                    <div key={addr.id} className="preview-item">
                      <div className="preview-header">
                        <span className="preview-name">{addr.displayName}</span>
                        <span className="preview-category">{addr.category}</span>
                      </div>
                      <div className="preview-address">{addr.address}</div>
                    </div>
                  ))}
                  {oscAddressList.oscAddresses.length > 10 && (
                    <div className="preview-more">
                      ...他 {oscAddressList.oscAddresses.length - 10}件
                    </div>
                  )}
                </div>
              </div>

              {/* クリアボタン */}
              <div className="manager-section">
                <button onClick={handleClear} className="clear-button">
                  🗑️ リストをクリア
                </button>
                <p className="warning-text">
                  ⚠️ クリアすると、現在のリストが削除されます。この操作は取り消せません。
                </p>
              </div>
            </>
          ) : (
            <div className="manager-section">
              <div className="no-list-message">
                <p>📭 OSCアドレスリストが読み込まれていません</p>
                <p className="help-text">
                  上記のボタンからJSONファイルをインポートしてください。
                </p>
              </div>
            </div>
          )}

          {/* 使い方セクション */}
          <div className="manager-section">
            <h3>💡 使い方</h3>
            <ol className="usage-list">
              <li>Unity側でOSCアドレスリストをJSONファイルとしてエクスポート</li>
              <li>「ファイルを選択」ボタンでJSONファイルをインポート</li>
              <li>ボタン編集画面でリストからアドレスを選択できるようになります</li>
              <li>手入力とリスト選択を切り替えることも可能です</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
