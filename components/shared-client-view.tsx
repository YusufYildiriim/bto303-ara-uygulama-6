'use client';

import React, { useState, useMemo } from 'react';
import { Users, Folder, FileText, Download, Eye, AlertCircle } from 'lucide-react';
import { FolderItem, FileItem } from '@/lib/types/database';
import { FolderCard } from './folder-card';
import { FileCard } from './file-card';
import { FilePreviewModal } from './modals/file-preview-modal';
import { RenameModal } from './modals/rename-modal';
import { MoveModal } from './modals/move-modal';
import { getFileSignedUrl } from '@/lib/actions/files';
import { useDriveUI } from './drive-ui-context';
import { toast } from 'sonner';

interface SharedClientViewProps {
  folders: FolderItem[];
  files: FileItem[];
  userId: string;
  userEmail: string;
}

export function SharedClientView({
  folders,
  files,
  userId,
  userEmail,
}: SharedClientViewProps) {
  const { searchQuery, selectedFilter, viewMode } = useDriveUI();

  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [renameTarget, setRenameTarget] = useState<{
    type: 'file' | 'folder';
    id: string;
    name: string;
  } | null>(null);

  const [moveTarget, setMoveTarget] = useState<{
    type: 'file' | 'folder';
    id: string;
    name: string;
    parentId?: string | null;
  } | null>(null);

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

  const isEmpty = filteredFolders.length === 0 && filteredFiles.length === 0;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-500 flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Benimle Paylaşılanlar
            </h1>
            <p className="text-xs text-slate-400">
              Diğer kullanıcılar tarafından sizinle paylaşılan dosya ve klasörler
            </p>
          </div>
        </div>
      </div>

      {isEmpty && (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-slate-50/40 dark:bg-slate-900/30">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-500 flex items-center justify-center mb-3">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
            {searchQuery ? 'Aramanızla eşleşen paylaşılan öğe yok' : 'Henüz sizinle paylaşılan öğe yok'}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            Başka kullanıcılar e-posta adresiniz ({userEmail}) üzerinden dosya veya klasör paylaştığında burada listelenir.
          </p>
        </div>
      )}

      {/* Shared Folders */}
      {filteredFolders.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <span>Paylaşılan Klasörler</span>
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
                isSharedView={true}
                onRename={(f) => setRenameTarget({ type: 'folder', id: f.id, name: f.name })}
                onMove={(f) =>
                  setMoveTarget({
                    type: 'folder',
                    id: f.id,
                    name: f.name,
                    parentId: f.parent_id,
                  })
                }
                onShare={() => {}}
                onTrash={() => toast.error('Paylaşılan klasörü silemezsiniz (yalnızca sahibi silebilir).')}
              />
            ))}
          </div>
        </section>
      )}

      {/* Shared Files */}
      {filteredFiles.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <span>Paylaşılan Dosyalar</span>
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
                isSharedView={true}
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
                onShare={() => {}}
                onTrash={() => toast.error('Paylaşılan dosyayı silemezsiniz (yalnızca sahibi silebilir).')}
              />
            ))}
          </div>
        </section>
      )}

      <FilePreviewModal
        file={previewFile}
        isOpen={previewFile !== null}
        onClose={() => setPreviewFile(null)}
        onDownload={(f) => handleDownload(f)}
      />

      {renameTarget && (
        <RenameModal
          isOpen={true}
          onClose={() => setRenameTarget(null)}
          itemType={renameTarget.type}
          itemId={renameTarget.id}
          currentName={renameTarget.name}
        />
      )}

      {moveTarget && (
        <MoveModal
          isOpen={true}
          onClose={() => setMoveTarget(null)}
          itemType={moveTarget.type}
          itemId={moveTarget.id}
          itemName={moveTarget.name}
          userId={userId}
          currentParentId={moveTarget.parentId}
        />
      )}
    </div>
  );
}
