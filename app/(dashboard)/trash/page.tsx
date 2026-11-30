import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { TrashClientView } from '@/components/trash-client-view';
import { FolderItem, FileItem } from '@/lib/types/database';

export default async function TrashPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Yalnızca oturum açan kullanıcının kendi sildiği öğeler
  const { data: trashedFolders } = await supabase
    .from('folders')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_trashed', true)
    .order('trashed_at', { ascending: false });

  const { data: trashedFiles } = await supabase
    .from('files')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_trashed', true)
    .order('trashed_at', { ascending: false });

  return (
    <TrashClientView
      folders={(trashedFolders as FolderItem[]) || []}
      files={(trashedFiles as FileItem[]) || []}
    />
  );
}
