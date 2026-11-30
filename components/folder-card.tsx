'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Folder,
  MoreVertical,
  Star,
  Share2,
  Edit2,
  FolderInput,
  Trash2,
  Users,
} from 'lucide-react';
import { FolderItem } from '@/lib/types/database';

interface FolderCardProps {
  folder: FolderItem;
  viewMode: 'grid' | 'list';
  onRename: (folder: FolderItem) => void;
  onMove: (folder: FolderItem) => void;
  onShare: (folder: FolderItem) => void;
  onTrash: (folder: FolderItem) => void;
  onToggleStar?: (folder: FolderItem) => void;
  isSharedView?: boolean;
}

export function FolderCard({
  folder,
  viewMode,
  onRename,
  onMove,
  onShare,
  onTrash,
  onToggleStar,
  isSharedView,
}: FolderCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const canEdit = folder.permission === 'owner' || folder.permission === 'editor' || !folder.permission;
  const canDelete = folder.permission === 'owner' || !folder.permission;
  const canShare = folder.permission === 'owner' || !folder.permission;

  if (viewMode === 'list') {
    return (
      <div className="group relative flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all">
        <Link
          href={`/folder/${folder.id}`}
          className="flex items-center gap-3 flex-1 min-w-0"
        >
          <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center shrink-0">
            <Folder className="w-5 h-5 fill-amber-500/20" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-sm text-slate-800 dark:text-slate-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
              {folder.name}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Klasör</span>
              {isSharedView && folder.permission && (
                <span className="inline-flex items-center gap-1 text-blue-500 font-medium">
                  <Users className="w-3 h-3" />
                  {folder.permission === 'editor' ? 'Düzenleyici' : 'Görüntüleyici'}
                </span>
              )}
            </div>
          </div>
        </Link>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {onToggleStar && (
            <button
              onClick={() => onToggleStar(folder)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Star
                className={`w-4 h-4 ${folder.is_starred ? 'fill-amber-400 text-amber-400' : ''}`}
              />
            </button>
          )}

          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 top-full mt-1 w-44 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-40 py-1.5 text-xs">
                  {canShare && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onShare(folder);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Share2 className="w-4 h-4 text-blue-500" />
                      <span>Paylaş</span>
                    </button>
                  )}
                  {canEdit && (
                    <>
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          onRename(folder);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Edit2 className="w-4 h-4 text-slate-500" />
                        <span>Yeniden Adlandır</span>
                      </button>
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          onMove(folder);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <FolderInput className="w-4 h-4 text-indigo-500" />
                        <span>Taşı</span>
                      </button>
                    </>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onTrash(folder);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Çöp Kutusuna Gönder</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Grid view
  return (
    <div className="group relative p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:shadow-md hover:border-blue-200 dark:hover:border-blue-900/60 transition-all flex flex-col justify-between">
      <div className="flex items-start justify-between mb-3">
        <Link href={`/folder/${folder.id}`} className="block">
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Folder className="w-7 h-7 fill-amber-500/20" />
          </div>
        </Link>
        <div className="flex items-center gap-1">
          {onToggleStar && (
            <button
              onClick={() => onToggleStar(folder)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Star
                className={`w-4 h-4 ${folder.is_starred ? 'fill-amber-400 text-amber-400' : ''}`}
              />
            </button>
          )}

          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 top-full mt-1 w-44 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-40 py-1.5 text-xs">
                  {canShare && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onShare(folder);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Share2 className="w-4 h-4 text-blue-500" />
                      <span>Paylaş</span>
                    </button>
                  )}
                  {canEdit && (
                    <>
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          onRename(folder);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Edit2 className="w-4 h-4 text-slate-500" />
                        <span>Yeniden Adlandır</span>
                      </button>
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          onMove(folder);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <FolderInput className="w-4 h-4 text-indigo-500" />
                        <span>Taşı</span>
                      </button>
                    </>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onTrash(folder);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Çöp Kutusuna Gönder</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <Link href={`/folder/${folder.id}`} className="block">
        <p className="font-semibold text-sm text-slate-800 dark:text-slate-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
          {folder.name}
        </p>
        <div className="flex items-center justify-between text-xs text-slate-400 mt-1">
          <span>Klasör</span>
          {isSharedView && folder.permission && (
            <span className="text-blue-500 font-medium text-[11px]">
              {folder.permission === 'editor' ? 'Düzenleyici' : 'Görüntüleyici'}
            </span>
          )}
        </div>
      </Link>
    </div>
  );
}
