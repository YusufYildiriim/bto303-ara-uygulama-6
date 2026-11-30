'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { BreadcrumbStep, FolderItem, SharePermission } from '@/lib/types/database';

export interface ActionResponse<T = unknown> {
  success: boolean;
  error?: string;
  message?: string;
  data?: T;
}

async function getParentFolderId(folderId: string): Promise<string | null> {
  const supabase = await createClient();
  const res: { data: { parent_id: string | null } | null } = await supabase
    .from('folders')
    .select('parent_id')
    .eq('id', folderId)
    .single();
  return res.data?.parent_id || null;
}

/**
 * Kullanıcının klasör üzerindeki yetkisini denetler
 * Return: 'owner' | 'editor' | 'viewer' | null
 */
export async function checkFolderPermission(
  folderId: string | null,
  userId: string,
  userEmail: string
): Promise<'owner' | SharePermission | null> {
  if (!folderId) {
    // Root folder of user
    return 'owner';
  }

  const supabase = await createClient();

  // 1. Sahibi mi?
  const { data: folder } = await supabase
    .from('folders')
    .select('id, user_id')
    .eq('id', folderId)
    .single();

  if (!folder) return null;
  if (folder.user_id === userId) return 'owner';

  // 2. Doğrudan bu klasör veya üst klasörleri paylaşılmış mı?
  let currentId: string | null = folderId;
  while (currentId) {
    const { data: share } = await supabase
      .from('shares')
      .select('permission')
      .eq('folder_id', currentId)
      .or(`target_user_id.eq.${userId},target_email.ilike.${userEmail}`)
      .single();

    if (share) {
      return share.permission as SharePermission;
    }

    // Üst klasöre çık
    currentId = await getParentFolderId(currentId);
  }

  return null;
}

/**
 * Klasör Oluşturma (Ana dizin veya iç içe)
 */
