// Inisialisasi Firebase Admin bersama untuk endpoint Vercel.
//
// Dipisah supaya endpoint baru tidak menyalin blok inisialisasi yang sama.
// `notifikasi.js` sengaja tidak diubah: sudah berjalan, tidak perlu disentuh.

const admin = require('firebase-admin');

function inisialisasiAdmin() {
  if (admin.apps.length > 0) return;

  const mentah = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!mentah) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT belum diatur.');
  }

  admin.initializeApp({
    credential: admin.credential.cert(JSON.parse(mentah)),
  });
}

function ambilBearer(header) {
  if (typeof header !== 'string') return null;

  const [skema, nilai] = header.split(' ');
  if (skema !== 'Bearer' || !nilai) return null;

  return nilai;
}

/**
 * Memverifikasi Firebase ID token dari header Authorization.
 * Mengembalikan `null` bila token tidak ada atau tidak valid.
 */
async function pemanggilDari(req) {
  const idToken = ambilBearer(req.headers.authorization);
  if (!idToken) return null;

  inisialisasiAdmin();

  try {
    return await admin.auth().verifyIdToken(idToken);
  } catch {
    return null;
  }
}

function db() {
  inisialisasiAdmin();
  return admin.firestore();
}

module.exports = { admin, ambilBearer, db, inisialisasiAdmin, pemanggilDari };
