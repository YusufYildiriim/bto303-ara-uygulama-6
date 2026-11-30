'use client';

import React, { useState, useEffect } from 'react';
import { X, FolderInput, Folder, HardDrive, Loader2 } from 'lucide-react';
import { moveFolder, getAllUserFolders } from '@/lib/actions/folders';
import { moveFile } from '@/lib/actions/files';
import { ItemType } from '@/lib/types/database';
import { toast } from 'sonner';

interface MoveModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemType: ItemType;
  itemId: string;
  itemName: string;
  userId: string;
  currentParentId?: string | null;
}

export function MoveModal({
  isOpen,
  onClose,
  itemType,
  itemId,
  itemName,
  userId,
  currentParentId,
}: MoveModalProps) {
  const [folders, setFolders] = useState<Array<{ id: string; name: string; parent_id: string | null }>>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    setFetching(true);
    getAllUserFolders(userId).then((list) => {
      setFolders(list);
      setFetching(false);
      setSelectedFolderId(currentParentId || null);
    });
  }, [isOpen, userId, currentParentId]);

  if (!isOpen) return null;

  const handleMove = async () => {
    if (itemType === 'folder' && selectedFolderId === itemId) {
      toast.error('Bir klasör kendi içine taşınamaz.');
      return;
    }

    setLoading(true);
    let res;
    if (itemType === 'folder') {
      res = await moveFolder(itemId, selectedFolderId);
    } else {
      res = await moveFile(itemId, selectedFolderId);
    }
    setLoading(false);

    if (res.success) {
      toast.success(res.message);
      onClose();
    } else {
      toast.error(res.error);
    }
  };

  // Find disabled folders (itself and descendants if itemType === 'folder')
  const getDisabledFolderIds = (): Set<string> => {
    const disabled = new Set<string>();
    if (itemType !== 'folder') return disabled;

    disabled.add(itemId);
    let added = true;
    while (added) {
      added = false;
      for (const f of folders) {
        if (f.parent_id && disabled.has(f.parent_id) && !disabled.has(f.id)) {
          disabled.add(f.id);
          added = true;
        }
      }
    }
    return disabled;
  };

  const disabledIds = getDisabledFolderIds();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 flex items-center justify-center">
              <FolderInput className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                Taşı: {itemName}
              </h3>
              <p className="text-xs text-slate-400">Hedef klasörü seçiniz</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Folder List */}
        <div className="flex-1 overflow-y-auto space-y-1.5 py-2 my-2 border-y border-slate-100 dark:border-slate-800">
          {fetching ? (
            <div className="flex items-center justify-center py-8 text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              <span className="text-xs">Klasörler yükleniyor...</span>
            </div>
          ) : (
            <>
              {/* Ana Dizin (Root) Option */}
              <button
                onClick={() => setSelectedFolderId(null)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                  selectedFolderId === null
                    ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <HardDrive className="w-4 h-4 text-blue-500" />
                <span>Ana Dizin (En Üst Seviye)</span>
              </button>

              {folders.map((f) => {
                const isDisabled = disabledIds.has(f.id);
                const isSelected = selectedFolderId === f.id;

                return (
                  <button
                    key={f.id}
                    disabled={isDisabled}
                    onClick={() => setSelectedFolderId(f.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                      isDisabled
                        ? 'opacity-40 cursor-not-allowed bg-slate-50 dark:bg-slate-800/40 text-slate-400'
                        : isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Folder className="w-4 h-4 text-amber-500" />
                    <span className="truncate">{f.name}</span>
                    {isDisabled && (
                      <span className="ml-auto text-[10px] text-slate-400">
                        (Geçersiz Hedef)
                      </span>
                    )}
                  </button>
                );
              })}
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            İptal
          </button>
          <button
            onClick={handleMove}
            disabled={loading || fetching}
            className="px-4 py-2 rounded-xl text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Buraya Taşı</span>
          </button>
        </div>
      </div>
    </div>
  );
}
