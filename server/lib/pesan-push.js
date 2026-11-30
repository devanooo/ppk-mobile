// Penyusunan pesan Expo Push dengan tampilan Android (DVN-28, DVN-29).
//
// Modul murni supaya bisa diperiksa `node server/pesan-push.assert.mjs`.
// Pengiriman tetap di `api/notifikasi.js`.
//
// Expo Push API menerima `richContent.image` sebagai gambar besar di Android.
// Gambar harus URL publik: perangkat mengunduhnya sendiri, aset lokal di server
// tidak pernah sampai ke perangkat.

const JALUR_LOGO = '/api/assets/logo-praktikumku.png';

/**
 * URL logo PraktikumKU yang bisa diakses perangkat.
 *
 * Bila `EXPO_PUBLIC_ASET_URL` tidak diatur, `null` dikembalikan dan pesan tetap
 * terkirim tanpa logo. Notifikasi tidak boleh gagal hanya karena aset tidak siap.
 *
 * @param {string|undefined} dasarUrl URL endpoint notifikasi, mis. https://xxx.vercel.app
 * @returns {string|null}
 */
function urlLogoPraktikumku(dasarUrl) {
  if (typeof dasarUrl !== 'string' || !dasarUrl.startsWith('https://')) {
    return null;
  }

  return `${dasarUrl.replace(/\/$/, '')}${JALUR_LOGO}`;
}

/**
 * Menyusun satu pesan Expo Push.
 *
 * @param {{token: string, judul: string, isi: string, data: object, urlAset?: string|null}} masukan
 */
function buatPesanPush({ token, judul, isi, data, urlAset = undefined }) {
  const pesan = {
    to: token,
    title: judul,
    body: isi,
    sound: 'default',
    channelId: 'praktikum',
    priority: 'high',
    data: data || {},
  };

  // Logo hanya disertakan bila URL publiknya tersedia.
  const gambar = urlAset === undefined ? urlLogoPraktikumku(process.env.EXPO_PUBLIC_ASET_URL) : urlAset;

  if (gambar) {
    pesan.richContent = { image: gambar };
  }

  return pesan;
}

module.exports = { JALUR_LOGO, buatPesanPush, urlLogoPraktikumku };
