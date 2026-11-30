import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { StarredClientView } from '@/components/starred-client-view';
import { FolderItem, FileItem } from '@/lib/types/database';

export default async function StarredPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // 1. Yıldızlı klasörler
  const { data: starredFoldersData } = await supabase
    .from('starred_items')
    .select(`
      folder_id,
      folder:folders (
        id,
        name,
        parent_id,
        user_id,
        is_trashed,
        created_at,
        updated_at
      )
    `)
    .eq('user_id', user.id)
    .eq('item_type', 'folder');

  // 2. Yıldızlı dosyalar
  const { data: starredFilesData } = await supabase
    .from('starred_items')
    .select(`
      file_id,
      file:files (
        id,
        name,
        size,
        mime_type,
        folder_id,
        user_id,
        is_trashed,
        created_at,
        updated_at
      )
    `)
    .eq('user_id', user.id)
    .eq('item_type', 'file');

  const folders: FolderItem[] = (starredFoldersData || [])
    .map((s) => s.folder as unknown as FolderItem)
    .filter((f) => f && !f.is_trashed)
    .map((f) => ({ ...f, is_starred: true, permission: 'owner' }));

  const files: FileItem[] = (starredFilesData || [])
    .map((s) => s.file as unknown as FileItem)
    .filter((f) => f && !f.is_trashed)
    .map((f) => ({ ...f, is_starred: true, permission: 'owner' }));

  return (
    <StarredClientView
      folders={folders}
      files={files}
      userId={user.id}
      userEmail={user.email || ''}
    />
  );
}
