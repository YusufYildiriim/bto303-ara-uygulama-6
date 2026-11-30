'use client';

import React, { useState } from 'react';
import { Sidebar } from './sidebar';
import { Navbar } from './navbar';
import { NewFolderModal } from './modals/new-folder-modal';
import { DriveUIProvider } from './drive-ui-context';
import { useRouter } from 'next/navigation';

interface DashboardShellProps {
  children: React.ReactNode;
  storageUsed: number;
  storageLimit: number;
  userName: string;
  userEmail: string;
}

export function DashboardShell({
  children,
  storageUsed,
  storageLimit,
  userName,
  userEmail,
}: DashboardShellProps) {
  const router = useRouter();
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);

  const handleUploadClick = () => {
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (input) {
      input.click();
    }
  };

  return (
    <DriveUIProvider>
      <div className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
        {/* Sidebar */}
        <Sidebar
          storageUsed={storageUsed}
          storageLimit={storageLimit}
          onNewFolderClick={() => setIsNewFolderOpen(true)}
          onUploadClick={handleUploadClick}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          <Navbar userName={userName} userEmail={userEmail} />

          <main className="flex-1 overflow-y-auto p-6 md:p-8">
            {children}
          </main>
        </div>

        <NewFolderModal
          isOpen={isNewFolderOpen}
          onClose={() => {
            setIsNewFolderOpen(false);
            router.refresh();
          }}
        />
      </div>
    </DriveUIProvider>
  );
}
