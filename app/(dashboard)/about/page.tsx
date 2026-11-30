import React from 'react';
import { Info, Database, Cloud, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Title */}
      <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-500 flex items-center justify-center">
            <Info className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Mini Drive Hakkında
            </h1>
            <p className="text-xs text-slate-400">
              BTÖ-303 Ara Uygulama 6 — Mimari ve Bulut Depolama Seçimi
            </p>
          </div>
        </div>
      </div>

      {/* Supabase Storage Seçim Nedeni (Yönergede İstenen 2 Cümlelik Zorunlu Açıklama) */}
      <div className="p-6 rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20">
        <div className="flex items-center gap-2 mb-3">
          <Cloud className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-sm font-bold text-blue-900 dark:text-blue-300">
            Neden Supabase Storage?
          </h2>
        </div>
        <blockquote className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium leading-relaxed italic border-l-4 border-blue-500 pl-4 py-1">
          &quot;Vercel sunucusuz (serverless) çalışma ortamı yerel disk üzerinde kalıcı dosya saklamaya izin vermediği için, dosyaların dağıtık ve kalıcı olarak korunması amacıyla harici bir bulut nesne depolama servisi zorunludur. Supabase Storage, PostgreSQL veritabanımız ile entegre Row Level Security (RLS) güvenlik politikalarını, doğrudan kısa süreli imzalı bağlantıları (signed URL) ve yüksek ölçeklenebilirliği tek bir ekosistemde sunarak en güvenli ve kesintisiz Vercel uyumluluğunu sağlar.&quot;
        </blockquote>
      </div>

      {/* Architecture Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
          <div className="flex items-center gap-2 mb-2 text-slate-800 dark:text-slate-200 font-semibold text-sm">
            <Database className="w-4 h-4 text-indigo-500" />
            <span>Veritabanı & Güvenlik</span>
          </div>
          <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2 mt-3">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Supabase PostgreSQL & Row Level Security (RLS)</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Gerçek dosya içeriği (Magic Bytes) MIME türü denetimi</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Path traversal ve dosya adı sanitizasyonu</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>20 MB kullanıcı kotası ve 3 MB dosya sınırı denetimi</span>
            </li>
          </ul>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
          <div className="flex items-center gap-2 mb-2 text-slate-800 dark:text-slate-200 font-semibold text-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Kullanıcı & Paylaşım Mimarisi</span>
          </div>
          <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2 mt-3">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Görüntüleyici ve Düzenleyici rol tabanlı yetkilendirme</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Alt klasörlere ve dosyalara otomatik miras yetki aktarımı</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Geri yüklenebilir çöp kutusu (Trash Bin)</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Döngüsel klasör taşımalarını engelleyen hiyerarşi koruması</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
