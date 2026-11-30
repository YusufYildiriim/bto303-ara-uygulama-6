import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getSharedWithMe } from '@/lib/actions/shares';
import { FolderItem, FileItem, SharePermission } from '@/lib/types/database';
import { SharedClientView } from '@/components/shared-client-view';

export default async function SharedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { folders: rawFolders, files: rawFiles } = await getSharedWithMe();

  const folders: FolderItem[] = rawFolders.map((sf) => ({
    ...(sf.folder as unknown as FolderItem),
    permission: sf.permission as SharePermission,
  }));

  const files: FileItem[] = rawFiles.map((sf) => ({
    ...(sf.file as unknown as FileItem),
    permission: sf.permission as SharePermission,
  }));

  return (
    <SharedClientView
      folders={folders}
      files={files}
      userId={user.id}
      userEmail={user.email || ''}
    />
  );
}
