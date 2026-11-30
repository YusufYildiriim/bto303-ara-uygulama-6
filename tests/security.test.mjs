import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeFilename,
  detectFileMimeType,
  MAX_FILE_SIZE,
  MAX_STORAGE_LIMIT,
  formatBytes,
} from '../lib/utils/security.ts';

describe('Mini Drive Güvenlik ve Doğrulama Testleri', () => {
  it('Dosya boyutu ve kota limitleri doğru tanımlanmalı', () => {
    assert.equal(MAX_FILE_SIZE, 3 * 1024 * 1024, 'Maksimum dosya boyutu 3 MB olmalıdır');
    assert.equal(MAX_STORAGE_LIMIT, 20 * 1024 * 1024, 'Maksimum kota 20 MB olmalıdır');
  });

  it('Path traversal (../../) ve tehlikeli karakterleri dosya adından temizlemeli', () => {
    const malicious1 = '../../../etc/passwd';
    const clean1 = sanitizeFilename(malicious1);
    assert.equal(clean1, 'passwd', 'Path traversal dizinleri temizlenmelidir');

    const malicious2 = '..\\..\\windows\\system32\\cmd.exe';
    const clean2 = sanitizeFilename(malicious2);
    assert.equal(clean2, 'cmd.exe', 'Ters slash path traversal temizlenmelidir');

    const specialChars = 'rapor:2026*final?.pdf';
    const cleanSpecial = sanitizeFilename(specialChars);
    assert.ok(!cleanSpecial.includes(':'), 'Özel karakterler temizlenmelidir');
    assert.ok(!cleanSpecial.includes('*'), 'Özel karakterler temizlenmelidir');
    assert.ok(!cleanSpecial.includes('?'), 'Özel karakterler temizlenmelidir');
  });

  it('Format bytes fonksiyonu doğru formatlamalı', () => {
    assert.equal(formatBytes(0), '0 B');
    assert.equal(formatBytes(1024), '1 KB');
    assert.equal(formatBytes(1024 * 1024), '1 MB');
    assert.equal(formatBytes(20 * 1024 * 1024), '20 MB');
  });

  it('Magic Bytes ile gerçek PDF dosyasını doğrulamalı (%PDF)', async () => {
    // PDF Magic Bytes: %PDF- (25 50 44 46)
    const pdfBuffer = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    const detected = await detectFileMimeType(pdfBuffer);
    assert.equal(detected, 'application/pdf');
  });

  it('Magic Bytes ile gerçek PNG dosyasını doğrulamalı', async () => {
    // PNG Magic Bytes: 89 50 4E 47 0D 0A 1A 0A
    const pngBuffer = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const detected = await detectFileMimeType(pngBuffer);
    assert.equal(detected, 'image/png');
  });

  it('Magic Bytes ile gerçek JPEG dosyasını doğrulamalı', async () => {
    // JPEG Magic Bytes: FF D8 FF
    const jpegBuffer = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const detected = await detectFileMimeType(jpegBuffer);
    assert.equal(detected, 'image/jpeg');
  });

  it('Magic Bytes ile sahte uzantılı dosyayı (örn. .pdf yapılmış exe/metin) reddetmeli', async () => {
    // Düz metin veya exe byte'ları:
    const fakeBuffer = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03]); // MZ header
    const detected = await detectFileMimeType(fakeBuffer);
    assert.equal(detected, null, 'İzin verilmeyen veya sahte dosya türü reddedilmelidir');
  });
});
