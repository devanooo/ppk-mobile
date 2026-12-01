/**
 * Klasifikasi alasan izin untuk pengembangan (T-045).
 *
 * Dipakai saat `EXPO_PUBLIC_AI_MOCK=1`. Hasilnya deterministik supaya UI dan
 * jalur penyimpanan bisa diuji tanpa memanggil jaringan maupun memakai kuota.
 *
 * Kategori mengikuti BR-S4-26: `izin`, `alpha`, `sakit`. Daftar lama
 * (`keadaan-keluarga`, `kegiatan-kampus`, `lainnya`) diganti karena kategori
 * resmi Sprint 4 hanya tiga. Alasan tanpa kata kunci jatuh ke `izin`, yang
 * secara makna adalah izin umum.
 *
 * Modul ini sengaja tidak punya impor runtime: `src/lib/ai-logic.assert.mjs`
 * mengimpornya langsung lewat Node. Tipe diambil sebagai `import type`
 * (dihapus saat transpilasi) supaya daftar kategori tetap satu sumber di
 * `ai-klien.ts`.
 */

import type { KategoriIzinKlien } from './ai-klien';

const KATA_KUNCI: { kategori: KategoriIzinKlien; kata: string[] }[] = [
  {
    kategori: 'sakit',
    kata: ['sakit', 'demam', 'opname', 'rumah sakit', 'dokter', 'vaksin', 'klinik'],
  },
  {
    kategori: 'alpha',
    kata: ['lupa', 'kesiangan', 'tidak bisa hadir', 'tanpa keterangan', 'males', 'malas'],
  },
];

const KATEGORI_BAWAAN: KategoriIzinKlien = 'izin';

export function klasifikasiAlasanMock(alasan: string): KategoriIzinKlien {
  const teks = String(alasan ?? '').toLowerCase();

  for (const { kategori, kata } of KATA_KUNCI) {
    if (kata.some((potongan) => teks.includes(potongan))) {
      return kategori;
    }
  }

  return KATEGORI_BAWAAN;
}
