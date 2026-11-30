'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export interface AuthActionResult {
  success: boolean;
  error?: string;
  message?: string;
}

/**
 * Kullanıcı Kaydı (Ad Soyad, E-posta, Şifre)
 */
export async function registerUser(formData: FormData): Promise<AuthActionResult> {
  const fullName = (formData.get('fullName') as string)?.trim();
  const email = (formData.get('email') as string)?.trim().toLowerCase();
  const password = formData.get('password') as string;

  if (!fullName || !email || !password) {
    return { success: false, error: 'Lütfen tüm alanları doldurunuz.' };
  }

  if (fullName.length < 2) {
    return { success: false, error: 'Ad Soyad en az 2 karakter olmalıdır.' };
  }

  if (password.length < 6) {
    return { success: false, error: 'Şifre en az 6 karakter olmalıdır.' };
  }

  const supabase = await createClient();

  // Supabase Auth SignUp
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });

  if (error) {
    if (error.message.includes('already registered') || error.message.includes('User already registered')) {
      return { success: false, error: 'Bu e-posta adresiyle kayıtlı bir hesap zaten bulunmaktadır.' };
    }
    return { success: false, error: `Kayıt başarısız: ${error.message}` };
  }

  // Profile tablosuna da garanti olarak kaydet/güncelle
  if (data.user) {
    await supabase.from('profiles').upsert({
      id: data.user.id,
      email: email,
      full_name: fullName,
      storage_used: 0,
      storage_limit: 20971520, // 20 MB
    });
  }

  return { success: true, message: 'Hesabınız başarıyla oluşturuldu! Yönlendiriliyorsunuz...' };
}

/**
 * Kullanıcı Girişi
 */
export async function loginUser(formData: FormData): Promise<AuthActionResult> {
  const email = (formData.get('email') as string)?.trim().toLowerCase();
  const password = formData.get('password') as string;

  if (!email || !password) {
    return { success: false, error: 'E-posta ve şifre zorunludur.' };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { 
      success: false, 
      error: 'Geçersiz e-posta veya şifre. Lütfen bilgilerinizi kontrol ediniz.' 
    };
  }

  return { success: true, message: 'Giriş başarılı! Yönlendiriliyorsunuz...' };
}

/**
 * Kullanıcı Çıkışı
 */
export async function logoutUser() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}

/**
 * Mevcut Profil Bilgilerini Getir
 */
export async function getCurrentProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) {
    // If not found, create fallback profile
    const newProfile = {
      id: user.id,
      email: user.email || '',
      full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Kullanıcı',
      storage_used: 0,
      storage_limit: 20971520,
    };
    await supabase.from('profiles').upsert(newProfile);
    return newProfile;
  }

  return profile;
}

/**
 * Profil Adını Güncelle
 */
export async function updateProfileName(fullName: string): Promise<AuthActionResult> {
  const trimmed = fullName?.trim();
  if (!trimmed || trimmed.length < 2) {
    return { success: false, error: 'Ad Soyad en az 2 karakter olmalıdır.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ full_name: trimmed, updated_at: new Date().toISOString() })
    .eq('id', user.id);

  if (profileError) {
    return { success: false, error: 'Profil güncellenemedi: ' + profileError.message };
  }

  await supabase.auth.updateUser({
    data: { full_name: trimmed },
  });

  revalidatePath('/profile');
  revalidatePath('/drive');
  return { success: true, message: 'Profil adı başarıyla güncellendi.' };
}

/**
 * Hesabı ve Kullanıcıya Ait Tüm Verileri Kalıcı Olarak Sil
 */
export async function deleteUserAccount(): Promise<AuthActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: 'Oturum açmanız gerekmektedir.' };
  }

  const userId = user.id;

  // 1. Kullanıcının Supabase Storage'daki tüm dosyalarını bul ve sil
  const { data: userFiles } = await supabase
    .from('files')
    .select('storage_path')
    .eq('user_id', userId);

  if (userFiles && userFiles.length > 0) {
    const pathsToDelete = userFiles.map((f) => f.storage_path);
    await supabase.storage.from('mini_drive_files').remove(pathsToDelete);
  }

  // 2. Veritabanından kullanıcı profilini sil (Foreign key cascade ile folders, files, shares silinir)
  await supabase.from('profiles').delete().eq('id', userId);

  // 3. Admin yetkisi varsa auth.users tablosundan da tamamen sil
  try {
    const adminClient = createAdminClient();
    await adminClient.auth.admin.deleteUser(userId);
  } catch (err) {
    console.warn('Admin user deletion fallback:', err);
  }

  // 4. Oturumu kapat
  await supabase.auth.signOut();

  return { success: true, message: 'Hesabınız ve tüm verileriniz kalıcı olarak silindi.' };
}
