// Endpoint pembuatan tagihan denda.
//
// POST /api/tagihan  { sesiId, praktikanId }
//
// Dapat dipicu oleh praktikan pemilik presensi (setelah scan QR) atau Asprak
// pemilik sesi. Tagihan dibuat satu kali per pasangan sesi-praktikan: ID
// dokumen memakai kunci idempotensi, jadi dua pemanggilan tidak pernah
// menghasilkan tagihan kedua.
//
// Penulisan dilakukan di sini karena Security Rules menutup akses tulis client
// untuk koleksi `tagihan`; Admin SDK melewati rules.

const { db, pemanggilDari } = require('../lib/admin');
const {
  KONFIGURASI_DENDA_BAWAAN,
  hitungDenda,
  kunciIdempotensiTagihan,
} = require('../lib/denda');
const { apakahAsprakSesi } = require('../lib/penugasan');
const { susunTagihan } = require('../lib/tagihan');

const ZONA_WAKTU = '+07:00';

function keTanggal(nilai) {
  if (nilai && typeof nilai.toDate === 'function') return nilai.toDate();
  if (nilai instanceof Date) return nilai;

  return null;
}

/** `2026-11-30` + `13:00` menjadi Date pada zona waktu server praktikum. */
function gabungTanggalJam(tanggal, jam) {
  const hasil = new Date(`${tanggal}T${jam}:00${ZONA_WAKTU}`);

  return Number.isNaN(hasil.getTime()) ? null : hasil;
}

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

  const toko = db();

  const sesiDokumen = await toko.collection('sesi').doc(sesiId).get();
  if (!sesiDokumen.exists) {
    res.status(404).json({ pesan: 'Sesi tidak ditemukan.' });
    return;
  }

  const sesi = sesiDokumen.data();

  const bolehAsprak = await apakahAsprakSesi({
    db: toko,
    kelasId: sesi.kelasId,
    sesi,
    uid: pemanggil.uid,
  });

  if (pemanggil.uid !== praktikanId && !bolehAsprak) {
    res.status(403).json({
      pesan: 'Hanya praktikan terkait atau Asprak pengampu kelas.',
    });
    return;
  }

  const presensiDokumen = await toko
    .collection('sesi')
    .doc(sesiId)
    .collection('presensi')
    .doc(praktikanId)
    .get();

  if (!presensiDokumen.exists) {
    res.status(404).json({ pesan: 'Presensi praktikan tidak ditemukan.' });
    return;
  }

  const waktuPresensi = keTanggal(presensiDokumen.data().waktu);
  if (!waktuPresensi) {
    res.status(409).json({ pesan: 'Waktu presensi belum tercatat.' });
    return;
  }

  const sesiMulai = gabungTanggalJam(sesi.tanggal, sesi.jamMulai);
  if (!sesiMulai) {
    res.status(409).json({ pesan: 'Jadwal sesi tidak lengkap.' });
    return;
  }

  const kelasDokumen = await toko.collection('kelas').doc(sesi.kelasId).get();
  const kelas = kelasDokumen.exists ? kelasDokumen.data() : {};

  // Ambil batas keterlambatan dari konfigurasi ruang lab bila tersedia (DHR-10).
  const labId = sesi.labId || kelas.laboratoriumId || kelas.labId;
  let gracePeriodMenit = KONFIGURASI_DENDA_BAWAAN.gracePeriodMenit;

  if (typeof labId === 'string' && labId) {
    const labDokumen = await toko.collection('labs').doc(labId).get();
    const batas = labDokumen.exists
      ? labDokumen.data().batasKeterlambatanMenit
      : undefined;

    if (typeof batas === 'number' && Number.isFinite(batas) && batas >= 0) {
      gracePeriodMenit = batas;
    }
  }

  const { terlambat, menitTerlambat, nominalDenda } = hitungDenda(
    waktuPresensi,
    sesiMulai,
    { ...KONFIGURASI_DENDA_BAWAAN, gracePeriodMenit },
  );

  if (!terlambat || nominalDenda <= 0) {
    res.status(200).json({
      ok: true,
      dibuat: false,
      pesan: 'Presensi tidak melewati grace period.',
      menitTerlambat,
    });
    return;
  }

  // BR-S4-16: izin yang disetujui membebaskan denda sesi terkait.
  const izinDokumen = await toko
    .collection('sesi')
    .doc(sesiId)
    .collection('izin')
    .doc(praktikanId)
    .get();
  const izin = izinDokumen.exists ? izinDokumen.data() : {};

  const susunan = susunTagihan({
    praktikanId,
    presensiId: presensiDokumen.id,
    sesiId,
    sesi,
    kelas,
    nominal: nominalDenda,
    gracePeriodMenit,
    izinDisetujui: izin.status === 'disetujui',
    statusKehadiran: presensiDokumen.data().statusKehadiran,
  });

  if (!susunan.ok) {
    // Bebas denda bukan kegagalan: tidak ada tagihan yang perlu dibuat.
    res.status(200).json({
      ok: true,
      dibuat: false,
      bebasDenda: susunan.bebasDenda === true,
      pesan: susunan.pesan,
      menitTerlambat,
    });
    return;
  }

  const tagihanId = kunciIdempotensiTagihan(praktikanId, sesiId);
  const rujukan = toko.collection('tagihan').doc(tagihanId);
  const sekarang = new Date();

  try {
    await rujukan.create({
      ...susunan.tagihan,
      dibuatPada: sekarang,
      diperbaruiPada: sekarang,
    });
  } catch (galat) {
    if (galat && (galat.code === 6 || galat.code === 'already-exists')) {
      res.status(200).json({
        ok: true,
        dibuat: false,
        tagihanId,
        pesan: 'Tagihan untuk kejadian ini sudah ada.',
      });
      return;
    }

    throw galat;
  }

  res.status(201).json({
    ok: true,
    dibuat: true,
    tagihanId,
    nominal: nominalDenda,
    menitTerlambat,
  });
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
