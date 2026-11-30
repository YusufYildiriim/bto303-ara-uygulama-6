'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { ActionResponse } from './folders';

/**
 * Tek bir Dosyayı Çöp Kutusundan Geri Yükle
 */
export async function restoreFile(fileId: string): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const { data: file } = await supabase
    .from('files')
    .select('id, user_id, folder_id, name')
    .eq('id', fileId)
    .single();

  if (!file) {
    return { success: false, error: 'Dosya bulunamadı.' };
  }

  if (file.user_id !== user.id) {
    return { success: false, error: 'Yalnızca kendi dosyalarınızı geri yükleyebilirsiniz.' };
  }

  // Özgün klasör mevcut mu ve aktif mi kontrol et
  let targetFolderId = file.folder_id;
  if (targetFolderId) {
    const { data: parentFolder } = await supabase
      .from('folders')
      .select('id, is_trashed')
      .eq('id', targetFolderId)
      .single();

    // Özgün klasör silinmişse veya çöpteyse ana dizine taşı
    if (!parentFolder || parentFolder.is_trashed) {
      targetFolderId = null;
    }
  }

  const { error } = await supabase
    .from('files')
    .update({
      is_trashed: false,
      trashed_at: null,
      folder_id: targetFolderId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', fileId);

  if (error) {
    return { success: false, error: 'Dosya geri yüklenemedi: ' + error.message };
  }

  revalidatePath('/trash');
  revalidatePath('/drive');
  return { success: true, message: 'Dosya başarıyla geri yüklendi.' };
}

/**
 * Tek bir Klasörü ve İçeriğini Çöp Kutusundan Geri Yükle
 */
export async function restoreFolder(folderId: string): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const { data: folder } = await supabase
    .from('folders')
    .select('id, user_id, parent_id, name')
    .eq('id', folderId)
    .single();

  if (!folder) {
    return { success: false, error: 'Klasör bulunamadı.' };
  }

  if (folder.user_id !== user.id) {
    return { success: false, error: 'Yalnızca kendi klasörlerinizi geri yükleyebilirsiniz.' };
  }

  // Özgün üst klasör aktif mi? Değilse ana dizine taşı
  let targetParentId = folder.parent_id;
  if (targetParentId) {
    const { data: parentFolder } = await supabase
      .from('folders')
      .select('id, is_trashed')
      .eq('id', targetParentId)
      .single();

    if (!parentFolder || parentFolder.is_trashed) {
      targetParentId = null;
    }
  }

  // Klasörü geri yükle
  await supabase
    .from('folders')
    .update({
      is_trashed: false,
      trashed_at: null,
      parent_id: targetParentId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', folderId);

  // Bu klasör altındaki klasör ve dosyaları da geri yükle
  const folderIdsToRestore = [folderId];
  let frontier = [folderId];

  while (frontier.length > 0) {
    const { data: subFolders } = await supabase
      .from('folders')
      .select('id')
      .in('parent_id', frontier)
      .eq('is_trashed', true);

    if (subFolders && subFolders.length > 0) {
      const ids = subFolders.map((f) => f.id);
      folderIdsToRestore.push(...ids);
      frontier = ids;
    } else {
      frontier = [];
    }
  }

  await supabase
    .from('folders')
    .update({ is_trashed: false, trashed_at: null })
    .in('id', folderIdsToRestore);

  await supabase
    .from('files')
    .update({ is_trashed: false, trashed_at: null })
    .in('folder_id', folderIdsToRestore);

  revalidatePath('/trash');
  revalidatePath('/drive');
  return { success: true, message: 'Klasör ve içeriği başarıyla geri yüklendi.' };
}

/**
 * Tek Dosyayı Kalıcı Olarak Sil (Storage + DB + Kota düşümü)
 */
export async function permanentDeleteFile(fileId: string): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const { data: file } = await supabase
    .from('files')
    .select('id, user_id, storage_path, size')
    .eq('id', fileId)
    .single();

  if (!file) {
    return { success: false, error: 'Dosya bulunamadı.' };
  }

  if (file.user_id !== user.id) {
    return { success: false, error: 'Yalnızca kendi dosyalarınızı kalıcı olarak silebilirsiniz.' };
  }

  // 1. Supabase Storage'dan dosyayı sil
  const { error: storageError } = await supabase.storage
    .from('mini_drive_files')
    .remove([file.storage_path]);

  if (storageError) {
    console.error('Storage deletion warning:', storageError);
  }

  // 2. Veritabanından dosyayı sil (DB trigger kotayı otomatik düşürür)
  const { error: dbError } = await supabase
    .from('files')
    .delete()
    .eq('id', fileId);

  if (dbError) {
    return { success: false, error: 'Dosya veritabanından silinemedi: ' + dbError.message };
  }

  revalidatePath('/trash');
  revalidatePath('/drive');
  return { success: true, message: 'Dosya kalıcı olarak silindi ve depolama alanınız güncellendi.' };
}

/**
 * Klasörü Kalıcı Olarak Sil (Tüm alt dosyaların Storage ve DB'den silinmesi)
 */
export async function permanentDeleteFolder(folderId: string): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const { data: folder } = await supabase
    .from('folders')
    .select('id, user_id')
    .eq('id', folderId)
    .single();

  if (!folder || folder.user_id !== user.id) {
    return { success: false, error: 'Bu klasörü kalıcı olarak silme yetkiniz yok.' };
  }

  // Klasör altındaki tüm klasör ID'lerini topla
  const folderIds = [folderId];
  let frontier = [folderId];

  while (frontier.length > 0) {
    const { data: subFolders } = await supabase
      .from('folders')
      .select('id')
      .in('parent_id', frontier);

    if (subFolders && subFolders.length > 0) {
      const ids = subFolders.map((f) => f.id);
      folderIds.push(...ids);
      frontier = ids;
    } else {
      frontier = [];
    }
  }

  // Bu klasörlerdeki dosyaların storage path'lerini al
  const { data: filesToDelete } = await supabase
    .from('files')
    .select('id, storage_path, size')
    .in('folder_id', folderIds);

  if (filesToDelete && filesToDelete.length > 0) {
    const paths = filesToDelete.map((f) => f.storage_path);
    await supabase.storage.from('mini_drive_files').remove(paths);
  }

  // Klasör silindiğinde foreign key cascade ile dosyalar ve alt klasörler de DB'den silinir
  const { error } = await supabase
    .from('folders')
    .delete()
    .eq('id', folderId);

  if (error) {
    return { success: false, error: 'Klasör silinemedi: ' + error.message };
  }

  revalidatePath('/trash');
  revalidatePath('/drive');
  return { success: true, message: 'Klasör ve tüm içeriği kalıcı olarak silindi.' };
}

/**
 * Çöp Kutusunu Tamamen Boşalt
 */
export async function emptyTrash(): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  // 1. Çöpteki tüm dosyaların storage path'lerini al ve depolamadan sil
  const { data: trashedFiles } = await supabase
    .from('files')
    .select('id, storage_path, size')
    .eq('user_id', user.id)
    .eq('is_trashed', true);

  if (trashedFiles && trashedFiles.length > 0) {
    const paths = trashedFiles.map((f) => f.storage_path);
    await supabase.storage.from('mini_drive_files').remove(paths);
  }

  // 2. Çöpteki dosyaları veritabanından sil (trigger ile kota düşülür)
  await supabase
    .from('files')
    .delete()
    .eq('user_id', user.id)
    .eq('is_trashed', true);

  // 3. Çöpteki klasörleri veritabanından sil
  await supabase
    .from('folders')
    .delete()
    .eq('user_id', user.id)
    .eq('is_trashed', true);

  revalidatePath('/trash');
  revalidatePath('/drive');
  return { success: true, message: 'Çöp kutusu tamamen boşaltıldı ve depolama kotanız güncellendi.' };
}
