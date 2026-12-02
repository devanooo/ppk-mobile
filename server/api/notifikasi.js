const admin = require('firebase-admin');

const {
  TIPE_NOTIFIKASI,
  butuhPraktikan,
} = require('../lib/notifikasi');
const {
  TIPE_TAGIHAN,
  bolehPicuNotifikasi,
  rencanaNotifikasiTagihan,
} = require('../lib/notifikasi-tagihan');
const { kirimPushKePenerima } = require('../lib/kirim-push');
const {
  apakahAsprakSesi,
  apakahOperatorJadwal,
  daftarAsprakAktif,
} = require('../lib/penugasan');

const KOLEKSI_TAGIHAN = 'tagihan';
const KOLEKSI_PEMBAYARAN = 'pembayaran';

const TIPE_VALID = new Set(TIPE_NOTIFIKASI);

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

function keMillis(nilai) {
  if (!nilai) return 0;
  if (typeof nilai.toMillis === 'function') return nilai.toMillis();
  if (nilai instanceof Date) return nilai.getTime();

  return 0;
}

function kunciPeristiwa(tipe, sesiId, tambahan) {
  return [tipe, sesiId, ...tambahan].join(':');
}

function susunPesan(tipe, { kelas, sesi }) {
  if (tipe === 'sesi-dibuka') {
    return {
      title: 'Presensi dibuka',
      body: `${kelas.nama} · ${sesi.hari}, ${sesi.tanggal} ${sesi.jamMulai}`,
    };
  }

  if (tipe === 'jadwal-berubah') {
    return {
      title: 'Jadwal sesi berubah',
      body: `${kelas.nama} menjadi ${sesi.hari}, ${sesi.tanggal} ${sesi.jamMulai}–${sesi.jamSelesai}`,
    };
  }

  if (tipe === 'izin-disetujui') {
    return {
      title: 'Izin disetujui',
      body: `Pengajuan izin ${kelas.nama} pada ${sesi.tanggal} disetujui.`,
    };
  }

  return {
    title: 'Izin ditolak',
    body: `Pengajuan izin ${kelas.nama} pada ${sesi.tanggal} ditolak.`,
  };
}

async function tanganiNotifikasiTagihan({ res, db, tipe, tagihanId, pemanggil }) {
  if (typeof tagihanId !== 'string' || !tagihanId) {
    res.status(400).json({ pesan: 'tagihanId wajib untuk event tagihan.' });
    return;
  }

  const tagihanDokumen = await db.collection(KOLEKSI_TAGIHAN).doc(tagihanId).get();
  if (!tagihanDokumen.exists) {
    res.status(404).json({ pesan: 'Tagihan tidak ditemukan.' });
    return;
  }

  const tagihan = { ...tagihanDokumen.data(), id: tagihanId };

  const sesiDokumen = await db.collection('sesi').doc(tagihan.sesiId).get();
  const sesi = sesiDokumen.exists ? sesiDokumen.data() : {};

  const asprakAktif = await daftarAsprakAktif(db, sesi.kelasId, sesi);

  // Asprak pengampu sesi memicu `tagihan-baru`; praktikan pemilik tagihan memicu
  // notifikasi pembayaran. Selain itu ditolak.
  if (!bolehPicuNotifikasi({ tipe, tagihan, sesi, asprakAktif, uid: pemanggil.uid })) {
    res.status(403).json({ pesan: 'Tidak berhak memicu notifikasi ini.' });
    return;
  }

  const kelasDokumen = sesi.kelasId
    ? await db.collection('kelas').doc(sesi.kelasId).get()
    : null;
  const kelas = kelasDokumen && kelasDokumen.exists ? kelasDokumen.data() : {};

  // `pembayaran-berhasil` dan `pembayaran-gagal` hanya boleh dipicu untuk
  // pembayaran yang statusnya memang begitu, supaya notifikasi tidak bohong.
  if (tipe === 'pembayaran-berhasil' || tipe === 'pembayaran-gagal') {
    const harapan = tipe === 'pembayaran-berhasil' ? 'success' : 'failed';
    const pembayaran = await db
      .collection(KOLEKSI_PEMBAYARAN)
      .where('tagihanId', '==', tagihanId)
      .where('status', '==', harapan)
      .limit(1)
      .get();

    if (pembayaran.empty) {
      res.status(409).json({ pesan: 'Status pembayaran belum sesuai.' });
      return;
    }
  }

  const rencana = rencanaNotifikasiTagihan({ tipe, tagihan, kelas, sesi });
  if (!rencana.ok) {
    res.status(400).json({ pesan: rencana.pesan });
    return;
  }

  const hasil = await kirimPushKePenerima({
    db,
    kunci: rencana.kunci,
    penerima: rencana.penerima,
    judul: rencana.pesan.title,
    isi: rencana.pesan.body,
    data: { tipe, tagihanId: rencana.referensiId },
  });

  res.status(200).json(hasil);
}

