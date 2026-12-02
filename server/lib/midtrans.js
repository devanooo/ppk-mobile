// Aturan Midtrans yang murni (CommonJS).
//
// Dipisah dari `api/midtrans-webhook.js` supaya bisa diperiksa tanpa Firebase
// dan tanpa jaringan, sama seperti `server/lib/denda.js`.
//
// Signature memakai SHA512(`order_id` + `status_code` + `gross_amount` +
// Server Key), sesuai dokumentasi Midtrans. Tanpa Server Key, tidak ada
// signature yang sah — jangan sampai callback diproses tanpa kunci.

/* global Buffer */
const crypto = require('crypto');

// Lunas. `capture` hanya lunas bila fraud check lolos.
const STATUS_LUNAS = new Set(['settlement']);
const STATUS_GAGAL = new Set(['deny', 'cancel', 'expire', 'failure']);

function signatureSah(
  { order_id, status_code, gross_amount, signature_key },
  serverKey = (
    process.env.MIDTRANS_SIGNATURE_KEY ||
    process.env.MIDTRANS_SERVER_KEY ||
    ''
  ).trim(),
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

module.exports = { aksiUntukTagihan, petakanStatus, signatureSah };
