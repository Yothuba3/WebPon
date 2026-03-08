// ============================================
// OSCアドレス選択コンポーネント
// ============================================
import { useState, useMemo } from 'react';
import { OscAddressList, OscAddressMetadata } from '../types';
import './OscAddressSelector.css';

interface OscAddressSelectorProps {
  oscAddressList: OscAddressList | null;
  selectedAddress: string;
  onSelect: (address: string, metadata?: OscAddressMetadata) => void;
}

export function OscAddressSelector({
  oscAddressList,
  selectedAddress,
  onSelect
}: OscAddressSelectorProps) {
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  // フィルタリング＆検索機能
  const filteredAddresses = useMemo(() => {
    if (!oscAddressList) return [];

    return oscAddressList.oscAddresses.filter(addr => {
      // カテゴリフィルター
      const matchCategory = !selectedCategory || addr.category === selectedCategory;

      // 検索フィルター
      const searchLower = searchText.toLowerCase();
      const matchSearch = !searchText ||
        addr.displayName.toLowerCase().includes(searchLower) ||
        addr.address.toLowerCase().includes(searchLower) ||
        addr.description.toLowerCase().includes(searchLower) ||
        addr.tags?.some(tag => tag.toLowerCase().includes(searchLower));

      return matchCategory && matchSearch;
    });
  }, [oscAddressList, selectedCategory, searchText]);

  // カテゴリリスト取得
  const categories = useMemo(() => {
    if (!oscAddressList?.metadata.categories) {
      // カテゴリ情報がない場合は、アドレスから抽出
      const categorySet = new Set<string>();
      oscAddressList?.oscAddresses.forEach(addr => {
        if (addr.category) categorySet.add(addr.category);
      });
      return Array.from(categorySet).map(cat => ({ id: cat, name: cat, icon: undefined }));
    }
    return oscAddressList.metadata.categories;
  }, [oscAddressList]);

  // 選択中のアドレスメタデータ取得
  const selectedMetadata = useMemo(() => {
    if (!oscAddressList) return null;
    return oscAddressList.oscAddresses.find(addr => addr.address === selectedAddress);
  }, [oscAddressList, selectedAddress]);

  // アドレス選択ハンドラー
  const handleSelect = (addr: OscAddressMetadata) => {
    onSelect(addr.address, addr);
    setIsOpen(false);
    setSearchText('');
  };

  // OSCアドレスリストがない場合
  if (!oscAddressList) {
    return (
      <div className="osc-address-selector">
        <div className="selector-empty">
          <p>OSCアドレスリストが読み込まれていません</p>
          <p className="help-text">設定からJSONファイルをインポートしてください</p>
        </div>
      </div>
    );
  }

  return (
    <div className="osc-address-selector">
      {/* 選択ボタン */}
      <button
        type="button"
        className={`selector-button ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="selected-text">
          {selectedMetadata ? selectedMetadata.displayName : 'アドレスを選択...'}
        </span>
        <span className="dropdown-arrow">{isOpen ? '▲' : '▼'}</span>
      </button>

      {/* ドロップダウンメニュー */}
      {isOpen && (
        <div className="selector-dropdown">
          {/* 検索ボックス */}
          <div className="search-box">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="🔍 検索..."
              autoFocus
            />
          </div>

          {/* カテゴリフィルター */}
          {categories.length > 0 && (
            <div className="category-filter">
              <button
                className={`category-chip ${!selectedCategory ? 'active' : ''}`}
                onClick={() => setSelectedCategory(null)}
              >
                全て
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  className={`category-chip ${selectedCategory === cat.id ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  {cat.icon && `${cat.icon} `}{cat.name}
                </button>
              ))}
            </div>
          )}

          {/* アドレスリスト */}
          <div className="address-list">
            {filteredAddresses.length === 0 ? (
              <div className="no-results">
                <p>該当するアドレスが見つかりません</p>
              </div>
            ) : (
              filteredAddresses.map(addr => (
                <button
                  key={addr.id}
                  className={`address-item ${selectedAddress === addr.address ? 'selected' : ''} ${addr.deprecated ? 'deprecated' : ''}`}
                  onClick={() => handleSelect(addr)}
                >
                  <div className="address-item-header">
                    <span className="display-name">{addr.displayName}</span>
                    {addr.recommended && <span className="badge recommended">推奨</span>}
                    {addr.deprecated && <span className="badge deprecated">非推奨</span>}
                  </div>
                  <div className="address-path">{addr.address}</div>
                  {addr.description && (
                    <div className="address-description">{addr.description}</div>
                  )}
                  {addr.range && (
                    <div className="address-range">
                      範囲: {addr.range.min} - {addr.range.max} (デフォルト: {addr.range.default})
                    </div>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* 選択中のアドレス詳細 */}
      {selectedMetadata && !isOpen && (
        <div className="selected-metadata">
          <div className="metadata-row">
            <span className="metadata-label">アドレス:</span>
            <span className="metadata-value">{selectedMetadata.address}</span>
          </div>
          {selectedMetadata.description && (
            <div className="metadata-row">
              <span className="metadata-label">説明:</span>
              <span className="metadata-value">{selectedMetadata.description}</span>
            </div>
          )}
          {selectedMetadata.range && (
            <div className="metadata-row">
              <span className="metadata-label">範囲:</span>
              <span className="metadata-value">
                {selectedMetadata.range.min} - {selectedMetadata.range.max}
                (デフォルト: {selectedMetadata.range.default})
              </span>
            </div>
          )}
          <div className="metadata-row">
            <span className="metadata-label">型:</span>
            <span className="metadata-value">{selectedMetadata.valueType}</span>
          </div>
        </div>
      )}
    </div>
  );
}
