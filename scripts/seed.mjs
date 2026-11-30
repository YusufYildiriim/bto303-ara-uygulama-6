/**
 * BTÖ-303 Ara Uygulama 6: Demo Hesaplar ve Veri Seed Scripti
 * Çalıştırma: npm run seed
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !serviceKey || supabaseUrl.includes('placeholder')) {
  console.log('Lütfen .env.local dosyanızdaki Supabase anahtarlarını kontrol edin.');
  process.exit(1);
}

const cleanUrl = supabaseUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
const supabase = createClient(cleanUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function getOrCreateFolder(userId, parentId, name) {
  let query = supabase
    .from('folders')
    .select('*')
    .eq('user_id', userId)
    .eq('name', name)
    .eq('is_trashed', false);

  if (parentId) {
    query = query.eq('parent_id', parentId);
  } else {
    query = query.is('parent_id', null);
  }

  const { data: existing } = await query.single();
  if (existing) return existing;

  const { data: created, error } = await supabase
    .from('folders')
    .insert({
      user_id: userId,
      parent_id: parentId,
      name: name,
      is_trashed: false,
    })
    .select('*')
    .single();

  if (error) throw error;
  return created;
}

async function runSeed() {
  console.log('Demo hesaplar ve veriler kuruluyor...');

  // 1. User A (a@demo.com / Demo1234)
  const { error: errA } = await supabase.auth.admin.createUser({
    email: 'a@demo.com',
    password: 'Demo1234',
    email_confirm: true,
    user_metadata: { full_name: 'Ahmet Yılmaz' },
  });

  if (errA && !errA.message.includes('already registered')) {
    console.warn('User A uyarısı:', errA.message);
  } else {
    console.log('✓ Hesap A hazır (a@demo.com / Demo1234)');
  }

  // 2. User B (b@demo.com / Demo1234)
  const { error: errB } = await supabase.auth.admin.createUser({
    email: 'b@demo.com',
    password: 'Demo1234',
    email_confirm: true,
    user_metadata: { full_name: 'Burak Demir' },
  });

  if (errB && !errB.message.includes('already registered')) {
    console.warn('User B uyarısı:', errB.message);
  } else {
    console.log('✓ Hesap B hazır (b@demo.com / Demo1234)');
  }

  // Profilleri al
  const { data: userA } = await supabase.from('profiles').select('id').eq('email', 'a@demo.com').single();
  const { data: userB } = await supabase.from('profiles').select('id').eq('email', 'b@demo.com').single();

  if (!userA || !userB) {
    console.log('Kullanıcı profilleri hazır.');
    return;
  }

  const userAId = userA.id;
  const userBId = userB.id;

  // 3. Klasörler (3 Seviye İç İçe)
  const rootFolder = await getOrCreateFolder(userAId, null, 'Ders Notları & Projeler');
  const subFolder1 = await getOrCreateFolder(userAId, rootFolder.id, 'BTÖ-303 Web Programlama');
  const subFolder2 = await getOrCreateFolder(userAId, subFolder1.id, 'Hafta 6 Uygulama Kaynakları');
  const sharedFolder = await getOrCreateFolder(userAId, null, 'Ortak Çalışma Klasörü (B ile Paylaşılan)');

  // 4. Örnek Dosyalar
  const sampleFiles = [
    {
      user_id: userAId,
      folder_id: subFolder1.id,
      name: 'Ders_Izlencesi_2026.pdf',
      storage_path: 'demo/sample_doc.pdf',
      size: 184320,
      mime_type: 'application/pdf',
      is_trashed: false,
    },
    {
      user_id: userAId,
      folder_id: subFolder2.id,
      name: 'Proje_Mimari_Semasi.png',
      storage_path: 'demo/sample_architecture.png',
      size: 143360,
      mime_type: 'image/png',
      is_trashed: false,
    },
    {
      user_id: userAId,
      folder_id: sharedFolder.id,
      name: 'Grup_Gorev_Dagilimi.pdf',
      storage_path: 'demo/sample_tasks.pdf',
      size: 122880,
      mime_type: 'application/pdf',
      is_trashed: false,
    },
  ];

  for (const f of sampleFiles) {
    const { data: exist } = await supabase.from('files').select('id').eq('user_id', userAId).eq('name', f.name).single();
    if (!exist) {
      await supabase.from('files').insert(f);
    }
  }

  // 5. Paylaşım
  const { data: existShare } = await supabase
    .from('shares')
    .select('id')
    .eq('folder_id', sharedFolder.id)
    .eq('target_email', 'b@demo.com')
    .single();

  if (!existShare) {
    await supabase.from('shares').insert({
      owner_id: userAId,
      target_email: 'b@demo.com',
      target_user_id: userBId,
      item_type: 'folder',
      folder_id: sharedFolder.id,
      file_id: null,
      permission: 'editor',
    });
  }

  // 6. Kota güncelle
  await supabase.from('profiles').update({ storage_used: 450560 }).eq('id', userAId);

  console.log('✓ Tüm demo veriler ve yetkiler eksiksiz kuruldu.');
}

runSeed().catch(console.error);
