'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { ShareItem, SharePermission, ItemType } from '@/lib/types/database';
import { ActionResponse } from './folders';

/**
 * Dosya veya Klasörü Bir E-posta Adresiyle Paylaş
 */
export async function shareItem(
  itemType: ItemType,
  itemId: string,
  targetEmail: string,
  permission: SharePermission = 'viewer'
): Promise<ActionResponse<ShareItem>> {
  const email = targetEmail?.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { success: false, error: 'Geçerli bir e-posta adresi giriniz.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  if (user.email?.toLowerCase() === email) {
    return { success: false, error: 'Kendi hesabınızla paylaşım yapamazsınız.' };
  }

  // Yalnızca öğenin sahibi paylaşım yapabilir
  if (itemType === 'folder') {
    const { data: folder } = await supabase
      .from('folders')
      .select('user_id, name')
      .eq('id', itemId)
      .single();

    if (!folder || folder.user_id !== user.id) {
      return { success: false, error: 'Yalnızca klasörün sahibi paylaşım yapabilir.' };
    }
  } else {
    const { data: file } = await supabase
      .from('files')
      .select('user_id, name')
      .eq('id', itemId)
      .single();

    if (!file || file.user_id !== user.id) {
      return { success: false, error: 'Yalnızca dosyanın sahibi paylaşım yapabilir.' };
    }
  }

  // Hedef kullanıcının kayıtlı bir profili var mı?
  const { data: targetProfile } = await supabase
    .from('profiles')
    .select('id')
    .ilike('email', email)
    .single();

  const targetUserId = targetProfile?.id || null;

  // Daha önce bu e-posta ile paylaşılmış mı?
  let existingQuery = supabase
    .from('shares')
    .select('id')
    .eq('owner_id', user.id)
    .ilike('target_email', email)
    .eq('item_type', itemType);

  if (itemType === 'folder') {
    existingQuery = existingQuery.eq('folder_id', itemId);
  } else {
    existingQuery = existingQuery.eq('file_id', itemId);
  }

  const { data: existingShare } = await existingQuery.single();

  if (existingShare) {
    // İzni güncelle
    const { data: updated, error } = await supabase
      .from('shares')
      .update({
        permission,
        target_user_id: targetUserId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingShare.id)
      .select('*')
      .single();

    if (error) {
      return { success: false, error: 'Paylaşım izni güncellenemedi: ' + error.message };
    }

    revalidatePath('/drive');
    revalidatePath('/shared');
    return { success: true, message: `Paylaşım izni güncellendi (${permission === 'editor' ? 'Düzenleyici' : 'Görüntüleyici'}).`, data: updated };
  }

  // Yeni paylaşım oluştur
  const { data: newShare, error } = await supabase
    .from('shares')
    .insert({
      owner_id: user.id,
      target_email: email,
      target_user_id: targetUserId,
      item_type: itemType,
      folder_id: itemType === 'folder' ? itemId : null,
      file_id: itemType === 'file' ? itemId : null,
      permission: permission,
    })
    .select('*')
    .single();

  if (error) {
    return { success: false, error: 'Paylaşım oluşturulamadı: ' + error.message };
  }

  revalidatePath('/drive');
  revalidatePath('/shared');
  return { success: true, message: `${email} ile başarıyla paylaşıldı.`, data: newShare };
}

/**
 * Paylaşım İznini Değiştir
 */
export async function updateSharePermission(
  shareId: string,
  newPermission: SharePermission
): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  // Yalnızca paylaşım sahibi izni değiştirebilir
  const { data: share } = await supabase
    .from('shares')
    .select('owner_id')
    .eq('id', shareId)
    .single();

  if (!share || share.owner_id !== user.id) {
    return { success: false, error: 'Bu paylaşım iznini değiştirme yetkiniz yok.' };
  }

  const { error } = await supabase
    .from('shares')
    .update({ permission: newPermission, updated_at: new Date().toISOString() })
    .eq('id', shareId);

  if (error) {
    return { success: false, error: 'İzin güncellenemedi: ' + error.message };
  }

  revalidatePath('/drive');
  revalidatePath('/shared');
  return { success: true, message: 'İzin türü güncellendi.' };
}

/**
 * Paylaşımı Kaldır (Erişimi Anında Keser)
 */
