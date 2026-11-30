'use client';

import React, { useEffect, useState } from 'react';
import { X, Download, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import { FileItem } from '@/lib/types/database';
import { getFileSignedUrl } from '@/lib/actions/files';
import { formatBytes } from '@/lib/utils/security';
import { toast } from 'sonner';

interface FilePreviewModalProps {
  file: FileItem | null;
  isOpen: boolean;
  onClose: () => void;
  onDownload: (file: FileItem) => void;
}

export function FilePreviewModal({
  file,
  isOpen,
  onClose,
  onDownload,
}: FilePreviewModalProps) {
  const [loading, setLoading] = useState(false);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !file) {
      setSignedUrl(null);
      setError(null);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);

    getFileSignedUrl(file.id, false).then((res) => {
      if (!isMounted) return;
      setLoading(false);
      if (res.success && res.data?.signedUrl) {
        setSignedUrl(res.data.signedUrl);
      } else {
        setError(res.error || 'Dosya önizleme bağlantısı alınamadı.');
      }
    });

    return () => {
      isMounted = false;
    };
  }, [isOpen, file]);

  if (!isOpen || !file) return null;

  const isImage = file.mime_type.startsWith('image/');
  const isPdf = file.mime_type === 'application/pdf';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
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
              <h3 className="font-semibold text-slate-800 dark:text-slate-100 text-sm truncate max-w-md">
                {file.name}
              </h3>
              <p className="text-xs text-slate-400">
                {formatBytes(file.size)} • {file.mime_type}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onDownload(file)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 font-medium text-xs transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>İndir</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 min-h-[400px] max-h-[70vh] bg-slate-50 dark:bg-slate-950/50 p-4 flex items-center justify-center overflow-auto">
          {loading && (
            <div className="flex flex-col items-center gap-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              <p className="text-xs">Güvenli önizleme yükleniyor...</p>
            </div>
          )}

          {!loading && error && (
            <div className="text-center p-6 text-red-500 max-w-md">
              <p className="text-sm font-medium">{error}</p>
              <p className="text-xs text-slate-400 mt-2">
                Önizleme oluşturulamadıysa dosyayı doğrudan indirebilirsiniz.
              </p>
            </div>
          )}

          {!loading && signedUrl && isImage && (
            <div className="relative max-w-full max-h-full flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={signedUrl}
                alt={file.name}
                className="max-h-[65vh] max-w-full object-contain rounded-lg shadow-sm"
              />
            </div>
          )}

          {!loading && signedUrl && isPdf && (
            <iframe
              src={`${signedUrl}#toolbar=1`}
              title={file.name}
              className="w-full h-[65vh] rounded-lg border border-slate-200 dark:border-slate-800 bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
}
