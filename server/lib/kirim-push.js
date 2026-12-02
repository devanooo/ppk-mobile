// Pengiriman push notification ke Expo Push API dan pengelolaan token
// perangkat di Firestore. Dipakai bersama oleh `/api/notifikasi` dan
// `/api/midtrans-webhook`.

const admin = require('firebase-admin');

const { buatPesanPush, urlLogoPraktikumku } = require('./pesan-push');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const KOLEKSI_TOKEN = 'tokenPerangkat';
const KOLEKSI_PERISTIWA = 'peristiwaNotifikasi';
const MAKS_UID_PER_KUERI = 30;
const MAKS_PESAN_PER_KIRIM = 100;

/**
 * Mencatat kunci peristiwa secara atomik agar notifikasi yang sama tidak
 * terkirim dua kali bila endpoint dipanggil ulang.
 */
async function klaimPeristiwa(db, kunci) {
  try {
    await db.collection(KOLEKSI_PERISTIWA).doc(kunci).create({
      dibuatPada: admin.firestore.FieldValue.serverTimestamp(),
    });

    return true;
  } catch (galat) {
    if (galat && (galat.code === 6 || galat.code === 'already-exists')) {
      return false;
    }

    throw galat;
  }
}

async function ambilToken(db, daftarUid) {
  const unik = [...new Set(daftarUid.filter(Boolean))];
  const token = [];

  for (let i = 0; i < unik.length; i += MAKS_UID_PER_KUERI) {
    const bagian = unik.slice(i, i + MAKS_UID_PER_KUERI);
    const hasil = await db
      .collection(KOLEKSI_TOKEN)
      .where('uid', 'in', bagian)
      .get();

    hasil.forEach((dokumen) => token.push(dokumen.id));
  }

  return token;
}

async function kirimKeExpo(daftarPesan) {
  const respons = await fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(daftarPesan),
  });

  if (!respons.ok) {
    throw new Error(`Expo Push menolak permintaan: ${respons.status}`);
  }

  return respons.json();
}

function tokenTidakValid(hasil, daftarPesan) {
  const data = Array.isArray(hasil && hasil.data) ? hasil.data : [];
  const tidakValid = [];

  data.forEach((item, indeks) => {
    const pesan = daftarPesan[indeks];
    if (!pesan) return;

    const galat = item && item.details && item.details.error;
    if (item.status === 'error' && galat === 'DeviceNotRegistered') {
      tidakValid.push(pesan.to);
    }
  });

  return tidakValid;
}

async function bersihkanToken(db, daftarToken) {
  if (daftarToken.length === 0) return;

  const batch = db.batch();
  daftarToken.forEach((token) => {
    batch.delete(db.collection(KOLEKSI_TOKEN).doc(token));
  });

  await batch.commit();
}

/**
 * Klaim peristiwa idempoten lalu kirim push ke seluruh token milik penerima.
 */
async function kirimPushKePenerima({ db, kunci, penerima, judul, isi, data }) {
  const baru = await klaimPeristiwa(db, kunci);
  if (!baru) {
    return { ok: true, dilewati: true, terkirim: 0, dibersihkan: 0 };
  }

  const token = await ambilToken(db, penerima);
  if (token.length === 0) {
    return { ok: true, dilewati: false, terkirim: 0, dibersihkan: 0 };
  }

  const urlAset = urlLogoPraktikumku(process.env.EXPO_PUBLIC_ASET_URL);
  const daftarPesan = token.map((alamat) =>
    buatPesanPush({
      token: alamat,
      judul,
      isi,
      data,
      urlAset,
    }),
  );

  const tidakValid = [];

  for (let i = 0; i < daftarPesan.length; i += MAKS_PESAN_PER_KIRIM) {
    const bagian = daftarPesan.slice(i, i + MAKS_PESAN_PER_KIRIM);
    const hasil = await kirimKeExpo(bagian);
    tidakValid.push(...tokenTidakValid(hasil, bagian));
  }

  await bersihkanToken(db, tidakValid);

  return {
    ok: true,
    dilewati: false,
    terkirim: daftarPesan.length,
    dibersihkan: tidakValid.length,
  };
}

module.exports = {
  kirimPushKePenerima,
};
