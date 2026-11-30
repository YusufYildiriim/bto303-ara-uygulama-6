'use client';

import React, { useRef, useState } from 'react';
import { UploadCloud, FileUp, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface UploadDropzoneProps {
  folderId?: string | null;
  onUploadComplete?: () => void;
  className?: string;
}

export function UploadDropzone({
  folderId = null,
  onUploadComplete,
  className = '',
}: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentFileName, setCurrentFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await processFiles(Array.from(e.target.files));
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const processFiles = async (files: File[]) => {
    setUploading(true);
    let successCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setCurrentFileName(file.name);
      setUploadProgress(Math.round(((i + 0.3) / files.length) * 100));

      const formData = new FormData();
      formData.append('file', file);
      if (folderId) {
        formData.append('folderId', folderId);
      }

      try {
        const response = await fetch('/api/files/upload', {
          method: 'POST',
          body: formData,
        });

        const data = await response.json();

        if (response.ok && data.success) {
          successCount++;
        } else {
          toast.error(`${file.name}: ${data.error || 'Yüklenemedi'}`);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Bağlantı hatası';
        toast.error(`${file.name} yüklenirken ağ hatası oluştu: ${msg}`);
      }

      setUploadProgress(Math.round(((i + 1) / files.length) * 100));
    }

    setUploading(false);
    setUploadProgress(0);
    setCurrentFileName('');

    if (successCount > 0) {
      toast.success(`${successCount} dosya başarıyla yüklendi!`);
      if (onUploadComplete) {
        onUploadComplete();
      }
    }
  };

  return (
    <div className={className}>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
        onChange={handleFileInputChange}
        className="hidden"
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !uploading && fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer select-none ${
          isDragging
            ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30 scale-[1.01]'
            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white/40 dark:bg-slate-900/40'
        }`}
      >
        {uploading ? (
          <div className="py-2 space-y-3">
            <div className="flex items-center justify-center gap-2 text-blue-600 dark:text-blue-400">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-xs font-semibold">
                Yükleniyor: {currentFileName}
              </span>
            </div>
            {/* Progress bar */}
            <div className="w-full max-w-xs mx-auto bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
              <div
                className="bg-blue-600 h-full transition-all duration-300 rounded-full"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <span className="text-[11px] text-slate-400">%{uploadProgress}</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Dosyaları buraya sürükleyin veya{' '}
                <span className="text-blue-600 dark:text-blue-400 underline">gözatın</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                JPG, PNG, WEBP veya PDF • Dosya başına maksimum 3 MB
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
