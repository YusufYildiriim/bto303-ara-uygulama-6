import React from 'react';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Database, FileText, Image as ImageIcon, Download, Lock } from 'lucide-react';
import { formatBytes } from '@/lib/utils/security';

interface PublicLinkPageProps {
  params: Promise<{
    token: string;
  }>;
}

export default async function PublicLinkPage({ params }: PublicLinkPageProps) {
  const { token } = await params;
  const supabase = await createClient();

  const { data: link } = await supabase
    .from('public_links')
    .select(`
      id,
      item_type,
      file_id,
      folder_id,
      is_active,
      file:files (
        id,
        name,
        size,
        mime_type,
        storage_path
      ),
      folder:folders (
        id,
        name
      )
    `)
    .eq('share_token', token)
    .single();

  if (!link || !link.is_active) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-md w-full text-center p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
            Bağlantı Kullanılamıyor
          </h2>
          <p className="text-xs text-slate-400 mt-2">
            Bu genel paylaşım bağlantısı kapatılmış veya artık mevcut değil.
          </p>
        </div>
      </div>
    );
  }

  const file = link.file as unknown as {
    id: string;
    name: string;
    size: number;
    mime_type: string;
    storage_path: string;
  } | null;

  let signedUrl: string | null = null;
  if (file) {
    const { data: signed } = await supabase.storage
      .from('mini_drive_files')
      .createSignedUrl(file.storage_path, 3600, { download: file.name });
    signedUrl = signed?.signedUrl || null;
  }

  const isPdf = file?.mime_type === 'application/pdf';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-500 flex items-center justify-center mx-auto mb-4">
          <Database className="w-6 h-6" />
        </div>

        <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
          Genel Paylaşım Bağlantısı (Salt Okunur)
        </span>

        {file ? (
          <div className="mt-4 space-y-4">
            <div
              className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${
                isPdf
                  ? 'bg-red-50 dark:bg-red-950/40 text-red-500'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500'
              }`}
            >
              {isPdf ? <FileText className="w-8 h-8" /> : <ImageIcon className="w-8 h-8" />}
            </div>

            <div>
              <h2 className="font-bold text-base text-slate-800 dark:text-slate-100 truncate">
                {file.name}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {formatBytes(file.size)} • {file.mime_type}
              </p>
            </div>

            {signedUrl && (
              <a
                href={signedUrl}
                download={file.name}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Dosyayı İndir</span>
              </a>
            )}
          </div>
        ) : (
          <div className="mt-4">
            <h2 className="font-bold text-base text-slate-800 dark:text-slate-100">
              Klasör Paylaşımı
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Bu klasör içeriğine tam erişim için Mini Drive hesabı ile giriş yapmanız önerilir.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
