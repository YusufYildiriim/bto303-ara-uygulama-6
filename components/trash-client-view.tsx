'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Trash2,
  RotateCcw,
  AlertTriangle,
  Folder,
  FileText,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react';
import { FolderItem, FileItem } from '@/lib/types/database';
import {
  restoreFile,
  restoreFolder,
  permanentDeleteFile,
  permanentDeleteFolder,
  emptyTrash,
} from '@/lib/actions/trash';
import { ConfirmModal } from './modals/confirm-modal';
import { formatBytes } from '@/lib/utils/security';
import { toast } from 'sonner';

interface TrashClientViewProps {
  folders: FolderItem[];
  files: FileItem[];
}

export function TrashClientView({ folders, files }: TrashClientViewProps) {
  const router = useRouter();

  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [emptyLoading, setEmptyLoading] = useState(false);

  const [confirmPermanentDelete, setConfirmPermanentDelete] = useState<{
    type: 'folder' | 'file';
    id: string;
    name: string;
  } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Restore handlers
  const handleRestoreFile = async (id: string) => {
    const res = await restoreFile(id);
    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  const handleRestoreFolder = async (id: string) => {
    const res = await restoreFolder(id);
    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  // Permanent delete
  const handleConfirmDelete = async () => {
    if (!confirmPermanentDelete) return;
    setDeleteLoading(true);

    let res;
    if (confirmPermanentDelete.type === 'folder') {
      res = await permanentDeleteFolder(confirmPermanentDelete.id);
    } else {
      res = await permanentDeleteFile(confirmPermanentDelete.id);
    }

    setDeleteLoading(false);
    if (res.success) {
      toast.success(res.message);
      setConfirmPermanentDelete(null);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  // Empty trash
  const handleEmptyTrash = async () => {
    setEmptyLoading(true);
    const res = await emptyTrash();
    setEmptyLoading(false);

    if (res.success) {
      toast.success(res.message);
      setConfirmEmpty(false);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  const isEmpty = folders.length === 0 && files.length === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-500 flex items-center justify-center">
            <Trash2 className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Çöp Kutusu
            </h1>
            <p className="text-xs text-slate-400">
              Silinen öğeler burada saklanır ve dilediğiniz zaman geri yüklenebilir
            </p>
          </div>
        </div>

        {!isEmpty && (
          <button
            onClick={() => setConfirmEmpty(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Çöp Kutusunu Boşalt</span>
          </button>
        )}
      </div>

      {isEmpty && (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-slate-50/40 dark:bg-slate-900/30">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
            <Trash2 className="w-7 h-7" />
          </div>
          <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
            Çöp kutusu boş
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mt-1">
            Sildiğiniz dosya ve klasörler kalıcı olarak kaldırılana kadar burada güvenle saklanır.
          </p>
        </div>
      )}

      {/* Trashed Folders */}
      {folders.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <span>Silinen Klasörler</span>
            <span className="text-[11px] font-normal lowercase bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
              {folders.length}
            </span>
          </h2>

          <div className="space-y-2">
            {folders.map((folder) => {
              const trashedDate = folder.trashed_at
                ? new Date(folder.trashed_at).toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Bilinmiyor';

              return (
                <div
                  key={folder.id}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center shrink-0">
                      <Folder className="w-5 h-5 fill-amber-500/20" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-slate-800 dark:text-slate-100 truncate">
                        {folder.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        Silinme Tarihi: {trashedDate}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleRestoreFolder(folder.id)}
                      title="Geri Yükle"
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 font-medium text-xs transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Geri Yükle</span>
                    </button>
                    <button
                      onClick={() =>
                        setConfirmPermanentDelete({
                          type: 'folder',
                          id: folder.id,
                          name: folder.name,
                        })
                      }
                      title="Kalıcı Olarak Sil"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Trashed Files */}
      {files.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <span>Silinen Dosyalar</span>
            <span className="text-[11px] font-normal lowercase bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
              {files.length}
            </span>
          </h2>

          <div className="space-y-2">
            {files.map((file) => {
              const isPdf = file.mime_type === 'application/pdf';
              const trashedDate = file.trashed_at
                ? new Date(file.trashed_at).toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Bilinmiyor';

              return (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isPdf
                          ? 'bg-red-50 dark:bg-red-950/40 text-red-500'
                          : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500'
                      }`}
                    >
                      {isPdf ? (
                        <FileText className="w-5 h-5" />
                      ) : (
                        <ImageIcon className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-slate-800 dark:text-slate-100 truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatBytes(file.size)} • Silinme: {trashedDate}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleRestoreFile(file.id)}
                      title="Geri Yükle"
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 font-medium text-xs transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Geri Yükle</span>
                    </button>
                    <button
                      onClick={() =>
                        setConfirmPermanentDelete({
                          type: 'file',
                          id: file.id,
                          name: file.name,
                        })
                      }
                      title="Kalıcı Olarak Sil"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Confirm Empty Modal */}
      <ConfirmModal
        isOpen={confirmEmpty}
        onClose={() => setConfirmEmpty(false)}
        onConfirm={handleEmptyTrash}
        loading={emptyLoading}
        title="Çöp Kutusunu Boşalt"
        description="Çöp kutusundaki tüm dosya ve klasörler kalıcı olarak silinecektir. Bu işlem geri alınamaz ve depolama kotanız serbest kalacaktır. Onaylıyor musunuz?"
        confirmText="Evet, Tamamen Boşalt"
        isDestructive={true}
      />

      {/* Confirm Single Delete Modal */}
      <ConfirmModal
        isOpen={confirmPermanentDelete !== null}
        onClose={() => setConfirmPermanentDelete(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        title={
          confirmPermanentDelete?.type === 'folder'
            ? 'Klasörü Kalıcı Olarak Sil'
            : 'Dosyayı Kalıcı Olarak Sil'
        }
        description={`"${confirmPermanentDelete?.name}" kalıcı olarak silinecek ve geri alınamayacaktır. Onaylıyor musunuz?`}
        confirmText="Kalıcı Olarak Sil"
        isDestructive={true}
      />
    </div>
  );
}
