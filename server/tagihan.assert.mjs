// Pemeriksaan otomatis penyusunan dokumen tagihan (DVN-04, DVN-05, DVN-18).
//
// Jalankan: node server/tagihan.assert.mjs
//
// Tanpa Firebase, tanpa jaringan, tanpa credential. Menguji fungsi yang dipakai
// `api/tagihan.js`, bukan endpoint HTTP-nya.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const {
  PESAN_TAGIHAN_SERVER,
  susunTagihan,
  validasiRelasiTagihan,
} = require('./lib/tagihan.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

const sumber = {
  praktikanId: 'uid-1',
  presensiId: 'uid-1',
  sesiId: 'sesi-1',
  sesi: { kelasId: 'kelas-1', labId: 'LAB_C' },
  kelas: { labId: 'LAB_B', mataKuliahId: 'MK-1' },
  nominal: 10000,
  izinDisetujui: false,
};

// --- DVN-04: relasi wajib terisi, tidak boleh diisi string kosong ---
const lengkap = {
  praktikanId: 'uid-1',
  presensiId: 'uid-1',
  sesiId: 'sesi-1',
  kelasId: 'kelas-1',
  laboratoriumId: 'LAB_C',
  mataKuliahId: 'MK-1',
};

let hasil = validasiRelasiTagihan(lengkap);
pastikan(hasil.ok, 'relasi lengkap harus diterima');

for (const kunci of [
  'praktikanId',
  'presensiId',
  'sesiId',
  'kelasId',
  'laboratoriumId',
  'mataKuliahId',
]) {
  const kurang = validasiRelasiTagihan({ ...lengkap, [kunci]: '' });
  pastikan(!kurang.ok, `${kunci} kosong harus ditolak`);
  pastikan(
    kurang.pesan === PESAN_TAGIHAN_SERVER[kunci],
    `${kunci} kosong memakai pesan yang benar`,
  );
}

pastikan(
  !validasiRelasiTagihan({ ...lengkap, laboratoriumId: '   ' }).ok,
  'spasi ditolak',
);
pastikan(!validasiRelasiTagihan({ ...lengkap, mataKuliahId: null }).ok, 'null ditolak');
pastikan(!validasiRelasiTagihan({ ...lengkap, kelasId: 123 }).ok, 'angka ditolak');
pastikan(!validasiRelasiTagihan({}).ok, 'badan kosong ditolak');
pastikan(!validasiRelasiTagihan(undefined).ok, 'undefined ditolak');

// --- DVN-04 & DVN-05: tagihan lengkap disusun sesuai kontrak TagihanFirestore ---
hasil = susunTagihan(sumber);
pastikan(hasil.ok, 'tagihan lengkap harus bisa disusun');
pastikan(hasil.tagihan.presensiId === 'uid-1', 'presensiId terisi');
pastikan(
  hasil.tagihan.laboratoriumId === 'LAB_C',
  'laboratoriumId diambil dari sesi lebih dulu',
);
pastikan(hasil.tagihan.mataKuliahId === 'MK-1', 'mataKuliahId dari kelas');
pastikan(hasil.tagihan.kelasId === 'kelas-1', 'kelasId dari sesi');
pastikan(hasil.tagihan.nominal === 10000, 'nominal dari perhitungan denda');
pastikan(
  hasil.tagihan.alasan === 'Terlambat lebih dari 15 menit',
  'alasan bawaan terisi',
);
pastikan(hasil.tagihan.status === 'belum-dibayar', 'status awal belum dibayar');

// Sesi tanpa labId memakai laboratoriumId/labId kelas, bukan string kosong.
hasil = susunTagihan({
  ...sumber,
  sesi: { kelasId: 'kelas-1' },
});
pastikan(
  hasil.ok && hasil.tagihan.laboratoriumId === 'LAB_B',
  'laboratoriumId jatuh ke kelas',
);

// Kelas tanpa mata kuliah = relasi tidak lengkap, harus ditolak.
hasil = susunTagihan({ ...sumber, kelas: { labId: 'LAB_B' } });
pastikan(!hasil.ok, 'kelas tanpa mata kuliah harus ditolak');
pastikan(
  hasil.pesan === PESAN_TAGIHAN_SERVER.mataKuliahId,
  'pesan mata kuliah kosong',
);

// Tanpa lab sama sekali = ditolak, bukan disimpan dengan laboratoriumId kosong.
hasil = susunTagihan({
  ...sumber,
  sesi: { kelasId: 'kelas-1' },
  kelas: { mataKuliahId: 'MK-1' },
});
pastikan(!hasil.ok, 'tanpa lab harus ditolak');
pastikan(hasil.pesan === PESAN_TAGIHAN_SERVER.laboratoriumId, 'pesan lab kosong');

// --- DVN-18: izin disetujui membebaskan denda (BR-S4-16) ---
hasil = susunTagihan({ ...sumber, izinDisetujui: true });
pastikan(!hasil.ok, 'izin disetujui tidak boleh menghasilkan tagihan');
pastikan(typeof hasil.pesan === 'string' && hasil.pesan.length > 0, 'ada pesan');

// Status excused-absence juga bebas denda.
hasil = susunTagihan({ ...sumber, statusKehadiran: 'excused-absence' });
pastikan(!hasil.ok, 'excused-absence tidak boleh menghasilkan tagihan');

// Status `terlambat` TIDAK bebas denda; hanya yang dibebaskan aturan.
hasil = susunTagihan({ ...sumber, statusKehadiran: 'terlambat' });
pastikan(hasil.ok, 'status terlambat tetap ditagih');

console.log(`OK ${jumlah} pemeriksaan tagihan server`);
