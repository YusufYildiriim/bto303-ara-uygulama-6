'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Star, Folder, FileText } from 'lucide-react';
import { FolderItem, FileItem, ItemType } from '@/lib/types/database';
import { FolderCard } from './folder-card';
import { FileCard } from './file-card';
import { FilePreviewModal } from './modals/file-preview-modal';
import { ShareModal } from './modals/share-modal';
import { RenameModal } from './modals/rename-modal';
import { MoveModal } from './modals/move-modal';
import { ConfirmModal } from './modals/confirm-modal';
import { trashFolder } from '@/lib/actions/folders';
import { trashFile, toggleStarItem, getFileSignedUrl } from '@/lib/actions/files';
import { useDriveUI } from './drive-ui-context';
import { toast } from 'sonner';

interface StarredClientViewProps {
  folders: FolderItem[];
  files: FileItem[];
  userId: string;
  userEmail: string;
}

export function StarredClientView({
  folders,
  files,
  userId,
  userEmail,
}: StarredClientViewProps) {
  const router = useRouter();
  const { searchQuery, selectedFilter, viewMode } = useDriveUI();

  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);

  const [shareItemTarget, setShareItemTarget] = useState<{
    type: ItemType;
    id: string;
    name: string;
  } | null>(null);

  const [renameTarget, setRenameTarget] = useState<{
    type: ItemType;
    id: string;
    name: string;
  } | null>(null);

  const [moveTarget, setMoveTarget] = useState<{
    type: ItemType;
    id: string;
    name: string;
    parentId?: string | null;
  } | null>(null);

  const [trashConfirm, setTrashConfirm] = useState<{
    type: ItemType;
    id: string;
    name: string;
  } | null>(null);

  const [trashLoading, setTrashLoading] = useState(false);

  const filteredFolders = useMemo(() => {
    return folders.filter((folder) => {
      if (searchQuery.trim()) {
        return folder.name.toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    });
  }, [folders, searchQuery]);

  const filteredFiles = useMemo(() => {
    return files.filter((file) => {
      if (searchQuery.trim() && !file.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      if (selectedFilter === 'images' && !file.mime_type.startsWith('image/')) {
        return false;
      }
      if (selectedFilter === 'documents' && file.mime_type !== 'application/pdf') {
        return false;
      }
      return true;
    });
  }, [files, searchQuery, selectedFilter]);

  const handleToggleStar = async (type: ItemType, item: FolderItem | FileItem) => {
    const res = await toggleStarItem(type, item.id);
    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  const handleDownload = async (file: FileItem) => {
    toast.info('İndirme bağlantısı hazırlanıyor...');
    const res = await getFileSignedUrl(file.id, true);
    if (res.success && res.data?.signedUrl) {
      const a = document.createElement('a');
      a.href = res.data.signedUrl;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success('İndirme başlatıldı.');
    } else {
      toast.error(res.error || 'İndirme bağlantısı alınamadı.');
    }
  };

  const handleConfirmTrash = async () => {
    if (!trashConfirm) return;
    setTrashLoading(true);

    let res;
    if (trashConfirm.type === 'folder') {
      res = await trashFolder(trashConfirm.id);
    } else {
      res = await trashFile(trashConfirm.id);
    }

    setTrashLoading(false);
    if (res.success) {
      toast.success(res.message);
      setTrashConfirm(null);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  const isEmpty = filteredFolders.length === 0 && filteredFiles.length === 0;

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center">
            <Star className="w-4 h-4 fill-amber-500/30" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Yıldızlı Dosyalar ve Klasörler
            </h1>
            <p className="text-xs text-slate-400">
              Hızlı erişim için yıldız eklediğiniz önemli öğeleriniz
            </p>
          </div>
        </div>
      </div>

      {isEmpty && (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-slate-50/40 dark:bg-slate-900/30">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center mb-3">
            <Star className="w-7 h-7" />
          </div>
          <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
            {searchQuery ? 'Aramanızla eşleşen yıldızlı öğe yok' : 'Henüz yıldızlı öğeniz yok'}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            Önemli dosya veya klasörlerinizin üzerindeki yıldız simgesine tıklayarak buraya sabitleyebilirsiniz.
          </p>
        </div>
      )}

      {/* Folders */}
      {filteredFolders.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <span>Yıldızlı Klasörler</span>
            <span className="text-[11px] font-normal lowercase bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
              {filteredFolders.length}
            </span>
          </h2>

          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5'
                : 'space-y-2'
            }
          >
            {filteredFolders.map((folder) => (
              <FolderCard
                key={folder.id}
                folder={folder}
                viewMode={viewMode}
                onRename={(f) => setRenameTarget({ type: 'folder', id: f.id, name: f.name })}
                onMove={(f) =>
                  setMoveTarget({
                    type: 'folder',
                    id: f.id,
                    name: f.name,
                    parentId: f.parent_id,
                  })
                }
                onShare={(f) => setShareItemTarget({ type: 'folder', id: f.id, name: f.name })}
                onTrash={(f) => setTrashConfirm({ type: 'folder', id: f.id, name: f.name })}
                onToggleStar={(f) => handleToggleStar('folder', f)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Files */}
      {filteredFiles.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <span>Yıldızlı Dosyalar</span>
            <span className="text-[11px] font-normal lowercase bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
              {filteredFiles.length}
            </span>
          </h2>

          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5'
                : 'space-y-2'
            }
          >
            {filteredFiles.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                viewMode={viewMode}
                onPreview={(f) => setPreviewFile(f)}
                onDownload={(f) => handleDownload(f)}
                onRename={(f) => setRenameTarget({ type: 'file', id: f.id, name: f.name })}
                onMove={(f) =>
                  setMoveTarget({
                    type: 'file',
                    id: f.id,
                    name: f.name,
                    parentId: f.folder_id,
                  })
                }
                onShare={(f) => setShareItemTarget({ type: 'file', id: f.id, name: f.name })}
                onTrash={(f) => setTrashConfirm({ type: 'file', id: f.id, name: f.name })}
                onToggleStar={(f) => handleToggleStar('file', f)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Modals */}
      <FilePreviewModal
        file={previewFile}
        isOpen={previewFile !== null}
        onClose={() => setPreviewFile(null)}
        onDownload={(f) => handleDownload(f)}
      />

      {shareItemTarget && (
        <ShareModal
          isOpen={true}
          onClose={() => setShareItemTarget(null)}
          itemType={shareItemTarget.type}
          itemId={shareItemTarget.id}
          itemName={shareItemTarget.name}
        />
      )}

      {renameTarget && (
        <RenameModal
          isOpen={true}
          onClose={() => {
            setRenameTarget(null);
            router.refresh();
          }}
          itemType={renameTarget.type}
          itemId={renameTarget.id}
          currentName={renameTarget.name}
        />
      )}

      {moveTarget && (
        <MoveModal
          isOpen={true}
          onClose={() => {
            setMoveTarget(null);
            router.refresh();
          }}
          itemType={moveTarget.type}
          itemId={moveTarget.id}
          itemName={moveTarget.name}
          userId={userId}
          currentParentId={moveTarget.parentId}
        />
      )}

      <ConfirmModal
        isOpen={trashConfirm !== null}
        onClose={() => setTrashConfirm(null)}
        onConfirm={handleConfirmTrash}
        loading={trashLoading}
        title={trashConfirm?.type === 'folder' ? 'Klasörü Çöp Kutusuna Gönder' : 'Dosyayı Çöp Kutusuna Gönder'}
        description={`"${trashConfirm?.name}" öğesini çöp kutusuna taşımak istediğinizden emin misiniz?`}
        confirmText="Çöp Kutusuna Gönder"
        isDestructive={true}
      />
    </div>
  );
}
