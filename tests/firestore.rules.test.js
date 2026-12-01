
const fs = require("node:fs");
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require("@firebase/rules-unit-testing");

const {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  GeoPoint,
} = require("firebase/firestore");

const projectId = "praktikumku-rules-test";
const rules = fs.readFileSync(
  process.env.RULES_FILE || "firestore.rules",
  "utf8"
);

let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: { rules },
  });
});

afterEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

async function seed(data) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();

    for (const [path, value] of Object.entries(data)) {
      await setDoc(doc(db, path), value);
    }
  });
}

const profilPraktikan = {
  nama: "Praktikan",
  nomorInduk: "24060124120001",
  peran: "praktikan",
};

const profilAslab = {
  nama: "Aslab",
  peran: "aslab",
  mataKuliahId: "mk-1",
};

const profilAsprak = {
  nama: "Asprak",
  peran: "asprak",
};

const dataLab = {
  code: "LAB01",
  name: "Lab Test",
  building: "Gedung D",
  floor: 1,
  location: new GeoPoint(-7.05, 110.44),
  radiusMeters: 100,
  cakupanLokasi: "radius-lab",
  batasKeterlambatanMenit: 15,
  plusCode: "6P4G+XX",
  pointType: "lab",
  roomCenterVerified: true,
  isActive: true,
};

const dataKelas = {
  nama: "Kelas A",
  mataKuliahId: "mk-1",
  aslabId: "a1",
  labId: "lab-1",
  lab: "Lab Test",
  asistenId: "ap1",
  pesertaIds: ["p1"],
};

const penugasanAsprak = {
  asprakId: "ap1",
  uid: "ap1",
  kelasId: "k1",
  status: "aktif",
  urutan: 1,
};

const dataSesi = {
  kelasId: "k1",
  asistenId: "ap1",
  hari: "Senin",
  tanggal: "2026-12-01",
  jamMulai: "08:00",
  jamSelesai: "10:00",
  status: "dibuka",
  labId: "lab-1",
  labNama: "Lab Test",
};

async function seedDasar({ sesiStatus = "dibuka" } = {}) {
  await seed({
    "users/p1": profilPraktikan,
    "users/a1": profilAslab,
    "users/ap1": profilAsprak,
    "labs/lab-1": dataLab,
    "kelas/k1": dataKelas,
    "kelas/k1/penugasanAsprak/ap1": penugasanAsprak,
    "sesi/s1": {
      ...dataSesi,
      status: sesiStatus,
    },
  });
}

// --------------------------------------------------
// PROFIL
// --------------------------------------------------

test("praktikan dapat membaca profil sendiri", async () => {
  await seed({ "users/p1": profilPraktikan });

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertSucceeds(getDoc(doc(db, "users/p1")));
});

test("praktikan tidak dapat mengubah role sendiri", async () => {
  await seed({ "users/p1": profilPraktikan });

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertFails(
    updateDoc(doc(db, "users/p1"), { peran: "aslab" })
  );
});

test("akun tanpa profil tidak dapat membaca kelas", async () => {
  await seed({ "kelas/k1": dataKelas });

  const db = testEnv.authenticatedContext("unknown").firestore();

  await assertFails(getDoc(doc(db, "kelas/k1")));
});

// --------------------------------------------------
// KELAS
// --------------------------------------------------

test("praktikan yang terdaftar dapat membaca kelas", async () => {
  await seed({
    "users/p1": profilPraktikan,
    "kelas/k1": dataKelas,
  });

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertSucceeds(getDoc(doc(db, "kelas/k1")));
});

test("praktikan di luar kelas tidak dapat membaca kelas", async () => {
  await seed({
    "users/p2": {
      ...profilPraktikan,
      nomorInduk: "24060124120002",
    },
    "kelas/k1": dataKelas,
  });

  const db = testEnv.authenticatedContext("p2").firestore();

  await assertFails(getDoc(doc(db, "kelas/k1")));
});

test("Aslab pengelola dapat membaca kelas", async () => {
  await seed({
    "users/a1": profilAslab,
    "kelas/k1": dataKelas,
  });

  const db = testEnv.authenticatedContext("a1").firestore();

  await assertSucceeds(getDoc(doc(db, "kelas/k1")));
});

test("Asprak yang ditugaskan dapat membaca kelas", async () => {
  await seed({
    "users/ap1": profilAsprak,
    "kelas/k1": dataKelas,
    "kelas/k1/penugasanAsprak/ap1": penugasanAsprak,
  });

  const db = testEnv.authenticatedContext("ap1").firestore();

  await assertSucceeds(getDoc(doc(db, "kelas/k1")));
});

