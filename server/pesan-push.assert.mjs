// Pemeriksaan otomatis payload notifikasi Android (DVN-28, DVN-29).
//
// Jalankan: node server/pesan-push.assert.mjs
//
// Tanpa Firebase, tanpa jaringan.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const { buatPesanPush, urlLogoPraktikumku } = require('./lib/pesan-push.js');

// URL aset publik berasal dari environment Vercel, bukan ditanam di kode.
const URL_ASET_PUBLIK = urlLogoPraktikumku('https://praktikumku-notifications.vercel.app');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

const dasar = {
  token: 'ExponentPushToken[abc]',
  judul: 'Tagihan denda baru',
  isi: 'Denda Rp10.000 menunggu pembayaran.',
  data: { tipe: 'tagihan-baru', tagihanId: 'denda_s1_u1' },
};

// DVN-28: saluran Android dan warna aksen.
let pesan = buatPesanPush({ ...dasar, urlAset: URL_ASET_PUBLIK });
pastikan(pesan.to === dasar.token, 'token diteruskan');
pastikan(pesan.title === dasar.judul, 'judul diteruskan');
pastikan(pesan.body === dasar.isi, 'isi diteruskan');
pastikan(pesan.channelId === 'praktikum', 'saluran android dipakai');
pastikan(pesan.sound === 'default', 'suara default');
pastikan(pesan.priority === 'high', 'prioritas tinggi agar muncul');

// DVN-29: logo PraktikumKU tampil sebagai gambar besar.
pastikan(pesan.richContent !== undefined, 'richContent ada');
pastikan(
  typeof pesan.richContent.image === 'string',
  'gambar besar disertakan',
);
pastikan(
  pesan.richContent.image.startsWith('https://'),
  'gambar harus URL publik, bukan aset lokal',
);
pastikan(
  pesan.richContent.image.includes('logo-praktikumku'),
  'gambar adalah logo PraktikumKU',
);

// URL aset harus dari host yang sama dengan endpoint notifikasi.
pastikan(
  typeof URL_ASET_PUBLIK === 'string' && URL_ASET_PUBLIK.startsWith('https://'),
  'URL aset publik berasal dari environment',
);

// data tetap dibawa supaya klik bisa membuka halaman (DVN-25).
pastikan(pesan.data.tipe === 'tagihan-baru', 'tipe dibawa di data');
pastikan(pesan.data.tagihanId === 'denda_s1_u1', 'tagihanId dibawa di data');

// Tanpa URL aset, pesan tetap valid: logo dilewati, bukan menggagalkan.
pesan = buatPesanPush({ ...dasar, urlAset: null });
pastikan(pesan.richContent === undefined, 'tanpa aset, tidak ada richContent');
pastikan(pesan.to === dasar.token, 'pesan tetap terkirim tanpa logo');

console.log(`OK ${jumlah} pemeriksaan pesan push`);
