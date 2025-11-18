// ============================================
// ページタブ管理コンポーネント
// ============================================
import { useState } from 'react'
import { Page } from '../types'
import './PageTabs.css'

interface PageTabsProps {
  pages: Page[];
  currentPageId: string;
  onSelectPage: (pageId: string) => void;
  onCreatePage: (name: string) => void;
  onDeletePage: (pageId: string) => void;
  onRenamePage: (pageId: string, newName: string) => void;
}

export function PageTabs({
  pages,
  currentPageId,
  onSelectPage,
  onCreatePage,
  onDeletePage,
  onRenamePage,
}: PageTabsProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [renamingId, setRenamingId] = useState<string>('');
  const [newName, setNewName] = useState('');

  const currentPage = pages.find(p => p.id === currentPageId);

  // 新規ページ作成
  const handleCreate = () => {
    const defaultName = `ページ ${pages.length + 1}`;
    onCreatePage(defaultName);
  };

  // ページ削除
  const handleDelete = (pageId: string) => {
    if (pages.length <= 1) {
      // 最後のページは削除できない
      return;
    }
    onDeletePage(pageId);
  };

  // 名前変更開始
  const startRename = (page: Page) => {
    setIsRenaming(true);
    setRenamingId(page.id);
    setNewName(page.name);
  };

  // 名前変更保存
  const saveRename = () => {
    if (newName.trim() && renamingId) {
      onRenamePage(renamingId, newName.trim());
    }
    setIsRenaming(false);
    setRenamingId('');
    setNewName('');
  };

  // 名前変更キャンセル
  const cancelRename = () => {
    setIsRenaming(false);
    setRenamingId('');
    setNewName('');
  };

  return (
    <div className="page-tabs">
      <div className="tabs-container">
        {pages.map((page) => (
          <div
            key={page.id}
            className={`tab ${page.id === currentPageId ? 'active' : ''}`}
          >
            {isRenaming && renamingId === page.id ? (
              <div className="tab-rename">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveRename();
                    if (e.key === 'Escape') cancelRename();
                  }}
                  onBlur={saveRename}
                  autoFocus
                  className="rename-input"
                />
              </div>
            ) : (
              <>
                <button
                  className="tab-button"
                  onClick={() => onSelectPage(page.id)}
                  title={page.name}
                >
                  {page.name}
                </button>
                <div className="tab-actions">
                  <button
                    className="tab-action-btn rename-btn"
                    onClick={() => startRename(page)}
                    title="名前を変更"
                  >
                    ✏️
                  </button>
                  {pages.length > 1 && (
                    <button
                      className="tab-action-btn delete-btn"
                      onClick={() => handleDelete(page.id)}
                      title="削除"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        ))}

        <button
          className="tab-add-btn"
          onClick={handleCreate}
          title="新しいページを追加"
        >
          ＋
        </button>
      </div>
    </div>
  );
}
