import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { DriveClientView } from '@/components/drive-client-view';
import { FolderItem, FileItem } from '@/lib/types/database';

export default async function DrivePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // 1. Ana dizindeki aktif klasörler
  const { data: foldersData } = await supabase
    .from('folders')
    .select('*')
    .eq('user_id', user.id)
    .is('parent_id', null)
    .eq('is_trashed', false)
    .order('name', { ascending: true });

  // 2. Ana dizindeki aktif dosyalar
  const { data: filesData } = await supabase
    .from('files')
    .select('*')
    .eq('user_id', user.id)
    .is('folder_id', null)
    .eq('is_trashed', false)
    .order('created_at', { ascending: false });

  // 3. Yıldızlı öğelerin ID'leri
  const { data: starredData } = await supabase
    .from('starred_items')
    .select('folder_id, file_id')
    .eq('user_id', user.id);

  const starredFolderIds = new Set(
    starredData?.map((s) => s.folder_id).filter(Boolean)
  );
  const starredFileIds = new Set(
    starredData?.map((s) => s.file_id).filter(Boolean)
  );

  const folders: FolderItem[] = (foldersData || []).map((f) => ({
    ...f,
    is_starred: starredFolderIds.has(f.id),
    permission: 'owner',
  }));

  const files: FileItem[] = (filesData || []).map((f) => ({
    ...f,
    is_starred: starredFileIds.has(f.id),
    permission: 'owner',
  }));

  const breadcrumbs = [{ id: null, name: 'Drive' }];

  return (
    <DriveClientView
      initialFolders={folders}
      initialFiles={files}
      currentFolderId={null}
      breadcrumbs={breadcrumbs}
      userId={user.id}
      userEmail={user.email || ''}
    />
  );
}
