# Mini Drive — BTÖ-303 Ara Uygulama 6

Modern, güvenli, tam özellikli ve Vercel üzerinde yayınlanmaya hazır SaaS bulut dosya ve klasör yönetim sistemi (Google Drive & OneDrive standardında).

---

## 🌟 Proje Özeti ve Mimari

Bu uygulama, **BTÖ-303 Ara Uygulama 6: Mini Drive** yönergesinde belirtilen tüm teknik ve tasarım isterlerine uygun olarak geliştirilmiştir.

- **Frontend & Mimari:** Next.js (App Router), TypeScript, Tailwind CSS (v4), Lucide Icons, Sonner (Modern Toast).
- **Veritabanı & Yetkilendirme:** Supabase PostgreSQL, Row Level Security (RLS) politikaları, Trigger ve Fonksiyonlar.
- **Kimlik Doğrulama:** Supabase Auth (Bcrypt hashlenmiş şifreler, e-posta tekilliği, session yönetimi).
- **Bulut Depolama:** Supabase Storage (Özel/Private `mini_drive_files` bucket'ı, kısa süreli 60s signed URL'ler, public URL engeli).
- **Yayınlama Hedefi:** Vercel (Sunucusuz mimariye %100 uyumlu, disk bağımsızlığı).

---

## 👥 Değerlendirme Demo Hesapları

Uygulamanın giriş sayfasında (`/login`) önceden yapılandırılmış ve tek tıkla test edilebilen değerlendirme hesapları bulunmaktadır:

| Rol | E-posta | Şifre | Açıklama & Yetkiler |
| :--- | :--- | :--- | :--- |
| **Hesap A (Sahip)** | `a@demo.com` | `Demo1234` | Ana dizin, iç içe 3 seviyeli klasör yapısı, örnek dosyalar, B ile paylaşılan klasör. |
| **Hesap B (Paylaşılan)** | `b@demo.com` | `Demo1234` | Kendisiyle paylaşılan klasör ve dosyaları görüntüleme, indirme ve izin verilen klasöre dosya yükleme/adlandırma. |

---

## 🚀 Kurulum ve Yerel Çalıştırma

### 1. Depoyu İndirin ve Bağımlılıkları Kurun
```bash
cd mini-drive
npm install
```

### 2. Ortam Değişkenlerini Tanımlayın
`.env.example` dosyasını referans alarak `.env.local` oluşturun:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key # (Opsiyonel / Seed için)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Supabase Veritabanı ve Depolama Kurulumu
1. Supabase kontrol panelinizde (`https://supabase.com`) yeni bir proje oluşturun.
2. Sol menüden **SQL Editor** sayfasına gidin.
3. Projede yer alan `supabase/migrations/01_schema.sql` dosyasının içeriğini yapıştırıp **RUN** butonuna basın. (Tablolar, indeksler, RLS politikaları, kota trigger'ları ve storage bucket'ı otomatik oluşturulur).
4. Ardından `supabase/seed.sql` dosyasının içeriğini yapıştırıp **RUN** butonuna basarak Demo Hesap A, Hesap B, klasör ağacı ve örnek verileri tek seferde ekleyin.

*(İsteğe bağlı olarak ortam değişkenlerinizi girdikten sonra `npm run seed` komutu ile de demo hesapları oluşturabilirsiniz).*

### 4. Geliştirme Sunucusunu Başlatın
```bash
npm run dev
```
Tarayıcınızda `http://localhost:3000` adresini açarak uygulamayı kullanmaya başlayabilirsiniz.

---

## 🔒 Güvenlik ve Doğrulama Standartları

- **Gerçek MIME Türü Doğrulaması:** Dosya uzantısı yerine dosya baytları (**Magic Bytes**) okunarak yalnızca gerçek JPG, PNG, WEBP ve PDF içeriklerinin yüklenmesi garanti edilir (`detectFileMimeType`). Sahte uzantılı dosyalar sunucuda reddedilir.
- **Kota Denetimi:** Her kullanıcı için maksimum **20 MB** kota uygulanır. Dosya yüklemesi sırasında mevcut depolama + yeni dosya boyutu kontrol edilir, aşım durumunda yükleme engellenir.
- **Dosya Boyutu Sınırı:** Dosya başına en fazla **3 MB** sınırı sunucu tarafında denetlenir.
- **Path Traversal & İsim Güvenliği:** `sanitizeFilename` fonksiyonu ile `../`, `..\`, null byte ve geçersiz karakterler temizlenir. Aynı klasörde aynı isimde dosya veya klasör oluşumu engellenir (`dosya (1).pdf` şeklinde güvenle adlandırılır).
- **Gizli/Private Depolama:** Dosyaların herkese açık doğrudan URL'leri bulunmaz. Erişilecek dosyalar için sunucu üzerinden kimlik ve yetki doğrulaması yapılarak 60 saniyelik geçici **Signed URL** üretilir.
- **Hiyerarşi Koruması:** Bir klasörün kendi içine veya kendi alt klasörlerine taşınması veritabanı trigger'ı ve sunucu fonksiyonu seviyesinde engellenir (`check_folder_circular_dependency`).

---

## 📐 Modül Yetki Matrisi

| Eylem | Sahip (Owner) | Düzenleyici (Editor) | Görüntüleyici (Viewer) | Yetkisiz Kullanıcı |
| :--- | :---: | :---: | :---: | :---: |
| Görüntüleme & İndirme | ✅ | ✅ | ✅ | ❌ |
| Dosya Yükleme | ✅ | ✅ | ❌ | ❌ |
| Yeniden Adlandırma | ✅ | ✅ | ❌ | ❌ |
| Klasör/Dosya Taşıma | ✅ | ✅ | ❌ | ❌ |
| Çöp Kutusuna Gönder / Sil | ✅ | ❌ | ❌ | ❌ |
| Paylaşım Yönetimi | ✅ | ❌ | ❌ | ❌ |

---

## 🌐 Vercel Üzerinde Yayınlama (Deployment)

1. Projeyi GitHub veya GitLab deponuza push edin.
2. Vercel kontrol paneline (`https://vercel.com`) gidin ve **Add New Project** seçeneğini seçin.
3. Proje ayarlarında **Environment Variables** bölümüne şu değişkenleri ekleyin:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (isteğe bağlı)
   - `NEXT_PUBLIC_APP_URL` (Vercel domaininiz, örn: `https://mini-drive.vercel.app`)
4. **Deploy** butonuna tıklayın.

### Neden Supabase Storage Seçildi? (Hakkında Sayfası Özeti)
> *Vercel sunucusuz (serverless) çalışma ortamı yerel disk üzerinde kalıcı dosya saklamaya izin vermediği için, dosyaların dağıtık ve kalıcı olarak korunması amacıyla harici bir bulut nesne depolama servisi zorunludur. Supabase Storage, PostgreSQL veritabanımız ile entegre Row Level Security (RLS) güvenlik politikalarını, doğrudan kısa süreli imzalı bağlantıları (signed URL) ve yüksek ölçeklenebilirliği tek bir ekosistemde sunarak en güvenli ve kesintisiz Vercel uyumluluğunu sağlar.*