export async function revokeShare(shareId: string): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  // Yalnızca sahibi paylaşımı kaldırabilir
  const { data: share } = await supabase
    .from('shares')
    .select('owner_id')
    .eq('id', shareId)
    .single();

  if (!share || share.owner_id !== user.id) {
    return { success: false, error: 'Bu paylaşımı kaldırma yetkiniz yok.' };
  }

  const { error } = await supabase
    .from('shares')
    .delete()
    .eq('id', shareId);

  if (error) {
    return { success: false, error: 'Paylaşım kaldırılamadı: ' + error.message };
  }

  revalidatePath('/drive');
  revalidatePath('/shared');
  return { success: true, message: 'Paylaşım kaldırıldı, kullanıcının erişimi kesildi.' };
}

/**
 * Bir Öğenin Mevcut Paylaşımlarını Getir (Paylaşım Modalı İçin)
 */
export async function getItemShares(itemType: ItemType, itemId: string): Promise<ShareItem[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const query = supabase
    .from('shares')
    .select('*')
    .eq('owner_id', user.id)
    .eq('item_type', itemType);

  if (itemType === 'folder') {
    query.eq('folder_id', itemId);
  } else {
    query.eq('file_id', itemId);
  }

  const { data: shares } = await query;
  return (shares as ShareItem[]) || [];
}

/**
 * Kullanıcıyla Paylaşılan Tüm Öğe Listesini Getir (/shared Sayfası İçin)
 */
export async function getSharedWithMe() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { folders: [], files: [] };

  const userEmail = user.email?.toLowerCase() || '';

  // 1. Kullanıcıyla paylaşılan klasörler
  const { data: folderShares } = await supabase
    .from('shares')
    .select(`
      id,
      permission,
      owner_id,
      folder:folders (
        id,
        name,
        created_at,
        updated_at,
        user_id
      )
    `)
    .eq('item_type', 'folder')
    .or(`target_user_id.eq.${user.id},target_email.ilike.${userEmail}`);

  // 2. Kullanıcıyla paylaşılan bağımsız dosyalar
  const { data: fileShares } = await supabase
    .from('shares')
    .select(`
      id,
      permission,
      owner_id,
      file:files (
        id,
        name,
        size,
        mime_type,
        created_at,
        updated_at,
        user_id
      )
    `)
    .eq('item_type', 'file')
    .or(`target_user_id.eq.${user.id},target_email.ilike.${userEmail}`);

  return {
    folders: (folderShares || []).filter((s) => s.folder !== null),
    files: (fileShares || []).filter((s) => s.file !== null),
  };
}

/**
 * BONUS ÖZELLİK: Salt Okunur Genel Bağlantı Paylaşımı (Public Link)
 */
export async function createOrGetPublicLink(itemType: ItemType, itemId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const query = supabase
    .from('public_links')
    .select('*')
    .eq('owner_id', user.id)
    .eq('item_type', itemType);

  if (itemType === 'folder') {
    query.eq('folder_id', itemId);
  } else {
    query.eq('file_id', itemId);
  }

  const { data: existing } = await query.single();

  if (existing) {
    return { success: true, data: existing };
  }

  const token = crypto.randomUUID().replace(/-/g, '');
  const { data: newLink, error } = await supabase
    .from('public_links')
    .insert({
      owner_id: user.id,
      item_type: itemType,
      folder_id: itemType === 'folder' ? itemId : null,
      file_id: itemType === 'file' ? itemId : null,
      share_token: token,
      is_active: true,
    })
    .select('*')
    .single();

  if (error) {
    return { success: false, error: 'Bağlantı oluşturulamadı: ' + error.message };
  }

  return { success: true, data: newLink };
}

/**
 * BONUS: Genel Bağlantıyı Kapat / Aç
 */
export async function togglePublicLink(linkId: string, isActive: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const { error } = await supabase
    .from('public_links')
    .update({ is_active: isActive })
    .eq('id', linkId)
    .eq('owner_id', user.id);

  if (error) {
    return { success: false, error: 'Bağlantı durumu güncellenemedi.' };
  }

  return { success: true, message: isActive ? 'Bağlantı aktif edildi.' : 'Bağlantı kapatıldı.' };
}
