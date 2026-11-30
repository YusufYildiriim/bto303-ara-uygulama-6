'use client';

import React, { useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  MoreVertical,
  Star,
  Eye,
  Download,
  Share2,
  Edit2,
  FolderInput,
  Trash2,
  Users,
} from 'lucide-react';
import { FileItem } from '@/lib/types/database';
import { formatBytes } from '@/lib/utils/security';

interface FileCardProps {
  file: FileItem;
  viewMode: 'grid' | 'list';
  onPreview: (file: FileItem) => void;
  onDownload: (file: FileItem) => void;
  onRename: (file: FileItem) => void;
  onMove: (file: FileItem) => void;
  onShare: (file: FileItem) => void;
  onTrash: (file: FileItem) => void;
  onToggleStar?: (file: FileItem) => void;
  isSharedView?: boolean;
}

export function FileCard({
  file,
  viewMode,
  onPreview,
  onDownload,
  onRename,
  onMove,
  onShare,
  onTrash,
  onToggleStar,
  isSharedView,
}: FileCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const isImage = file.mime_type.startsWith('image/');
  const isPdf = file.mime_type === 'application/pdf';

  const canEdit = file.permission === 'owner' || file.permission === 'editor' || !file.permission;
  const canDelete = file.permission === 'owner' || !file.permission;
  const canShare = file.permission === 'owner' || !file.permission;

  const formattedDate = new Date(file.created_at).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  if (viewMode === 'list') {
    return (
      <div className="group relative flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all">
        <div
          onClick={() => onPreview(file)}
          className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
        >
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
            <p className="font-medium text-sm text-slate-800 dark:text-slate-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
              {file.name}
            </p>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span>{formatBytes(file.size)}</span>
              <span>•</span>
              <span>{formattedDate}</span>
              {isSharedView && file.permission && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-blue-500 font-medium">
                    <Users className="w-3 h-3" />
                    {file.permission === 'editor' ? 'Düzenleyici' : 'Görüntüleyici'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1">
          {onToggleStar && (
            <button
              onClick={() => onToggleStar(file)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Star
                className={`w-4 h-4 ${file.is_starred ? 'fill-amber-400 text-amber-400' : ''}`}
              />
            </button>
          )}

          <button
            onClick={() => onDownload(file)}
            title="İndir"
            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>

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
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onPreview(file);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Eye className="w-4 h-4 text-emerald-500" />
                    <span>Önizle</span>
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onDownload(file);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Download className="w-4 h-4 text-blue-500" />
                    <span>İndir</span>
                  </button>
                  {canShare && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onShare(file);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Share2 className="w-4 h-4 text-indigo-500" />
                      <span>Paylaş</span>
                    </button>
                  )}
                  {canEdit && (
                    <>
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          onRename(file);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Edit2 className="w-4 h-4 text-slate-500" />
                        <span>Yeniden Adlandır</span>
                      </button>
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          onMove(file);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <FolderInput className="w-4 h-4 text-amber-500" />
                        <span>Taşı</span>
                      </button>
                    </>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onTrash(file);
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
    <div className="group relative p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:shadow-md hover:border-blue-200 dark:hover:border-blue-900/60 transition-all flex flex-col justify-between">
      {/* Thumbnail / Header */}
      <div
        onClick={() => onPreview(file)}
        className="w-full h-32 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center overflow-hidden mb-3 cursor-pointer relative group/thumb"
      >
        {isImage ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-emerald-500">
            <ImageIcon className="w-12 h-12 stroke-[1.5]" />
            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 mt-1">
              Görsel
            </span>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-red-500">
            <FileText className="w-12 h-12 stroke-[1.5]" />
            <span className="text-[11px] font-medium text-red-600 dark:text-red-400 mt-1">
              PDF Belgesi
            </span>
          </div>
        )}

        {/* Hover quick preview button */}
        <div className="absolute inset-0 bg-black/30 backdrop-blur-xs opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white text-xs font-medium">
          <Eye className="w-4 h-4" />
          <span>Önizle</span>
        </div>
      </div>

      {/* Meta info & menu */}
      <div className="flex items-start justify-between gap-2">
        <div
          onClick={() => onPreview(file)}
          className="min-w-0 flex-1 cursor-pointer"
        >
          <p className="font-semibold text-xs text-slate-800 dark:text-slate-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
            {file.name}
          </p>
          <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
            <span>{formatBytes(file.size)}</span>
            <span>•</span>
            <span>{formattedDate}</span>
          </div>
        </div>

        <div className="flex items-center">
          {onToggleStar && (
            <button
              onClick={() => onToggleStar(file)}
              className="p-1 rounded-md text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Star
                className={`w-3.5 h-3.5 ${file.is_starred ? 'fill-amber-400 text-amber-400' : ''}`}
              />
            </button>
          )}

          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 bottom-full mb-1 w-44 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-40 py-1.5 text-xs">
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onPreview(file);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Eye className="w-4 h-4 text-emerald-500" />
                    <span>Önizle</span>
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onDownload(file);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Download className="w-4 h-4 text-blue-500" />
                    <span>İndir</span>
                  </button>
                  {canShare && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onShare(file);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Share2 className="w-4 h-4 text-indigo-500" />
                      <span>Paylaş</span>
                    </button>
                  )}
                  {canEdit && (
                    <>
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          onRename(file);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Edit2 className="w-4 h-4 text-slate-500" />
                        <span>Yeniden Adlandır</span>
                      </button>
                      <button
                        onClick={() => {
                          setMenuOpen(false);
                          onMove(file);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <FolderInput className="w-4 h-4 text-amber-500" />
                        <span>Taşı</span>
                      </button>
                    </>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onTrash(file);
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
    </div>
  );
}
