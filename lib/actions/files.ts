'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { FileItem, SharePermission } from '@/lib/types/database';
import { 
  sanitizeFilename, 
  detectFileMimeType, 
  MAX_FILE_SIZE, 
  MAX_STORAGE_LIMIT 
} from '@/lib/utils/security';
import { checkFolderPermission, ActionResponse } from './folders';

/**
 * Dosya Üzerindeki Kullanıcı Yetkisini Denetle
 */
export async function checkFilePermission(
  fileId: string,
  userId: string,
  userEmail: string
): Promise<'owner' | SharePermission | null> {
  const supabase = await createClient();

  const { data: file } = await supabase
    .from('files')
    .select('id, user_id, folder_id')
    .eq('id', fileId)
    .single();

  if (!file) return null;
  if (file.user_id === userId) return 'owner';

  // 1. Doğrudan bu dosya paylaşılmış mı?
  const { data: directShare } = await supabase
    .from('shares')
    .select('permission')
    .eq('file_id', fileId)
    .or(`target_user_id.eq.${userId},target_email.ilike.${userEmail}`)
    .single();

  if (directShare) {
    return directShare.permission as SharePermission;
  }

  // 2. Dosyanın bulunduğu klasör paylaşılmış mı?
  if (file.folder_id) {
    return await checkFolderPermission(file.folder_id, userId, userEmail);
  }

  return null;
}

/**
 * Dosya Yükleme (Sunucu Tarafı Güvenlik ve Doğrulama ile)
 */
