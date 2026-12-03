// Endpoint analisis sentimen alasan izin (DVN-19, DVN-20, DVN-21, DVN-22).
//
// POST /api/ai  { sesiId, praktikanId }
//
// Alasan dibaca dari dokumen izin di Firestore, bukan dari body request: klien
// tidak bisa mengirim teks sembarang untuk dianalisis atas nama orang lain.
//
// Inference memakai `server/lib/sentiment.js` dan `server/lib/model-edom.json`
// di server, lalu hasilnya disimpan ke `hasilAnalisisAi` pada dokumen izin.
//
// Kegagalan AI TIDAK menggagalkan request: respons tetap 200 dengan
// `klasifikasiStatus: 'gagal'` dan hasilnya disimpan di dokumen izin, sesuai
// BR-S4-23. Hasil AI hanya informasi pendukung Asprak (BR-S4-22).

const { admin, db, pemanggilDari } = require('../lib/admin');
const { analisisIzinLengkap } = require('../lib/ai');
const { apakahAsprakSesi } = require('../lib/penugasan');

const KOLEKSI_SESI = 'sesi';

async function tangani(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ pesan: 'Gunakan POST.' });
    return;
  }

  const pemanggil = await pemanggilDari(req);
  if (!pemanggil) {
    res.status(401).json({ pesan: 'Token tidak ada atau tidak valid.' });
    return;
  }

  const badan = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const { sesiId, praktikanId } = badan || {};

  if (typeof sesiId !== 'string' || !sesiId) {
    res.status(400).json({ pesan: 'sesiId wajib diisi.' });
    return;
  }

  if (typeof praktikanId !== 'string' || !praktikanId) {
    res.status(400).json({ pesan: 'praktikanId wajib diisi.' });
    return;
  }

  // `db` diekspor sebagai fungsi pabrik; panggil sekali per request.
  const toko = db();

  // Pemanggil adalah praktikan pemilik izin, atau Asprak pemilik sesi.
  const sesiDokumen = await toko.collection(KOLEKSI_SESI).doc(sesiId).get();
  if (!sesiDokumen.exists) {
    res.status(404).json({ pesan: 'Sesi tidak ditemukan.' });
    return;
  }

  const sesi = sesiDokumen.data();
  const boleh =
    pemanggil.uid === praktikanId ||
    (await apakahAsprakSesi({
      db,
      kelasId: sesi.kelasId,
      sesi,
      uid: pemanggil.uid,
    }));

  if (!boleh) {
    res.status(403).json({ pesan: 'Tidak berhak menganalisis izin ini.' });
    return;
  }

  const izinDokumen = await toko
    .collection(KOLEKSI_SESI)
    .doc(sesiId)
    .collection('izin')
    .doc(praktikanId)
    .get();

  if (!izinDokumen.exists) {
    res.status(404).json({ pesan: 'Pengajuan izin tidak ditemukan.' });
    return;
  }

  const izin = izinDokumen.data();
  const alasan = typeof izin.alasan === 'string' ? izin.alasan.trim() : '';

  if (!alasan) {
    res.status(400).json({ pesan: 'Alasan izin kosong.' });
    return;
  }

  // Keputusan Asprak tidak boleh tertimpa: analisis hanya untuk izin yang masih
  // menunggu, dan penulisannya dijaga transaksi.
  if (izin.status !== 'menunggu') {
    res.status(409).json({ pesan: 'Izin sudah diputuskan.' });
    return;
  }

  const hasil = await analisisIzinLengkap(alasan);
  const dianalisisPada = new Date();

  const hasilAnalisisAi =
    hasil.ok && hasil.hasilAnalisisAi
      ? { ...hasil.hasilAnalisisAi, dianalisisPada }
      : null;

  // Dua field terpisah: `kategoriAi` klasifikasi isi alasan, `hasilAnalisisAi`
  // sentimen dari model pengajar (sprint-4.md §4 dan §9.7).
  const perubahan = {
    klasifikasiStatus: hasil.klasifikasiStatus,
    ...(hasil.kategoriAi ? { kategoriAi: hasil.kategoriAi } : {}),
    ...(hasilAnalisisAi
      ? { hasilAnalisisAi }
      : { hasilAnalisisAi: admin.firestore.FieldValue.delete() }),
  };

  const rujukanIzin = toko
    .collection(KOLEKSI_SESI)
    .doc(sesiId)
    .collection('izin')
    .doc(praktikanId);

  await toko.runTransaction(async (transaksi) => {
    const terkini = await transaksi.get(rujukanIzin);
    if (!terkini.exists || terkini.data().status !== 'menunggu') return;

    transaksi.update(rujukanIzin, perubahan);
  });

  res.status(200).json({
    ok: true,
    klasifikasiStatus: hasil.klasifikasiStatus,
    kategoriAi: hasil.kategoriAi ?? null,
    hasilAnalisisAi: hasilAnalisisAi
      ? {
          ...hasil.hasilAnalisisAi,
          dianalisisPada: dianalisisPada.toISOString(),
        }
      : null,
    ...(hasil.pesan ? { pesan: hasil.pesan } : {}),
  });
}

module.exports = async function handler(req, res) {
  try {
    await tangani(req, res);
  } catch (galat) {
    // Detail hanya ke log: pesan mentah Firebase memuat project id dan path
    // dokumen. Klien cukup tahu bahwa server gagal.
    console.error('[api/ai]', galat);

    res.status(500).json({ pesan: 'Analisis sentimen gagal diproses.' });
  }
};
