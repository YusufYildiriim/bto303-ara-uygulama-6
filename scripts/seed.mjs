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
  console.log(`
========================================================================
BİLGİLENDİRME: Supabase Ortam Değişkenleri
------------------------------------------------------------------------
Seed komutunu çalıştırmadan önce lütfen .env.local dosyanıza geçerli
NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY anahtarlarınızı ekleyin.

VEYA Supabase Dashboard -> SQL Editor alanına girip:
  supabase/migrations/01_schema.sql
  supabase/seed.sql
dosyalarını yapıştırarak tek tıkla şemanızı ve demo hesaplarınızı kurabilirsiniz!
========================================================================
`);
  process.exit(0);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function runSeed() {
  console.log('Demo hesaplar ve veriler kuruluyor...');

  // 1. User A
  const { data: userA, error: errA } = await supabase.auth.admin.createUser({
    email: 'a@demo.com',
    password: 'Demo1234',
    email_confirm: true,
    user_metadata: { full_name: 'Ahmet Yılmaz' },
  });

  if (errA && !errA.message.includes('already registered')) {
    console.error('User A oluşturma hatası:', errA.message);
  } else {
    console.log('✓ Hesap A hazır (a@demo.com / Demo1234)');
  }

  // 2. User B
  const { data: userB, error: errB } = await supabase.auth.admin.createUser({
    email: 'b@demo.com',
    password: 'Demo1234',
    email_confirm: true,
    user_metadata: { full_name: 'Burak Demir' },
  });

  if (errB && !errB.message.includes('already registered')) {
    console.error('User B oluşturma hatası:', errB.message);
  } else {
    console.log('✓ Hesap B hazır (b@demo.com / Demo1234)');
  }

  console.log('✓ Seed işlemi tamamlandı.');
}

runSeed().catch(console.error);
