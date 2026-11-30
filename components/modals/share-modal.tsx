'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Share2,
  UserPlus,
  Trash2,
  Copy,
  Check,
  Globe,
  Loader2,
  Lock,
} from 'lucide-react';
import {
  shareItem,
  getItemShares,
  updateSharePermission,
  revokeShare,
  createOrGetPublicLink,
  togglePublicLink,
} from '@/lib/actions/shares';
import { ItemType, ShareItem, SharePermission } from '@/lib/types/database';
import { toast } from 'sonner';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemType: ItemType;
  itemId: string;
  itemName: string;
}

export function ShareModal({
  isOpen,
  onClose,
  itemType,
  itemId,
  itemName,
}: ShareModalProps) {
  const [email, setEmail] = useState('');
  const [permission, setPermission] = useState<SharePermission>('viewer');
  const [shares, setShares] = useState<ShareItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [sharesLoading, setSharesLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [publicLink, setPublicLink] = useState<{ id: string; share_token: string; is_active: boolean } | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setSharesLoading(true);
    getItemShares(itemType, itemId).then((data) => {
      setShares(data);
      setSharesLoading(false);
    });

    createOrGetPublicLink(itemType, itemId).then((res) => {
      if (res.success && res.data) {
        setPublicLink(res.data);
      }
    });
  }, [isOpen, itemType, itemId]);

  if (!isOpen) return null;

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setLoading(true);
    const res = await shareItem(itemType, itemId, email, permission);
    setLoading(false);

    if (res.success) {
      toast.success(res.message);
      setEmail('');
      // Reload shares
      const updated = await getItemShares(itemType, itemId);
      setShares(updated);
    } else {
      toast.error(res.error);
    }
  };

  const handleUpdatePermission = async (shareId: string, newPerm: SharePermission) => {
    const res = await updateSharePermission(shareId, newPerm);
    if (res.success) {
      toast.success(res.message);
      setShares((prev) =>
        prev.map((s) => (s.id === shareId ? { ...s, permission: newPerm } : s))
      );
    } else {
      toast.error(res.error);
    }
  };

  const handleRevokeShare = async (shareId: string) => {
    const res = await revokeShare(shareId);
    if (res.success) {
      toast.success(res.message);
      setShares((prev) => prev.filter((s) => s.id !== shareId));
    } else {
      toast.error(res.error);
    }
  };

  const handleCopyLink = () => {
    if (!publicLink) return;
    const url = `${window.location.origin}/share/link/${publicLink.share_token}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success('Paylaşım bağlantısı panoya kopyalandı.');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTogglePublicLink = async () => {
    if (!publicLink) return;
    const nextState = !publicLink.is_active;
    const res = await togglePublicLink(publicLink.id, nextState);
    if (res.success) {
      toast.success(res.message);
      setPublicLink((prev) => (prev ? { ...prev, is_active: nextState } : null));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-500 flex items-center justify-center">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">
                Paylaş: {itemName}
              </h3>
              <p className="text-xs text-slate-400">
                {itemType === 'folder' ? 'Klasör ve alt içeriğini' : 'Dosyayı'} kullanıcılarla paylaşın
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Add People Form */}
          <form onSubmit={handleShare} className="space-y-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Kişi veya grup ekleyin
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@demo.com"
                required
                className="flex-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:border-blue-500 text-slate-800 dark:text-slate-100"
              />
              <select
                value={permission}
                onChange={(e) => setPermission(e.target.value as SharePermission)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium outline-none focus:border-blue-500 text-slate-700 dark:text-slate-200"
              >
                <option value="viewer">Görüntüleyici</option>
                <option value="editor">Düzenleyici</option>
              </select>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-medium shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                <span>Ekle</span>
              </button>
            </div>
          </form>

          {/* Current Shares List */}
          <div>
            <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2.5">
              Erişimi Olan Kişiler
            </h4>

            {sharesLoading && (
              <div className="flex items-center justify-center py-6 text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                <span className="text-xs">Yükleniyor...</span>
              </div>
            )}

            {!sharesLoading && shares.length === 0 && (
              <p className="text-xs text-slate-400 italic py-2">
                Henüz kimseyle paylaşılmadı.
              </p>
            )}

            {!sharesLoading && shares.length > 0 && (
              <div className="space-y-2">
                {shares.map((share) => (
                  <div
                    key={share.id}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {share.target_email}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {share.permission === 'editor' ? 'Düzenleme yetkisi' : 'Yalnızca görüntüleme'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={share.permission}
                        onChange={(e) =>
                          handleUpdatePermission(share.id, e.target.value as SharePermission)
                        }
                        className="px-2 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-xs text-slate-700 dark:text-slate-200 outline-none"
                      >
                        <option value="viewer">Görüntüleyici</option>
                        <option value="editor">Düzenleyici</option>
                      </select>

                      <button
                        onClick={() => handleRevokeShare(share.id)}
                        title="Erişimi Kaldır"
                        className="p-1 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bonus: Public Read-Only Link */}
          {publicLink && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-500" />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Genel Bağlantı (Salt Okunur)
                  </span>
                </div>
                <button
                  onClick={handleTogglePublicLink}
                  className={`text-xs px-2.5 py-1 rounded-full font-medium transition-colors ${
                    publicLink.is_active
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                  }`}
                >
                  {publicLink.is_active ? 'Aktif' : 'Kapalı'}
                </button>
              </div>

              {publicLink.is_active ? (
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="text"
                    readOnly
                    value={`${typeof window !== 'undefined' ? window.location.origin : ''}/share/link/${publicLink.share_token}`}
                    className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-500 truncate"
                  />
                  <button
                    onClick={handleCopyLink}
                    className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Genel bağlantı devre dışı bırakılmış. Yalnızca davet edilen kişiler erişebilir.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
