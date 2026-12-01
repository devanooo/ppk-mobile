// Aturan Midtrans yang murni (CommonJS).
//
// Dipisah dari `api/midtrans-webhook.js` supaya bisa diperiksa tanpa Firebase
// dan tanpa jaringan, sama seperti `server/lib/denda.js`.
//
// Signature memakai SHA512(`order_id` + `status_code` + `gross_amount` +
// Server Key), sesuai dokumentasi Midtrans. Tanpa Server Key, tidak ada
// signature yang sah — jangan sampai callback diproses tanpa kunci.

const crypto = require('crypto');

/**
 * Midtrans menolak `item_details[].id` dan `.name` lebih dari 50 karakter
 * dengan galat "Item is too long", lalu total item tidak lagi sama dengan
 * `gross_amount`. Id tagihan memuat sesiId + uid sehingga bisa melewati batas
 * (contoh: `denda_seed_sesi_003_02_<uid 28 char>` = 51 karakter), jadi id item
 * dipakai tetap dan pendek — nilainya hanya label di dashboard Midtrans.
 */
const BATAS_ITEM_MIDTRANS = 50;
const ID_ITEM_DENDA = 'denda';
const NAMA_ITEM_DENDA = 'Denda keterlambatan praktikum';

function susunItemDenda(nominal) {
  const harga = Math.round(Number(nominal));

  return [
    {
      id: ID_ITEM_DENDA.slice(0, BATAS_ITEM_MIDTRANS),
      price: harga,
      quantity: 1,
      name: NAMA_ITEM_DENDA.slice(0, BATAS_ITEM_MIDTRANS),
    },
  ];
}

// Lunas. `capture` hanya lunas bila fraud check lolos.
const STATUS_LUNAS = new Set(['settlement']);
const STATUS_GAGAL = new Set(['deny', 'cancel', 'expire', 'failure']);

function signatureSah(
  { order_id, status_code, gross_amount, signature_key },
  serverKey = process.env.MIDTRANS_SERVER_KEY,
) {
  if (!serverKey || !signature_key) return false;
  if (typeof order_id !== 'string' || typeof status_code !== 'string') {
    return false;
  }
  if (gross_amount === undefined || gross_amount === null) return false;

  const diharapkan = crypto
    .createHash('sha512')
    .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
    .digest('hex');

  // Perbandingan waktu-tetap supaya signature tidak bisa ditebak dari timing.
  const a = Buffer.from(diharapkan);
  const b = Buffer.from(String(signature_key));

  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Status Midtrans menjadi salah satu dari `pending`, `success`, `failed`. */
function petakanStatus({ transaction_status, fraud_status } = {}) {
  if (transaction_status === 'capture') {
    return fraud_status === 'accept' ? 'success' : 'pending';
  }

  if (STATUS_LUNAS.has(transaction_status)) return 'success';
  if (STATUS_GAGAL.has(transaction_status)) return 'failed';

  return 'pending';
}

/**
 * Menentukan apakah status pembayaran mengubah status tagihan.
 *
 * Fungsi ini sengaja hanya mengembalikan status tagihan. Status kehadiran ada di
 * subcollection `sesi/{sesiId}/presensi`, yang tidak pernah disentuh webhook
 * (BR-S4-17: pembayaran tidak mengubah status kehadiran).
 */
function aksiUntukTagihan({ statusTagihan, statusBayar }) {
  // Tagihan lunas bersifat final; tidak mundur karena callback telat.
  if (statusTagihan === 'dibayar') {
    return { ubahTagihan: false };
  }

  if (statusBayar === 'success') {
    return { ubahTagihan: true, statusBaru: 'dibayar' };
  }

  if (statusBayar === 'failed') {
    return { ubahTagihan: true, statusBaru: 'gagal' };
  }

  return { ubahTagihan: false };
}

module.exports = { aksiUntukTagihan, petakanStatus, signatureSah, susunItemDenda };