async function tangani(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ pesan: 'Gunakan POST.' });
    return;
  }

  inisialisasiAdmin();

  const db = admin.firestore();
  const idToken = ambilBearer(req.headers.authorization);

  if (!idToken) {
    res.status(401).json({ pesan: 'Token tidak ada.' });
    return;
  }

  let pemanggil;
  try {
    pemanggil = await admin.auth().verifyIdToken(idToken);
  } catch {
    res.status(401).json({ pesan: 'Token tidak valid.' });
    return;
  }

  const badan = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const { tipe, sesiId, praktikanId, tagihanId } = badan || {};

  if (!TIPE_VALID.has(tipe)) {
    res.status(400).json({ pesan: 'Tipe tidak valid.' });
    return;
  }

  // Tipe tagihan dan pembayaran tidak memakai sesiId dari klien: sesi dan kelas
  // dibaca server dari dokumen tagihan, supaya klien tidak bisa mengarahkan
  // notifikasi ke sesi atau praktikan lain.
  if (TIPE_TAGIHAN.has(tipe)) {
    return tanganiNotifikasiTagihan({ res, db, tipe, tagihanId, pemanggil });
  }

  if (typeof sesiId !== 'string' || !sesiId) {
    res.status(400).json({ pesan: 'Tipe atau sesiId tidak valid.' });
    return;
  }

  if (butuhPraktikan(tipe) && (typeof praktikanId !== 'string' || !praktikanId)) {
    res.status(400).json({ pesan: 'praktikanId wajib untuk event izin.' });
    return;
  }

  const sesiDokumen = await db.collection('sesi').doc(sesiId).get();
  if (!sesiDokumen.exists) {
    res.status(404).json({ pesan: 'Sesi tidak ditemukan.' });
    return;
  }

  const sesi = sesiDokumen.data();

  const kelasDokumen = await db.collection('kelas').doc(sesi.kelasId).get();
  if (!kelasDokumen.exists) {
    res.status(404).json({ pesan: 'Kelas tidak ditemukan.' });
    return;
  }

  const kelas = kelasDokumen.data();
  const peserta = Array.isArray(kelas.pesertaIds) ? kelas.pesertaIds : [];

  let penerima;
  let kunci;
  let isi;

  if (tipe === 'izin-diajukan') {
    if (!peserta.includes(pemanggil.uid)) {
      res.status(403).json({ pesan: 'Hanya peserta kelas yang bisa mengajukan izin.' });
      return;
    }

    const izinDokumen = await db
      .collection('sesi')
      .doc(sesiId)
      .collection('izin')
      .doc(pemanggil.uid)
      .get();

    if (!izinDokumen.exists) {
      res.status(404).json({ pesan: 'Pengajuan izin tidak ditemukan.' });
      return;
    }

    const izin = izinDokumen.data();
    if (izin.status !== 'menunggu') {
      res.status(409).json({ pesan: 'Pengajuan izin sudah diputuskan.' });
      return;
    }

    const penggunaDokumen = await db
      .collection('users')
      .doc(pemanggil.uid)
      .get();
    const nama = penggunaDokumen.exists
      ? String(penggunaDokumen.data().nama || 'Praktikan')
      : 'Praktikan';

    penerima = await daftarAsprakAktif(db, sesi.kelasId, sesi, kelas);
    if (penerima.length === 0) {
      res.status(200).json({ ok: true, terkirim: 0 });
      return;
    }

    kunci = kunciPeristiwa(tipe, sesiId, [
      pemanggil.uid,
      keMillis(izin.dibuatPada),
    ]);
    isi = {
      title: 'Pengajuan izin baru',
      body: `${nama} mengajukan izin untuk ${kelas.nama} · ${sesi.tanggal}`,
    };
  } else {
    const berhak =
      tipe === 'jadwal-berubah'
        ? await apakahOperatorJadwal({
            db,
            kelasId: sesi.kelasId,
            kelas,
            sesi,
            uid: pemanggil.uid,
          })
        : await apakahAsprakSesi({
            db,
            kelasId: sesi.kelasId,
            sesi,
            uid: pemanggil.uid,
          });

    if (!berhak) {
      res.status(403).json({ pesan: 'Hanya Asprak/operator sesi yang berhak.' });
      return;
    }

    if (tipe === 'sesi-dibuka') {
      penerima = peserta;
      kunci = kunciPeristiwa(tipe, sesiId, [keMillis(sesi.dibukaPada)]);
    } else if (tipe === 'jadwal-berubah') {
      penerima = peserta;
      kunci = kunciPeristiwa(tipe, sesiId, [
        sesi.tanggal,
        sesi.jamMulai,
        sesi.jamSelesai,
      ]);
    } else {
      const izinDokumen = await db
        .collection('sesi')
        .doc(sesiId)
        .collection('izin')
        .doc(praktikanId)
        .get();

      if (!izinDokumen.exists) {
        res.status(404).json({ pesan: 'Pengajuan izin tidak ditemukan.' });
        return;
      }

      const izin = izinDokumen.data();
      const statusDiminta = tipe === 'izin-disetujui' ? 'disetujui' : 'ditolak';

      if (izin.status !== statusDiminta) {
        res.status(409).json({ pesan: 'Status izin belum sesuai.' });
        return;
      }

      penerima = [praktikanId];
      kunci = kunciPeristiwa(tipe, sesiId, [
        praktikanId,
        keMillis(izin.diputuskanPada),
      ]);
    }

    isi = susunPesan(tipe, { kelas, sesi });
  }

  const hasil = await kirimPushKePenerima({
    db,
    kunci,
    penerima,
    judul: isi.title,
    isi: isi.body,
    data: { tipe, sesiId },
  });

  res.status(200).json(hasil);
}

module.exports = async function handler(req, res) {
  try {
    await tangani(req, res);
  } catch (galat) {
    const pesan =
      galat instanceof Error ? galat.message : 'Terjadi kesalahan di server.';

    res.status(500).json({ pesan });
  }
};
