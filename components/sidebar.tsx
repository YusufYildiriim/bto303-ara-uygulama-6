'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  HardDrive,
  Users,
  Star,
  Trash2,
  User,
  Info,
  LogOut,
  Plus,
  FolderPlus,
  UploadCloud,
  Database,
} from 'lucide-react';
import { formatBytes } from '@/lib/utils/security';
import { logoutUser } from '@/lib/actions/auth';

interface SidebarProps {
  storageUsed: number;
  storageLimit: number;
  onNewFolderClick?: () => void;
  onUploadClick?: () => void;
}

export function Sidebar({
  storageUsed,
  storageLimit,
  onNewFolderClick,
  onUploadClick,
}: SidebarProps) {
  const pathname = usePathname();

  const usagePercent = Math.min(100, Math.round((storageUsed / (storageLimit || 20971520)) * 100));

  const navItems = [
    { label: 'Dosyalarım', href: '/drive', icon: HardDrive },
    { label: 'Paylaşılanlar', href: '/shared', icon: Users },
    { label: 'Yıldızlılar', href: '/starred', icon: Star },
    { label: 'Çöp Kutusu', href: '/trash', icon: Trash2 },
    { label: 'Profil & Ayarlar', href: '/profile', icon: User },
    { label: 'Hakkında', href: '/about', icon: Info },
  ];

  return (
    <aside className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full shrink-0 select-none">
      {/* Brand Header */}
      <div className="p-5 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
          <Database className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-bold text-lg text-slate-800 dark:text-slate-100 tracking-tight leading-none">
            Mini Drive
          </h1>
          <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
            BTÖ-303 Bulut Depolama
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-4 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          {onUploadClick && (
            <button
              onClick={onUploadClick}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs shadow-sm shadow-blue-600/30 transition-all cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Yükle</span>
            </button>
          )}
          {onNewFolderClick && (
            <button
              onClick={onNewFolderClick}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs transition-all cursor-pointer"
            >
              <FolderPlus className="w-4 h-4 text-blue-500" />
              <span>Yeni Klasör</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href === '/drive' && pathname.startsWith('/folder'));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Storage Quota Bar */}
      <div className="p-4 mx-3 mb-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-medium text-slate-600 dark:text-slate-400">Depolama Alanı</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {usagePercent}%
          </span>
        </div>
        <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 rounded-full ${
              usagePercent > 90
                ? 'bg-red-500'
                : usagePercent > 75
                ? 'bg-amber-500'
                : 'bg-blue-500'
            }`}
            style={{ width: `${Math.max(4, usagePercent)}%` }}
          />
        </div>
        <div className="flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400 mt-2">
          <span>{formatBytes(storageUsed)}</span>
          <span>{formatBytes(storageLimit)}</span>
        </div>
        {usagePercent >= 100 && (
          <p className="text-[10px] text-red-500 font-medium mt-1">
            Depolama kotanız doldu. Yeni dosya yükleyemezsiniz.
          </p>
        )}
      </div>

      {/* Logout */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800">
        <form action={logoutUser}>
          <button
            type="submit"
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Güvenli Çıkış</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
