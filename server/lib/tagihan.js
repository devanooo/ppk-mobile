// Validasi relasi dan penyusunan dokumen `tagihan` (DVN-04, DVN-05, DVN-18).
//
// Kontrak mengikuti `TagihanFirestore` di `src/types/firestore.ts`:
// { praktikanId, presensiId, sesiId, kelasId, mataKuliahId, laboratoriumId,
//   nominal, alasan, status, dibuatPada, diperbaruiPada }.
//
// Modul murni: tanpa Firebase dan tanpa jaringan.

const URUT_RELASI = [
  'praktikanId',
  'presensiId',
  'sesiId',
  'kelasId',
  'laboratoriumId',
  'mataKuliahId',
];

const PESAN_TAGIHAN_SERVER = {
  praktikanId: 'Tagihan tidak bisa dibuat tanpa praktikan.',
  presensiId: 'Tagihan tidak bisa dibuat tanpa catatan presensi.',
  sesiId: 'Tagihan tidak bisa dibuat tanpa sesi.',
  kelasId: 'Tagihan tidak bisa dibuat tanpa kelas.',
  laboratoriumId: 'Tagihan tidak bisa dibuat tanpa laboratorium.',
  mataKuliahId: 'Tagihan tidak bisa dibuat tanpa mata kuliah.',
};

function terisi(nilai) {
  return typeof nilai === 'string' && nilai.trim().length > 0;
}

/**
 * Memeriksa bahwa seluruh relasi tagihan ada dan berupa string tidak kosong.
 *
 * @returns {{ok: true} | {ok: false, pesan: string, field: string}}
 */
function validasiRelasiTagihan(relasi) {
  const data = relasi && typeof relasi === 'object' ? relasi : {};

  for (const kunci of URUT_RELASI) {
    if (!terisi(data[kunci])) {
      return {
        ok: false,
        field: kunci,
        pesan: PESAN_TAGIHAN_SERVER[kunci],
      };
    }
  }

  return { ok: true };
}

const PESAN_BEBAS_DENDA =
  'Izin disetujui membebaskan denda untuk sesi ini (BR-S4-16).';

/**
 * Menyusun dokumen `tagihan` dari sesi, kelas, dan hasil perhitungan denda.
 *
 * Menolak, bukan menyimpan sebagian, bila relasi tidak lengkap atau bila izin
 * praktikan untuk sesi tersebut sudah disetujui (BR-S4-16: izin disetujui tidak
 * boleh menghasilkan tagihan baru).
 *
 * @returns {{ok: true, tagihan: object} | {ok: false, pesan: string, field?: string}}
 */
function susunTagihan({
  praktikanId,
  presensiId,
  sesiId,
  sesi = {},
  kelas = {},
  nominal,
  alasan,
  gracePeriodMenit = 15,
  izinDisetujui = false,
  statusKehadiran,
} = {}) {
  // Izin disetujui bebas denda, jadi tidak ada tagihan yang perlu disusun.
  if (izinDisetujui || statusKehadiran === 'excused-absence') {
    return { ok: false, bebasDenda: true, pesan: PESAN_BEBAS_DENDA };
  }

  // Sesi adalah lokasi fisik aktual; kelas hanya cadangan bila sesi tidak punya.
  const laboratoriumId = terisi(sesi.labId)
    ? sesi.labId
    : terisi(kelas.laboratoriumId)
      ? kelas.laboratoriumId
      : kelas.labId;

  const relasi = {
    praktikanId,
    presensiId: terisi(presensiId) ? presensiId : praktikanId,
    sesiId,
    kelasId: sesi.kelasId,
    laboratoriumId,
    mataKuliahId: kelas.mataKuliahId,
  };

  const lengkap = validasiRelasiTagihan(relasi);
  if (!lengkap.ok) return lengkap;

  const teksAlasan = terisi(alasan)
    ? alasan.trim()
    : `Terlambat lebih dari ${gracePeriodMenit} menit`;

  return {
    ok: true,
    tagihan: {
      ...relasi,
      nominal,
      alasan: teksAlasan,
      status: 'belum-dibayar',
    },
  };
}

module.exports = {
  PESAN_TAGIHAN_SERVER,
  URUT_RELASI,
  susunTagihan,
  validasiRelasiTagihan,
};
