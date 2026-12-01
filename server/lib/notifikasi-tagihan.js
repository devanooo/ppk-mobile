// Perencanaan notifikasi tagihan dan pembayaran (DVN-14, DVN-15, DVN-16).
//
// Modul murni: memutuskan tipe, penerima, pesan, dan kunci idempotensi tanpa
// menyentuh Firestore. Pengiriman tetap di `api/notifikasi.js`.
//
// Tipe tagihan/pembayaran tidak butuh `sesiId` dari klien: sesi dan kelas
// dibaca server dari dokumen tagihan, sehingga klien tidak bisa mengarahkan
// notifikasi ke sesi lain.

const { kunciNotifikasi, susunPesanNotifikasi } = require('./notifikasi');

const TIPE_TAGIHAN = new Set([
  'tagihan-baru',
  'pembayaran-berhasil',
  'pembayaran-gagal',
]);

function terisi(nilai) {
  return typeof nilai === 'string' && nilai.trim().length > 0;
}

/**
 * Merencanakan satu notifikasi tagihan.
 *
 * @returns {{ok: true, tipe: string, penerima: string[], pesan: {title: string, body: string}, kunci: string, referensiId: string}
 *          | {ok: false, pesan: string}}
 */
function rencanaNotifikasiTagihan({ tipe, tagihan = {}, kelas = {}, sesi = {} } = {}) {
  if (!TIPE_TAGIHAN.has(tipe)) {
    return { ok: false, pesan: 'Tipe bukan notifikasi tagihan.' };
  }

  if (!terisi(tagihan.praktikanId)) {
    return { ok: false, pesan: 'Tagihan tidak punya praktikan.' };
  }

  if (!terisi(tagihan.id)) {
    return { ok: false, pesan: 'Tagihan tidak punya identitas.' };
  }

  // Referensi notifikasi adalah tagihan itu sendiri, bukan sesi: satu sesi bisa
  // menghasilkan beberapa tagihan untuk praktikan berbeda.
  const referensiId = tagihan.id;

  return {
    ok: true,
    tipe,
    referensiId,
    penerima: [tagihan.praktikanId],
    pesan: susunPesanNotifikasi(tipe, { kelas, sesi, tagihan }),
    kunci: kunciNotifikasi(tipe, referensiId, tagihan.praktikanId),
  };
}

/**
 * Siapa yang boleh memicu notifikasi tagihan.
 *
 * `tagihan-baru` dipicu Asprak pemilik sesi (dia yang memanggil endpoint
 * pembuatan tagihan) atau praktikan pemilik tagihan. Notifikasi pembayaran hanya
 * untuk praktikan pemilik tagihan: status pembayaran adalah urusan dia.
 */
function bolehPicuNotifikasi({
  tipe,
  tagihan = {},
  sesi = {},
  asprakAktif = [],
  uid,
} = {}) {
  if (!terisi(uid)) return false;
  if (!terisi(tagihan.praktikanId)) return false;

  if (uid === tagihan.praktikanId) return true;

  // Jalur Asprak hanya untuk tagihan baru.
  if (tipe !== 'tagihan-baru') return false;

  if (terisi(sesi.asistenId) && uid === sesi.asistenId) return true;

  return Array.isArray(asprakAktif) && asprakAktif.includes(uid);
}

module.exports = { TIPE_TAGIHAN, bolehPicuNotifikasi, rencanaNotifikasiTagihan };
