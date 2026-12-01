// Resolusi Asprak aktif & operator kelas di Sprint 4.
//
// Di Sprint 4, satu kelas dapat memiliki hingga 2 Asprak aktif pada
// subcollection `kelas/{kelasId}/penugasanAsprak/{asprakUid}`, sementara
// `sesi.asistenId` tetap disimpan untuk kompatibilitas atau sesi yang dibuat
// Aslab (`kelas.aslabId`).

function terisi(nilai) {
  return typeof nilai === 'string' && nilai.trim().length > 0;
}

/**
 * Menggabungkan UID Asprak aktif dari `penugasanAsprak` dengan `sesi.asistenId`
 * (bila bukan Aslab pengelola kelas) tanpa duplikasi.
 */
function susunDaftarAsprak({ penugasanIds = [], sesi = {}, kelas = {} } = {}) {
  const hasil = new Set();

  for (const uid of penugasanIds) {
    if (terisi(uid)) hasil.add(uid.trim());
  }

  if (terisi(sesi.asistenId) && sesi.asistenId !== kelas.aslabId) {
    hasil.add(sesi.asistenId.trim());
  }

  return [...hasil];
}

function bolehSebagaiAsprak({ uid, penugasanIds = [], sesi = {} } = {}) {
  if (!terisi(uid)) return false;
  if (sesi.asistenId === uid) return true;

  return penugasanIds.includes(uid);
}

function bolehSebagaiOperatorJadwal({
  uid,
  penugasanIds = [],
  sesi = {},
  kelas = {},
} = {}) {
  if (!terisi(uid)) return false;
  if (bolehSebagaiAsprak({ uid, penugasanIds, sesi })) return true;

  return terisi(kelas.aslabId) && kelas.aslabId === uid;
}

/** Mengambil UID semua Asprak aktif dari `kelas/{kelasId}/penugasanAsprak`. */
async function ambilPenugasanAktif(db, kelasId) {
  if (!terisi(kelasId)) return [];

  const snap = await db
    .collection('kelas')
    .doc(kelasId)
    .collection('penugasanAsprak')
    .where('status', '==', 'aktif')
    .get();

  const daftar = [];
  snap.forEach((dok) => {
    const data = dok.data() || {};
    daftar.push(terisi(data.asprakId) ? data.asprakId : dok.id);
  });

  return daftar;
}

async function daftarAsprakAktif(db, kelasId, sesi = {}, kelas = {}) {
  const penugasanIds = await ambilPenugasanAktif(db, kelasId);
  return susunDaftarAsprak({ penugasanIds, sesi, kelas });
}

async function apakahAsprakSesi({ db, kelasId, sesi = {}, uid } = {}) {
  if (!terisi(uid)) return false;
  if (sesi.asistenId === uid) return true;
  if (!terisi(kelasId)) return false;

  const dok = await db
    .collection('kelas')
    .doc(kelasId)
    .collection('penugasanAsprak')
    .doc(uid)
    .get();

  return dok.exists && dok.data()?.status === 'aktif';
}

async function apakahOperatorJadwal({
  db,
  kelasId,
  kelas = {},
  sesi = {},
  uid,
} = {}) {
  if (!terisi(uid)) return false;
  if (terisi(kelas.aslabId) && kelas.aslabId === uid) return true;

  return apakahAsprakSesi({ db, kelasId, sesi, uid });
}

module.exports = {
  ambilPenugasanAktif,
  apakahAsprakSesi,
  apakahOperatorJadwal,
  bolehSebagaiAsprak,
  bolehSebagaiOperatorJadwal,
  daftarAsprakAktif,
  susunDaftarAsprak,
};
