'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Folder,
  FileText,
  Search,
  Plus,
  FolderPlus,
  UploadCloud,
  ChevronDown,
  Star,
  Info,
} from 'lucide-react';
import { FolderItem, FileItem, ItemType, BreadcrumbStep } from '@/lib/types/database';
import { FolderCard } from './folder-card';
import { FileCard } from './file-card';
import { Breadcrumbs } from './breadcrumbs';
import { UploadDropzone } from './upload-dropzone';
import { NewFolderModal } from './modals/new-folder-modal';
import { FilePreviewModal } from './modals/file-preview-modal';
import { ShareModal } from './modals/share-modal';
import { RenameModal } from './modals/rename-modal';
import { MoveModal } from './modals/move-modal';
import { ConfirmModal } from './modals/confirm-modal';
import { trashFolder } from '@/lib/actions/folders';
import { trashFile, toggleStarItem, getFileSignedUrl } from '@/lib/actions/files';
import { useDriveUI } from './drive-ui-context';
import { toast } from 'sonner';

interface DriveClientViewProps {
  initialFolders: FolderItem[];
  initialFiles: FileItem[];
  currentFolderId?: string | null;
  breadcrumbs: BreadcrumbStep[];
  userId: string;
  userEmail: string;
}

export function DriveClientView({
  initialFolders,
  initialFiles,
  currentFolderId = null,
  breadcrumbs,
  userId,
  userEmail,
}: DriveClientViewProps) {
  const router = useRouter();
  const { searchQuery, selectedFilter, viewMode } = useDriveUI();

  // Modals state
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);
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

  // Filter & Search folders and files
  const filteredFolders = useMemo(() => {
    return initialFolders.filter((folder) => {
      if (searchQuery.trim()) {
        return folder.name.toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    });
  }, [initialFolders, searchQuery]);

  const filteredFiles = useMemo(() => {
    return initialFiles.filter((file) => {
      // 1. Search Query
      if (searchQuery.trim() && !file.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      // 2. Type Filter
      if (selectedFilter === 'images' && !file.mime_type.startsWith('image/')) {
        return false;
      }
      if (selectedFilter === 'documents' && file.mime_type !== 'application/pdf') {
        return false;
      }
      return true;
    });
  }, [initialFiles, searchQuery, selectedFilter]);

  // Star Toggle
  const handleToggleStar = async (type: ItemType, item: FolderItem | FileItem) => {
    const res = await toggleStarItem(type, item.id);
    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  // Download Handler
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

  // Trash Confirm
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
      {/* Top Header: Breadcrumbs & Quick New Folder button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800/80">
        <Breadcrumbs steps={breadcrumbs} />

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsNewFolderOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5 text-blue-500" />
            <span>Yeni Klasör</span>
          </button>
        </div>
      </div>

      {/* Upload Dropzone */}
      <UploadDropzone
        folderId={currentFolderId}
        onUploadComplete={() => router.refresh()}
      />

      {/* Empty State */}
      {isEmpty && (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-slate-50/40 dark:bg-slate-900/30">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-500 flex items-center justify-center mb-4">
            <Folder className="w-8 h-8 fill-blue-500/10" />
          </div>
          <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-base">
            {searchQuery ? 'Aramanızla eşleşen öğe bulunamadı' : 'Bu klasör boş'}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1.5">
            {searchQuery
              ? `"${searchQuery}" için sonuç bulunamadı. Filtreleri veya arama terimini değiştirmeyi deneyin.`
              : 'Yukarıdaki alana dosya sürükleyip bırakabilir veya "Yeni Klasör" oluşturabilirsiniz.'}
          </p>
        </div>
      )}

      {/* Folders Section */}
      {filteredFolders.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <span>Klasörler</span>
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

      {/* Files Section */}
      {filteredFiles.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <span>Dosyalar</span>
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
      <NewFolderModal
        isOpen={isNewFolderOpen}
        onClose={() => {
          setIsNewFolderOpen(false);
          router.refresh();
        }}
        parentId={currentFolderId}
      />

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
        description={`"${trashConfirm?.name}" öğesini çöp kutusuna taşımak istediğinizden emin misiniz? Öğeyi dilediğiniz zaman çöp kutusundan geri yükleyebilirsiniz.`}
        confirmText="Çöp Kutusuna Gönder"
        isDestructive={true}
      />
    </div>
  );
}
