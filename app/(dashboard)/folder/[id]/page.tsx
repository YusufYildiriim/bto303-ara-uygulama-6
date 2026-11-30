import React from 'react';
import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { DriveClientView } from '@/components/drive-client-view';
import { FolderItem, FileItem } from '@/lib/types/database';
import { checkFolderPermission, getBreadcrumbs } from '@/lib/actions/folders';

interface FolderPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function FolderPage({ params }: FolderPageProps) {
  const { id: folderId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // 1. Klasör mevcut mu?
  const { data: currentFolder } = await supabase
    .from('folders')
    .select('*')
    .eq('id', folderId)
    .single();

  if (!currentFolder || currentFolder.is_trashed) {
    notFound();
  }

  // 2. Yetki kontrolü (Sahibi mi veya paylaşılmış mı?)
  const permission = await checkFolderPermission(folderId, user.id, user.email || '');
  if (!permission) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <h2 className="text-lg font-bold text-red-500">Erişim Reddedildi</h2>
        <p className="text-xs text-slate-400 mt-1 max-w-sm">
          Bu klasörü görüntüleme yetkiniz bulunmamaktadır.
        </p>
      </div>
    );
  }

  // 3. Alt klasörler
  const { data: subFoldersData } = await supabase
    .from('folders')
    .select('*')
    .eq('parent_id', folderId)
    .eq('is_trashed', false)
    .order('name', { ascending: true });

  // 4. Bu klasördeki dosyalar
  const { data: filesData } = await supabase
    .from('files')
    .select('*')
    .eq('folder_id', folderId)
    .eq('is_trashed', false)
    .order('created_at', { ascending: false });

  // 5. Yıldızlı öğeler
  const { data: starredData } = await supabase
    .from('starred_items')
    .select('folder_id, file_id')
    .eq('user_id', user.id);

  const starredFolderIds = new Set(starredData?.map((s) => s.folder_id).filter(Boolean));
  const starredFileIds = new Set(starredData?.map((s) => s.file_id).filter(Boolean));

  const folders: FolderItem[] = (subFoldersData || []).map((f) => ({
    ...f,
    is_starred: starredFolderIds.has(f.id),
    permission: permission,
  }));

  const files: FileItem[] = (filesData || []).map((f) => ({
    ...f,
    is_starred: starredFileIds.has(f.id),
    permission: permission,
  }));

  const breadcrumbs = await getBreadcrumbs(folderId);

  return (
    <DriveClientView
      initialFolders={folders}
      initialFiles={files}
      currentFolderId={folderId}
      breadcrumbs={breadcrumbs}
      userId={user.id}
      userEmail={user.email || ''}
    />
  );
}