export async function uploadFile(
  formData: FormData,
  folderId: string | null = null
): Promise<ActionResponse<FileItem>> {
  const file = formData.get('file') as File;

  if (!file || typeof file === 'string') {
    return { success: false, error: 'Yüklenecek dosya seçilmedi.' };
  }

  // 1. Dosya boyutu kontrolü (Maksimum 3 MB)
  if (file.size > MAX_FILE_SIZE) {
    return { 
      success: false, 
      error: `Dosya boyutu 3 MB sınırını aşıyor (${(file.size / (1024 * 1024)).toFixed(2)} MB). Maksimum izin verilen boyut 3 MB'dir.` 
    };
  }

  // 2. Gerçek dosya içeriği (Magic Bytes) MIME türü kontrolü
  const buffer = await file.arrayBuffer();
  const detectedMime = await detectFileMimeType(buffer);

  if (!detectedMime) {
    return { 
      success: false, 
      error: 'Geçersiz dosya formatı veya sahte uzantı! Yalnızca gerçek JPG, PNG, WEBP ve PDF dosyaları yüklenebilir.' 
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  // 3. Hedef klasör yetki kontrolü
  let targetOwnerId = user.id;
  if (folderId) {
    const perm = await checkFolderPermission(folderId, user.id, user.email || '');
    if (!perm) {
      return { success: false, error: 'Bu klasöre erişim yetkiniz yok.' };
    }
    if (perm !== 'owner' && perm !== 'editor') {
      return { success: false, error: 'Bu klasöre dosya yükleme izniniz bulunmuyor (yalnızca Görüntüleyici).' };
    }

    const { data: parentFolder } = await supabase
      .from('folders')
      .select('user_id')
      .eq('id', folderId)
      .single();

    if (parentFolder) {
      targetOwnerId = parentFolder.user_id;
    }
  }

  // 4. Kullanıcı Kota Kontrolü (Toplam 20 MB)
  const { data: profile } = await supabase
    .from('profiles')
    .select('storage_used, storage_limit')
    .eq('id', targetOwnerId)
    .single();

  const currentUsage = profile?.storage_used || 0;
  const storageLimit = profile?.storage_limit || MAX_STORAGE_LIMIT;

  if (currentUsage + file.size > storageLimit) {
    return { 
      success: false, 
      error: `Depolama kotası aşıldı! Mevcut kullanım: ${(currentUsage / (1024 * 1024)).toFixed(1)} MB / ${(storageLimit / (1024 * 1024)).toFixed(0)} MB. Bu dosya için yer yok.` 
    };
  }

  // 5. Dosya Adını Temizle ve Aynı İsim Varsa Güvenli Çözümle
  const rawCleanName = sanitizeFilename(file.name);
  let finalFileName = rawCleanName;

  // Aynı klasörde aynı isimde dosya var mı kontrolü
  let dupQuery = supabase
    .from('files')
    .select('name')
    .eq('user_id', targetOwnerId)
    .eq('is_trashed', false);

  if (folderId) {
    dupQuery = dupQuery.eq('folder_id', folderId);
  } else {
    dupQuery = dupQuery.is('folder_id', null);
  }

  const { data: existingFiles } = await dupQuery;
  if (existingFiles && existingFiles.length > 0) {
    const existingNames = new Set(existingFiles.map((f) => f.name.toLowerCase()));
    if (existingNames.has(finalFileName.toLowerCase())) {
      const extIndex = rawCleanName.lastIndexOf('.');
      const baseName = extIndex !== -1 ? rawCleanName.substring(0, extIndex) : rawCleanName;
      const ext = extIndex !== -1 ? rawCleanName.substring(extIndex) : '';
      
      let counter = 1;
      while (existingNames.has(`${baseName} (${counter})${ext}`.toLowerCase())) {
        counter++;
      }
      finalFileName = `${baseName} (${counter})${ext}`;
    }
  }

  // 6. Supabase Private Storage'a Yükle
  const fileUuid = crypto.randomUUID();
  const storagePath = `${targetOwnerId}/${fileUuid}_${finalFileName}`;

  const { error: storageError } = await supabase.storage
    .from('mini_drive_files')
    .upload(storagePath, buffer, {
      contentType: detectedMime,
      upsert: false,
    });

  if (storageError) {
    return { success: false, error: 'Depolama alanına yükleme başarısız: ' + storageError.message };
  }

  // 7. Veritabanına dosya kaydını ekle
  const { data: newFile, error: dbError } = await supabase
    .from('files')
    .insert({
      id: fileUuid,
      user_id: targetOwnerId,
      folder_id: folderId,
      name: finalFileName,
      storage_path: storagePath,
      size: file.size,
      mime_type: detectedMime,
      is_trashed: false,
    })
    .select('*')
    .single();

  if (dbError) {
    // Veritabanı başarısız olursa yarım kalan storage dosyasını temizle (Atomic cleanup)
    await supabase.storage.from('mini_drive_files').remove([storagePath]);
    return { success: false, error: 'Dosya kaydı oluşturulamadı: ' + dbError.message };
  }

  // Kota güncellemesi (DB trigger trg_update_storage_on_file_change tetiklenir)
  revalidatePath('/drive');
  if (folderId) revalidatePath(`/folder/${folderId}`);

  return { success: true, message: 'Dosya başarıyla yüklendi.', data: newFile };
}

/**
 * Dosyayı Çöp Kutusuna Taşıma (Yalnızca Sahibi Silebilir)
 */
export async function trashFile(fileId: string): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const { data: file } = await supabase
    .from('files')
    .select('user_id, folder_id')
    .eq('id', fileId)
    .single();

  if (!file) {
    return { success: false, error: 'Dosya bulunamadı.' };
  }

  if (file.user_id !== user.id) {
    return { success: false, error: 'Dosyayı yalnızca sahibi silebilir.' };
  }

  const { error } = await supabase
    .from('files')
    .update({ is_trashed: true, trashed_at: new Date().toISOString() })
    .eq('id', fileId);

  if (error) {
    return { success: false, error: 'Dosya çöp kutusuna taşınamadı: ' + error.message };
  }

  revalidatePath('/drive');
  if (file.folder_id) revalidatePath(`/folder/${file.folder_id}`);
  revalidatePath('/trash');

  return { success: true, message: 'Dosya çöp kutusuna taşındı.' };
}

/**
 * Dosya Yeniden Adlandırma (Sahibi veya Düzenleyici yapabilir)
 */
export async function renameFile(fileId: string, newName: string): Promise<ActionResponse> {
  const rawTrimmed = newName?.trim();
  if (!rawTrimmed) {
    return { success: false, error: 'Dosya adı boş olamaz.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const perm = await checkFilePermission(fileId, user.id, user.email || '');
  if (!perm || (perm !== 'owner' && perm !== 'editor')) {
    return { success: false, error: 'Dosyayı yeniden adlandırma yetkiniz yok.' };
  }

  const { data: file } = await supabase
    .from('files')
    .select('name, folder_id, user_id')
    .eq('id', fileId)
    .single();

  if (!file) {
    return { success: false, error: 'Dosya bulunamadı.' };
  }

  // Orijinal uzantıyı koru
  const originalExt = file.name.includes('.') ? file.name.substring(file.name.lastIndexOf('.')) : '';
  let finalName = sanitizeFilename(rawTrimmed);
  if (originalExt && !finalName.endsWith(originalExt)) {
    finalName = finalName + originalExt;
  }

  // Aynı konumda aynı isimde dosya var mı kontrolü
  let dupQuery = supabase
    .from('files')
    .select('id')
    .eq('user_id', file.user_id)
    .ilike('name', finalName)
    .eq('is_trashed', false)
    .neq('id', fileId);

  if (file.folder_id) {
    dupQuery = dupQuery.eq('folder_id', file.folder_id);
  } else {
    dupQuery = dupQuery.is('folder_id', null);
  }

  const { data: existing } = await dupQuery;
  if (existing && existing.length > 0) {
    return { success: false, error: 'Bu konumda aynı isimde başka bir dosya mevcut.' };
  }

  const { error } = await supabase
    .from('files')
    .update({ name: finalName, updated_at: new Date().toISOString() })
    .eq('id', fileId);

  if (error) {
    return { success: false, error: 'Yeniden adlandırma başarısız: ' + error.message };
  }

  revalidatePath('/drive');
  if (file.folder_id) revalidatePath(`/folder/${file.folder_id}`);
  return { success: true, message: 'Dosya yeniden adlandırıldı.' };
}

/**
 * Dosya Taşıma (Sahibi veya Düzenleyici yapabilir)
 */
export async function moveFile(
  fileId: string,
  newFolderId: string | null
): Promise<ActionResponse> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  // Dosya üzerindeki yetki
  const perm = await checkFilePermission(fileId, user.id, user.email || '');
  if (!perm || (perm !== 'owner' && perm !== 'editor')) {
    return { success: false, error: 'Dosyayı taşıma yetkiniz yok.' };
  }

  // Hedef klasör üzerindeki yetki
  if (newFolderId) {
    const targetPerm = await checkFolderPermission(newFolderId, user.id, user.email || '');
    if (!targetPerm || (targetPerm !== 'owner' && targetPerm !== 'editor')) {
      return { success: false, error: 'Hedef klasöre taşıma yetkiniz yok.' };
    }
  }

  const { data: file } = await supabase
    .from('files')
    .select('folder_id')
    .eq('id', fileId)
    .single();

  const { error } = await supabase
    .from('files')
    .update({ folder_id: newFolderId, updated_at: new Date().toISOString() })
    .eq('id', fileId);

  if (error) {
    return { success: false, error: 'Taşıma işlemi başarısız: ' + error.message };
  }

  revalidatePath('/drive');
  if (file?.folder_id) revalidatePath(`/folder/${file.folder_id}`);
  if (newFolderId) revalidatePath(`/folder/${newFolderId}`);

  return { success: true, message: 'Dosya başarıyla taşındı.' };
}

/**
 * Dosya İçin Güvenli Kısa Süreli Signed URL Üretme (Önizleme veya İndirme İçin)
 * - Public URL verilmez!
 * - Sunucu tarafı yetki doğrulaması yapılır!
 * - 60 saniyelik geçici signed URL üretilir.
 */
export async function getFileSignedUrl(
  fileId: string,
  download = false
): Promise<ActionResponse<{ signedUrl: string; filename: string; mimeType: string }>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  // Yetki kontrolü (Sahibi, izinli kullanıcı veya klasör paylaşımı)
  const perm = await checkFilePermission(fileId, user.id, user.email || '');
  if (!perm) {
    return { success: false, error: 'Bu dosyaya erişim yetkiniz bulunmamaktadır.' };
  }

  const { data: file } = await supabase
    .from('files')
    .select('name, storage_path, mime_type')
    .eq('id', fileId)
    .single();

  if (!file) {
    return { success: false, error: 'Dosya bulunamadı.' };
  }

  // Son erişilenlere ekle / güncelle
  await supabase
    .from('recent_access')
    .upsert({
      user_id: user.id,
      file_id: fileId,
      accessed_at: new Date().toISOString(),
    });

  // Supabase Storage'dan 1 dakikalık imzalı URL üret
  const downloadParam = download ? { download: file.name } : {};
  const { data: signedData, error: signError } = await supabase.storage
    .from('mini_drive_files')
    .createSignedUrl(file.storage_path, 60, downloadParam);

  if (signError || !signedData?.signedUrl) {
    return { success: false, error: 'Dosya bağlantısı oluşturulamadı: ' + signError?.message };
  }

  return {
    success: true,
    data: {
      signedUrl: signedData.signedUrl,
      filename: file.name,
      mimeType: file.mime_type,
    },
  };
}

/**
 * Dosyayı Yıldızla / Yıldızı Kaldır
 */
export async function toggleStarItem(
  itemType: 'file' | 'folder',
  itemId: string
): Promise<ActionResponse<{ isStarred: boolean }>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const query = supabase
    .from('starred_items')
    .select('id')
    .eq('user_id', user.id)
    .eq('item_type', itemType);

  if (itemType === 'file') {
    query.eq('file_id', itemId);
  } else {
    query.eq('folder_id', itemId);
  }

  const { data: existing } = await query.single();

  if (existing) {
    await supabase.from('starred_items').delete().eq('id', existing.id);
    revalidatePath('/starred');
    revalidatePath('/drive');
    return { success: true, data: { isStarred: false }, message: 'Yıldız kaldırıldı.' };
  } else {
    await supabase.from('starred_items').insert({
      user_id: user.id,
      item_type: itemType,
      file_id: itemType === 'file' ? itemId : null,
      folder_id: itemType === 'folder' ? itemId : null,
    });
    revalidatePath('/starred');
    revalidatePath('/drive');
    return { success: true, data: { isStarred: true }, message: 'Yıldızlara eklendi.' };
  }
}
