'use client';

import React from 'react';
import Link from 'next/link';
import { Search, Sun, Moon, LayoutGrid, List } from 'lucide-react';
import { useTheme } from './theme-provider';
import { useDriveUI } from './drive-ui-context';

interface NavbarProps {
  userName?: string;
  userEmail?: string;
}

export function Navbar({ userName, userEmail }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const {
    searchQuery,
    setSearchQuery,
    selectedFilter,
    setSelectedFilter,
    viewMode,
    toggleViewMode,
  } = useDriveUI();

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      {/* Search Input */}
      <div className="flex-1 max-w-xl relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Dosya ve klasörlerde ara..."
          className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/60 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-transparent focus:border-blue-500 rounded-xl text-sm transition-all outline-none text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            Temizle
          </button>
        )}
      </div>

      {/* Right Controls: Filter, View Toggle, Theme Toggle, Profile */}
      <div className="flex items-center gap-2">
        {/* Type Filter */}
        <div className="hidden sm:flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-medium">
          <button
            onClick={() => setSelectedFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              selectedFilter === 'all'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Tümü
          </button>
          <button
            onClick={() => setSelectedFilter('images')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              selectedFilter === 'images'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Görseller
          </button>
          <button
            onClick={() => setSelectedFilter('documents')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              selectedFilter === 'documents'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            PDF / Belgeler
          </button>
        </div>

        {/* View Mode Grid/List */}
        <button
          onClick={toggleViewMode}
          title={viewMode === 'grid' ? 'Liste görünümüne geç' : 'Izgara görünümüne geç'}
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
        >
          {viewMode === 'grid' ? (
            <List className="w-5 h-5" />
          ) : (
            <LayoutGrid className="w-5 h-5" />
          )}
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          title="Temayı Değiştir"
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="w-5 h-5 text-amber-400" />
          ) : (
            <Moon className="w-5 h-5 text-indigo-500" />
          )}
        </button>

        {/* Profile Avatar / Link */}
        <Link
          href="/profile"
          className="flex items-center gap-2.5 pl-2 py-1 pr-3 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
            {userName ? userName.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="hidden md:block text-left text-xs leading-tight">
            <p className="font-semibold text-slate-800 dark:text-slate-200 max-w-[120px] truncate">
              {userName || 'Kullanıcı'}
            </p>
            <p className="text-slate-400 max-w-[120px] truncate text-[11px]">
              {userEmail || ''}
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
}
