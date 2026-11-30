// Pemeriksaan otomatis pemetaan respons AI dan mock klasifikasi alasan.
//
// Jalankan: node src/lib/ai-logic.assert.mjs
//
// Pola sama dengan src/store/session-logic.assert.mjs: Node menjalankan
// TypeScript secara langsung, jadi modul diimpor dengan ekstensi eksplisit.
//
// Sejak DVN-19, pemanggilan AI pindah ke server: pengambilan kategori ada di
// `server/lib/ai.js` (diuji `server/ai.assert.mjs`) dan kontrak klien di
// `ai-klien.ts`. Berkas ini tinggal menguji mock (pengembangan tanpa kuota)
// dan memastikan daftar kategori klien tetap tiga.

import { klasifikasiAlasanMock } from './ai-mock.ts';
import { KATEGORI_IZIN_KLIEN } from './ai-klien.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// 1. Kategori resmi BR-S4-26: izin, alpha, sakit.
pastikan(KATEGORI_IZIN_KLIEN.length === 3, 'tepat tiga kategori');
pastikan(KATEGORI_IZIN_KLIEN.includes('izin'), 'izin terdaftar');
pastikan(KATEGORI_IZIN_KLIEN.includes('alpha'), 'alpha terdaftar');
pastikan(KATEGORI_IZIN_KLIEN.includes('sakit'), 'sakit terdaftar');

// 2. Mock mendeteksi sakit.
pastikan(klasifikasiAlasanMock('saya sakit demam') === 'sakit', 'kata sakit terdeteksi');
pastikan(klasifikasiAlasanMock('opname rumah sakit') === 'sakit', 'opname terdeteksi');
pastikan(klasifikasiAlasanMock('SAKIT') === 'sakit', 'tidak peka huruf besar');

// 3. Mock mendeteksi alpha.
pastikan(klasifikasiAlasanMock('saya lupa jadwal') === 'alpha', 'kata lupa terdeteksi');
pastikan(klasifikasiAlasanMock('kesiangan') === 'alpha', 'kesiangan terdeteksi');

// 4. Alasan lain jatuh ke izin, bukan kategori di luar daftar.
pastikan(klasifikasiAlasanMock('ada acara keluarga') === 'izin', 'keluarga jadi izin');
pastikan(klasifikasiAlasanMock('mewakili kampus di lomba') === 'izin', 'lomba jadi izin');
pastikan(klasifikasiAlasanMock('alasan lain') === 'izin', 'tanpa kata kunci jadi izin');

// 5. Mock selalu menghasilkan kategori resmi, tidak pernah kosong.
for (const teks of ['', '   ', 'apa saja', '???', 'x'.repeat(500)]) {
  pastikan(
    KATEGORI_IZIN_KLIEN.includes(klasifikasiAlasanMock(teks)),
    `mock(${JSON.stringify(teks).slice(0, 12)}) harus menghasilkan kategori resmi`,
  );
}

// 6. Masukan aneh tidak melempar.
pastikan(
  KATEGORI_IZIN_KLIEN.includes(klasifikasiAlasanMock(undefined)),
  'undefined tidak melempar',
);
pastikan(
  KATEGORI_IZIN_KLIEN.includes(klasifikasiAlasanMock(null)),
  'null tidak melempar',
);

console.log(`LULUS: ${jumlah} pemeriksaan`);