export async function createFolder(
  name: string,
  parentId: string | null = null
): Promise<ActionResponse<FolderItem>> {
  const trimmed = name?.trim();
  if (!trimmed || trimmed.length < 1) {
    return { success: false, error: 'Klasör adı boş olamaz.' };
  }

  if (trimmed.length > 80) {
    return { success: false, error: 'Klasör adı en fazla 80 karakter olabilir.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  // Üst klasör varsa yetki kontrolü (owner veya editor olmalı)
  let targetUserId = user.id;
  if (parentId) {
    const perm = await checkFolderPermission(parentId, user.id, user.email || '');
    if (!perm) {
      return { success: false, error: 'Bu klasöre erişim yetkiniz bulunmuyor.' };
    }
    if (perm !== 'owner' && perm !== 'editor') {
      return { success: false, error: 'Bu klasörde yeni klasör oluşturma (düzenleme) izniniz yok.' };
    }

    // Eğer üst klasör başkasının paylaştığı bir klasörse, o klasörün sahibini bul
    const { data: parentFolder } = await supabase
      .from('folders')
      .select('user_id')
      .eq('id', parentId)
      .single();

    if (parentFolder) {
      targetUserId = parentFolder.user_id;
    }
  }

  // Aynı klasör altında aynı isimde aktif klasör var mı?
  let dupQuery = supabase
    .from('folders')
    .select('id')
    .eq('user_id', targetUserId)
    .ilike('name', trimmed)
    .eq('is_trashed', false);

  if (parentId) {
    dupQuery = dupQuery.eq('parent_id', parentId);
  } else {
    dupQuery = dupQuery.is('parent_id', null);
  }

  const { data: existing } = await dupQuery;
  if (existing && existing.length > 0) {
    return { success: false, error: 'Bu konumda aynı isimli bir klasör zaten mevcut.' };
  }

  const { data: newFolder, error } = await supabase
    .from('folders')
    .insert({
      user_id: targetUserId,
      parent_id: parentId,
      name: trimmed,
      is_trashed: false,
    })
    .select('*')
    .single();

  if (error) {
    return { success: false, error: 'Klasör oluşturulamadı: ' + error.message };
  }

  revalidatePath('/drive');
  if (parentId) revalidatePath(`/folder/${parentId}`);

  return { success: true, message: 'Klasör başarıyla oluşturuldu.', data: newFolder };
}

/**
 * Klasör Yeniden Adlandırma
 */
export async function renameFolder(folderId: string, newName: string): Promise<ActionResponse> {
  const trimmed = newName?.trim();
  if (!trimmed) {
    return { success: false, error: 'Yeni klasör adı boş olamaz.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const perm = await checkFolderPermission(folderId, user.id, user.email || '');
  if (!perm || (perm !== 'owner' && perm !== 'editor')) {
    return { success: false, error: 'Bu klasörü yeniden adlandırma yetkiniz yok.' };
  }

  const { data: folder } = await supabase
    .from('folders')
    .select('user_id, parent_id')
    .eq('id', folderId)
    .single();

  if (!folder) {
    return { success: false, error: 'Klasör bulunamadı.' };
  }

  // Aynı konumda aynı isimde başka klasör var mı?
  let dupQuery = supabase
    .from('folders')
    .select('id')
    .eq('user_id', folder.user_id)
    .ilike('name', trimmed)
    .eq('is_trashed', false)
    .neq('id', folderId);

  if (folder.parent_id) {
    dupQuery = dupQuery.eq('parent_id', folder.parent_id);
  } else {
    dupQuery = dupQuery.is('parent_id', null);
  }

  const { data: existing } = await dupQuery;
  if (existing && existing.length > 0) {
    return { success: false, error: 'Aynı isimli başka bir klasör zaten var.' };
  }

  const { error } = await supabase
    .from('folders')
    .update({ name: trimmed, updated_at: new Date().toISOString() })
    .eq('id', folderId);

  if (error) {
    return { success: false, error: 'Yeniden adlandırma başarısız: ' + error.message };
  }

  revalidatePath('/drive');
  revalidatePath(`/folder/${folderId}`);
  return { success: true, message: 'Klasör yeniden adlandırıldı.' };
}

/**
 * Klasör Taşıma (Döngü/Cycle kontrolü ile)
 */
export async function moveFolder(
  folderId: string,
  newParentId: string | null
): Promise<ActionResponse> {
  if (folderId === newParentId) {
    return { success: false, error: 'Bir klasör kendi içine taşınamaz.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  // Taşınacak klasör için yetki
  const perm = await checkFolderPermission(folderId, user.id, user.email || '');
  if (!perm || (perm !== 'owner' && perm !== 'editor')) {
    return { success: false, error: 'Bu klasörü taşıma yetkiniz yok.' };
  }

  // Hedef klasör için yetki
  if (newParentId) {
    const targetPerm = await checkFolderPermission(newParentId, user.id, user.email || '');
    if (!targetPerm || (targetPerm !== 'owner' && targetPerm !== 'editor')) {
      return { success: false, error: 'Hedef klasöre taşıma yetkiniz yok.' };
    }

    // Döngü kontrolü: Hedef klasör, taşınan klasörün bir alt klasörü mü?
    let checkId: string | null = newParentId;
    while (checkId) {
      if (checkId === folderId) {
        return { success: false, error: 'Bir klasör kendi alt klasörünün içine taşınamaz.' };
      }
      checkId = await getParentFolderId(checkId);
    }
  }

  const { error } = await supabase
    .from('folders')
    .update({ parent_id: newParentId, updated_at: new Date().toISOString() })
    .eq('id', folderId);

  if (error) {
    return { success: false, error: 'Taşıma işlemi başarısız: ' + error.message };
  }

  revalidatePath('/drive');
  revalidatePath(`/folder/${folderId}`);
  return { success: true, message: 'Klasör başarıyla taşındı.' };
}

/**
 * Klasörü Çöp Kutusuna Taşıma (Yalnızca Sahibi Silebilir)
 */
export async function trashFolder(folderId: string): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const { data: folder } = await supabase
    .from('folders')
    .select('user_id')
    .eq('id', folderId)
    .single();

  if (!folder) {
    return { success: false, error: 'Klasör bulunamadı.' };
  }

  if (folder.user_id !== user.id) {
    return { success: false, error: 'Klasörü yalnızca sahibi silebilir.' };
  }

  const trashedAt = new Date().toISOString();

  // Klasörü ve tüm alt klasör/dosyalarını çöp kutusuna işaretlemek için recursive ID listesini topla
  const folderIdsToTrash: string[] = [folderId];
  let frontier = [folderId];

  while (frontier.length > 0) {
    const { data: subFolders } = await supabase
      .from('folders')
      .select('id')
      .in('parent_id', frontier)
      .eq('is_trashed', false);

    if (subFolders && subFolders.length > 0) {
      const ids = subFolders.map((f) => f.id);
      folderIdsToTrash.push(...ids);
      frontier = ids;
    } else {
      frontier = [];
    }
  }

  // 1. Klasörleri çöp kutusuna taşı
  await supabase
    .from('folders')
    .update({ is_trashed: true, trashed_at: trashedAt })
    .in('id', folderIdsToTrash);

  // 2. Bu klasörlerdeki dosyaları çöp kutusuna taşı
  await supabase
    .from('files')
    .update({ is_trashed: true, trashed_at: trashedAt })
    .in('folder_id', folderIdsToTrash);

  revalidatePath('/drive');
  revalidatePath('/trash');
  return { success: true, message: 'Klasör ve içeriği çöp kutusuna taşındı.' };
}

/**
 * Breadcrumb Yolunu Hesapla
 */
export async function getBreadcrumbs(folderId: string | null): Promise<BreadcrumbStep[]> {
  const breadcrumbs: BreadcrumbStep[] = [{ id: null, name: 'Drive' }];
  if (!folderId) return breadcrumbs;

  const supabase = await createClient();
  const steps: BreadcrumbStep[] = [];
  let currId: string | null = folderId;

  while (currId) {
    const folderRes = await supabase
      .from('folders')
      .select('id, name, parent_id')
      .eq('id', currId)
      .single();

    const folderData = folderRes.data as { id: string; name: string; parent_id: string | null } | null;
    if (!folderData) break;
    steps.unshift({ id: folderData.id, name: folderData.name });
    currId = folderData.parent_id;
  }

  return [...breadcrumbs, ...steps];
}

/**
 * Kullanıcının veya Paylaşılan Klasörlerin Ağaç Listesini Getir (Taşıma Modalı için)
 */
export async function getAllUserFolders(userId: string) {
  const supabase = await createClient();
  const { data: folders } = await supabase
    .from('folders')
    .select('id, name, parent_id')
    .eq('user_id', userId)
    .eq('is_trashed', false)
    .order('name', { ascending: true });

  return folders || [];
}
