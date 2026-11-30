/**
 * Mini Drive Güvenlik ve Doğrulama Araçları
 * - Gerçek dosya içeriği (magic bytes) MIME doğrulaması
 * - Dosya boyutu ve kota kontrolleri
 * - Path traversal (../) ve dosya adı temizleme
 */

export const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3 MB in bytes
export const MAX_STORAGE_LIMIT = 20 * 1024 * 1024; // 20 MB in bytes

export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;

export type AllowedMimeType = typeof ALLOWED_MIME_TYPES[number];

/**
 * Dosya adını güvenli hale getirir:
 * Path traversal (../, ..\\), geçersiz karakterler ve kontrol karakterlerini temizler.
 */
export function sanitizeFilename(filename: string): string {
  if (!filename) return 'adsiz_dosya';
  
  // Dosya adının sadece son bileşenini al (path stripping)
  let clean = filename.replace(/^.*[\\/]/, '');
  
  // Kontrol karakterlerini ve tehlikeli karakterleri temizle
  clean = clean.replace(/[\x00-\x1f\x80-\x9f<>:"/\\|?*]/g, '_');
  
  // Noktalarla başlayan gizli dosya durumunu engelle
  clean = clean.replace(/^\.+/, '');
  
  // Çift boşlukları ve alt çizgileri sadeleştir
  clean = clean.trim();
  
  if (!clean || clean.length === 0) {
    clean = 'dosya_' + Date.now();
  }
  
  // Maksimum 150 karakter
  if (clean.length > 150) {
    const ext = clean.substring(clean.lastIndexOf('.'));
    clean = clean.substring(0, 140) + ext;
  }
  
  return clean;
}

/**
 * Dosya içeriğinin ilk baytlarını (Magic Bytes) kontrol ederek
 * uzantı sahteciliğine karşı gerçek MIME türünü tespit eder.
 */
export async function detectFileMimeType(buffer: ArrayBuffer | Uint8Array): Promise<AllowedMimeType | null> {
  const bytes = new Uint8Array(buffer instanceof ArrayBuffer ? buffer : buffer.buffer);
  
  if (bytes.length < 4) return null;

  // 1. JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // 2. PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // 3. PDF: 25 50 44 46 (%PDF)
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  ) {
    return 'application/pdf';
  }

  // 4. WEBP: RIFF....WEBP (52 49 46 46 .... 57 45 42 50)
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

/**
 * Format bytes to human readable format (KB, MB)
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}
