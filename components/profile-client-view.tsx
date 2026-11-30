'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Mail,
  Calendar,
  HardDrive,
  Trash2,
  Save,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { Profile } from '@/lib/types/database';
import { updateProfileName, deleteUserAccount } from '@/lib/actions/auth';
import { ConfirmModal } from './modals/confirm-modal';
import { formatBytes } from '@/lib/utils/security';
import { toast } from 'sonner';

interface ProfileClientViewProps {
  profile: Profile;
}

export function ProfileClientView({ profile }: ProfileClientViewProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name);
  const [saving, setSaving] = useState(false);

  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const usagePercent = Math.min(
    100,
    Math.round((profile.storage_used / (profile.storage_limit || 20971520)) * 100)
  );

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    setSaving(true);
    const res = await updateProfileName(fullName.trim());
    setSaving(false);

    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    const res = await deleteUserAccount();
    setDeleting(false);

    if (res.success) {
      toast.success(res.message);
      router.push('/login');
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  const formattedDate = new Date(profile.created_at).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Title */}
      <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-500 flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-800 dark:text-slate-100">
              Profil ve Hesap Ayarları
            </h1>
            <p className="text-xs text-slate-400">
              Hesap bilgilerinizi ve depolama kullanımınızı buradan yönetebilirsiniz
            </p>
          </div>
        </div>
      </div>

      {/* Storage Quota Card */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-blue-500" />
            <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
              Bulut Depolama Kotası (Maksimum 20 MB)
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
            %{usagePercent}
          </span>
        </div>

        <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden mb-2">
          <div
            className={`h-full transition-all duration-300 rounded-full ${
              usagePercent > 90
                ? 'bg-red-500'
                : usagePercent > 75
                ? 'bg-amber-500'
                : 'bg-blue-600'
            }`}
            style={{ width: `${Math.max(4, usagePercent)}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
          <span>Kullanılan: {formatBytes(profile.storage_used)}</span>
          <span>Toplam Kota: {formatBytes(profile.storage_limit)}</span>
        </div>
      </div>

      {/* Profile Info Form */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-xs">
        <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-4">
          Kişisel Bilgiler
        </h2>

        <form onSubmit={handleUpdateName} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              E-posta Adresi (Değiştirilemez)
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={profile.email}
                disabled
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Ad Soyad
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-blue-500 text-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Kayıt Tarihi
            </label>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 py-1">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>{formattedDate}</span>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving || fullName.trim() === profile.full_name}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-medium shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Değişiklikleri Kaydet</span>
            </button>
          </div>
        </form>
      </div>

      {/* Danger Zone: Delete Account */}
      <div className="p-5 rounded-2xl border border-red-200 dark:border-red-950/60 bg-red-50/40 dark:bg-red-950/20">
        <h2 className="text-xs font-bold text-red-700 dark:text-red-400 uppercase tracking-wider mb-2">
          Tehlikeli Bölge
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
          Hesabınızı sildiğinizde, depoladığınız tüm klasörler, dosyalar, paylaşımlar ve kota verileriniz Supabase veritabanı ve bulut depolama alanından kalıcı olarak silinir. Bu işlem geri alınamaz.
        </p>
        <button
          onClick={() => setConfirmDeleteAccount(true)}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-medium shadow-sm transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Hesabımı Kalıcı Olarak Sil</span>
        </button>
      </div>

      <ConfirmModal
        isOpen={confirmDeleteAccount}
        onClose={() => setConfirmDeleteAccount(false)}
        onConfirm={handleDeleteAccount}
        loading={deleting}
        title="Hesabı Kalıcı Olarak Sil"
        description="Hesabınızı ve buna bağlı olan tüm klasör, dosya ve depolama verilerini kalıcı olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz."
        confirmText="Evet, Hesabımı Sil"
        isDestructive={true}
      />
    </div>
  );
}