// --------------------------------------------------
// LAB
// --------------------------------------------------

test("Aslab dapat membuat data lab yang valid", async () => {
  await seed({ "users/a1": profilAslab });

  const db = testEnv.authenticatedContext("a1").firestore();

  await assertSucceeds(
    setDoc(doc(db, "labs/lab-baru"), {
      ...dataLab,
      dibuatPada: serverTimestamp(),
      diperbaruiPada: serverTimestamp(),
    })
  );
});

test("Praktikan tidak dapat membuat data lab", async () => {
  await seed({ "users/p1": profilPraktikan });

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertFails(
    setDoc(doc(db, "labs/lab-baru"), {
      ...dataLab,
      dibuatPada: serverTimestamp(),
      diperbaruiPada: serverTimestamp(),
    })
  );
});

// --------------------------------------------------
// SESI
// --------------------------------------------------

test("Asprak yang ditugaskan dapat membuat sesi", async () => {
  await seedDasar();

  const db = testEnv.authenticatedContext("ap1").firestore();

  await assertSucceeds(
    setDoc(doc(db, "sesi/sesi-baru"), {
      ...dataSesi,
      status: "belum-dibuka",
      dibuatPada: serverTimestamp(),
    })
  );
});

test("Praktikan tidak dapat membuat sesi", async () => {
  await seedDasar();

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertFails(
    setDoc(doc(db, "sesi/sesi-baru"), {
      ...dataSesi,
      status: "belum-dibuka",
      dibuatPada: serverTimestamp(),
    })
  );
});

test("Asprak dapat membuka sesi yang belum dibuka", async () => {
  await seedDasar({ sesiStatus: "belum-dibuka" });

  const db = testEnv.authenticatedContext("ap1").firestore();

  await assertSucceeds(
    updateDoc(doc(db, "sesi/s1"), {
      status: "dibuka",
      dibukaPada: serverTimestamp(),
    })
  );
});

// --------------------------------------------------
// PRESENSI
// --------------------------------------------------

test("Praktikan terdaftar dapat melakukan presensi", async () => {
  await seedDasar();

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertSucceeds(
    setDoc(doc(db, "sesi/s1/presensi/p1"), {
      praktikanId: "p1",
      waktu: serverTimestamp(),
    })
  );
});

test("Praktikan di luar kelas tidak dapat melakukan presensi", async () => {
  await seedDasar();

  await seed({
    "users/p2": {
      ...profilPraktikan,
      nomorInduk: "24060124120002",
    },
  });

  const db = testEnv.authenticatedContext("p2").firestore();

  await assertFails(
    setDoc(doc(db, "sesi/s1/presensi/p2"), {
      praktikanId: "p2",
      waktu: serverTimestamp(),
    })
  );
});

// --------------------------------------------------
// IZIN DAN PRESENSI IZIN
// --------------------------------------------------

test("Asprak dapat menyetujui izin dan membuat presensi izin", async () => {
  await seedDasar();

  await seed({
    "sesi/s1/izin/p1": {
      praktikanId: "p1",
      alasan: "Sedang sakit",
      status: "menunggu",
      klasifikasiStatus: "menunggu",
      dibuatPada: new Date(),
    },
  });

  const db = testEnv.authenticatedContext("ap1").firestore();
  const batch = writeBatch(db);

  batch.update(doc(db, "sesi/s1/izin/p1"), {
    status: "disetujui",
    diputuskanOleh: "ap1",
    diputuskanPada: serverTimestamp(),
  });

  batch.set(doc(db, "sesi/s1/presensi/p1"), {
    praktikanId: "p1",
    statusKehadiran: "excused-absence",
  });

  await assertSucceeds(batch.commit());
});

test("Praktikan tidak dapat membuat presensi izin sendiri", async () => {
  await seedDasar();

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertFails(
    setDoc(doc(db, "sesi/s1/presensi/p1"), {
      praktikanId: "p1",
      statusKehadiran: "excused-absence",
    })
  );
});

// --------------------------------------------------
// HAPUS KELAS OLEH ASLAB
// --------------------------------------------------

test("Aslab pengelola kelas dapat menghapus kelas miliknya", async () => {
  await seedDasar();

  const db = testEnv.authenticatedContext("a1").firestore();

  await assertSucceeds(deleteDoc(doc(db, "kelas/k1")));
});

test("Asprak tidak dapat menghapus kelas", async () => {
  await seedDasar();

  const db = testEnv.authenticatedContext("ap1").firestore();

  await assertFails(deleteDoc(doc(db, "kelas/k1")));
});
