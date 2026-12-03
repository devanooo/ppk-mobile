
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

function dalamJamOperasionalWibSekarang() {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const totalMenit = wib.getUTCHours() * 60 + wib.getUTCMinutes();
  return totalMenit >= 7 * 60 && totalMenit <= 21 * 60;
}

test("Aslab pengelola dapat membuat, mengubah, dan menghapus sesi belum dibuka dalam jam 07:00-21:00", async () => {
  await seedDasar({ sesiStatus: "belum-dibuka" });

  const db = testEnv.authenticatedContext("a1").firestore();

  await assertSucceeds(
    setDoc(doc(db, "sesi/sesi-baru"), {
      ...dataSesi,
      jamMulai: "07:00",
      jamSelesai: "21:00",
      status: "belum-dibuka",
      dibuatPada: serverTimestamp(),
    })
  );

  await assertFails(
    setDoc(doc(db, "sesi/sesi-pagi-dini"), {
      ...dataSesi,
      jamMulai: "06:59",
      jamSelesai: "09:00",
      status: "belum-dibuka",
      dibuatPada: serverTimestamp(),
    })
  );

  await assertFails(
    setDoc(doc(db, "sesi/sesi-malam-lewat"), {
      ...dataSesi,
      jamMulai: "19:00",
      jamSelesai: "21:01",
      status: "belum-dibuka",
      dibuatPada: serverTimestamp(),
    })
  );

  await assertSucceeds(
    updateDoc(doc(db, "sesi/s1"), {
      jamMulai: "09:00",
      jamSelesai: "11:00",
    })
  );

  await assertSucceeds(deleteDoc(doc(db, "sesi/s1")));
});

test("Asprak tidak dapat membuat, mengedit jadwal, atau menghapus sesi", async () => {
  await seedDasar({ sesiStatus: "belum-dibuka" });

  const db = testEnv.authenticatedContext("ap1").firestore();

  await assertFails(
    setDoc(doc(db, "sesi/sesi-baru"), {
      ...dataSesi,
      status: "belum-dibuka",
      dibuatPada: serverTimestamp(),
    })
  );

  await assertFails(
    updateDoc(doc(db, "sesi/s1"), {
      jamMulai: "09:00",
      jamSelesai: "11:00",
    })
  );

  await assertFails(deleteDoc(doc(db, "sesi/s1")));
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

test("Asprak membuka sesi mengikuti jam operasional WIB dan selalu dapat menutup sesi dibuka", async () => {
  await seedDasar({ sesiStatus: "belum-dibuka" });

  const db = testEnv.authenticatedContext("ap1").firestore();
  const buka = updateDoc(doc(db, "sesi/s1"), {
    status: "dibuka",
    dibukaPada: serverTimestamp(),
  });

  if (dalamJamOperasionalWibSekarang()) {
    await assertSucceeds(buka);
  } else {
    await assertFails(buka);
  }

  await seed({
    "sesi/s2": {
      ...dataSesi,
      status: "dibuka",
    },
  });

  await assertSucceeds(
    updateDoc(doc(db, "sesi/s2"), {
      status: "ditutup",
      ditutupPada: serverTimestamp(),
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

test("Praktikan terdaftar dapat membuat izin dengan kategori izin", async () => {
  await seedDasar();

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertSucceeds(
    setDoc(doc(db, "sesi/s1/izin/p1"), {
      praktikanId: "p1",
      alasan: "Ada keperluan keluarga",
      kategori: "izin",
      status: "menunggu",
      klasifikasiStatus: "menunggu",
      dibuatPada: serverTimestamp(),
    })
  );
});

test("Praktikan terdaftar dapat membuat izin dengan kategori sakit", async () => {
  await seedDasar();

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertSucceeds(
    setDoc(doc(db, "sesi/s1/izin/p1"), {
      praktikanId: "p1",
      alasan: "Sedang sakit dan tidak dapat hadir",
      kategori: "sakit",
      status: "menunggu",
      klasifikasiStatus: "menunggu",
      dibuatPada: serverTimestamp(),
    })
  );
});

test("Praktikan di luar kelas tidak dapat membuat izin", async () => {
  await seedDasar();

  await seed({
    "users/p2": {
      ...profilPraktikan,
      nomorInduk: "24060124120002",
    },
  });

  const db = testEnv.authenticatedContext("p2").firestore();

  await assertFails(
    setDoc(doc(db, "sesi/s1/izin/p2"), {
      praktikanId: "p2",
      alasan: "Ada keperluan keluarga",
      kategori: "izin",
      status: "menunggu",
      klasifikasiStatus: "menunggu",
      dibuatPada: serverTimestamp(),
    })
  );
});

test("Praktikan tidak dapat membuat izin tanpa kategori", async () => {
  await seedDasar();

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertFails(
    setDoc(doc(db, "sesi/s1/izin/p1"), {
      praktikanId: "p1",
      alasan: "Ada keperluan keluarga",
      status: "menunggu",
      klasifikasiStatus: "menunggu",
      dibuatPada: serverTimestamp(),
    })
  );
});

test("Praktikan yang sudah presensi tidak dapat membuat izin", async () => {
  await seedDasar();

  await seed({
    "sesi/s1/presensi/p1": {
      praktikanId: "p1",
      waktu: new Date(),
    },
  });

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertFails(
    setDoc(doc(db, "sesi/s1/izin/p1"), {
      praktikanId: "p1",
      alasan: "Ada keperluan keluarga",
      kategori: "izin",
      status: "menunggu",
      klasifikasiStatus: "menunggu",
      dibuatPada: serverTimestamp(),
    })
  );
});

test("Praktikan yang presensi di sesi lain tetap dapat membuat izin", async () => {
  await seedDasar();

  await seed({
    "sesi/s2": {
      ...dataSesi,
      status: "dibuka",
    },
    "sesi/s2/presensi/p1": {
      praktikanId: "p1",
      waktu: new Date(),
    },
  });

  const db = testEnv.authenticatedContext("p1").firestore();

  await assertSucceeds(
    setDoc(doc(db, "sesi/s1/izin/p1"), {
      praktikanId: "p1",
      alasan: "Ada keperluan keluarga",
      kategori: "izin",
      status: "menunggu",
      klasifikasiStatus: "menunggu",
      dibuatPada: serverTimestamp(),
    })
  );
});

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

// --------------------------------------------------
// ASLAB & KEUANGAN (DHR-20)
// --------------------------------------------------

test("Aslab dapat membuat kelas pada mata kuliahnya dan ditolak pada mata kuliah lain", async () => {
  await seedDasar();

  const db = testEnv.authenticatedContext("a1").firestore();

  await assertSucceeds(
    setDoc(doc(db, "kelas/k2"), {
      ...dataKelas,
      nama: "Kelas B",
      dibuatPada: serverTimestamp(),
    })
  );

  await assertFails(
    setDoc(doc(db, "kelas/k3"), {
      ...dataKelas,
      nama: "Kelas Lain",
      mataKuliahId: "mk-2",
      dibuatPada: serverTimestamp(),
    })
  );
});

test("Aslab dapat menugaskan dan menonaktifkan Asprak, tetapi tidak dapat menghapus atau menugaskan Praktikan", async () => {
  await seedDasar();
  await seed({
    "users/ap2": profilAsprak,
  });

  const db = testEnv.authenticatedContext("a1").firestore();

  await assertSucceeds(
    setDoc(doc(db, "kelas/k1/penugasanAsprak/ap2"), {
      asprakId: "ap2",
      uid: "ap2",
      kelasId: "k1",
      status: "aktif",
      urutan: 2,
      dibuatPada: serverTimestamp(),
    })
  );

  await assertSucceeds(
    updateDoc(doc(db, "kelas/k1/penugasanAsprak/ap1"), {
      status: "nonaktif",
      dinonaktifkanPada: serverTimestamp(),
    })
  );

  await assertFails(deleteDoc(doc(db, "kelas/k1/penugasanAsprak/ap1")));

  await assertFails(
    setDoc(doc(db, "kelas/k1/penugasanAsprak/p1"), {
      asprakId: "p1",
      uid: "p1",
      kelasId: "k1",
      status: "aktif",
      urutan: 2,
      dibuatPada: serverTimestamp(),
    })
  );
});

test("Aslab dapat membaca sesi dan presensi, tetapi tidak dapat membuka sesi", async () => {
  await seedDasar({ sesiStatus: "belum-dibuka" });
  await seed({
    "sesi/s1/presensi/p1": {
      praktikanId: "p1",
      waktu: new Date(),
    },
  });

  const db = testEnv.authenticatedContext("a1").firestore();

  await assertSucceeds(getDoc(doc(db, "sesi/s1")));
  await assertSucceeds(getDoc(doc(db, "sesi/s1/presensi/p1")));
  await assertFails(
    updateDoc(doc(db, "sesi/s1"), {
      status: "dibuka",
      dibukaPada: serverTimestamp(),
    })
  );
});

test("Aslab dapat memperbarui status aktif ruang lab, sedangkan Asprak ditolak", async () => {
  await seedDasar();

  const dbAslab = testEnv.authenticatedContext("a1").firestore();
  const dbAsprak = testEnv.authenticatedContext("ap1").firestore();

  await assertSucceeds(
    updateDoc(doc(dbAslab, "labs/lab-1"), {
      isActive: false,
      diperbaruiPada: serverTimestamp(),
    })
  );

  await assertFails(
    updateDoc(doc(dbAsprak, "labs/lab-1"), {
      isActive: false,
      diperbaruiPada: serverTimestamp(),
    })
  );
});

test("Aslab dapat membaca tagihan dan pembayaran lab miliknya, tetapi ditolak untuk lab lain dan ditolak menulis", async () => {
  await seedDasar();
  await seed({
    "labs/lab-1/penugasanAslab/a1": { status: "aktif" },
    "tagihan/t1": {
      praktikanId: "p1",
      presensiId: "p1",
      sesiId: "s1",
      kelasId: "k1",
      mataKuliahId: "mk-1",
      laboratoriumId: "lab-1",
      nominal: 10000,
      alasan: "Terlambat > 15 menit",
      status: "dibayar",
      dibuatPada: new Date(),
      diperbaruiPada: new Date(),
    },
    "tagihan/t-lain": {
      praktikanId: "p1",
      presensiId: "p1",
      sesiId: "s-lain",
      kelasId: "k-lain",
      mataKuliahId: "mk-2",
      laboratoriumId: "lab-2",
      nominal: 10000,
      alasan: "Terlambat > 15 menit",
      status: "belum-dibayar",
      dibuatPada: new Date(),
      diperbaruiPada: new Date(),
    },
    "pembayaran/pay-1": {
      tagihanId: "t1",
      orderId: "pay-1",
      praktikanId: "p1",
      laboratoriumId: "lab-1",
      nominal: 10000,
      status: "success",
      dibuatPada: new Date(),
    },
    "pembayaran/pay-lain": {
      tagihanId: "t-lain",
      orderId: "pay-lain",
      praktikanId: "p1",
      laboratoriumId: "lab-2",
      nominal: 10000,
      status: "pending",
      dibuatPada: new Date(),
    },
  });

  const db = testEnv.authenticatedContext("a1").firestore();

  await assertSucceeds(getDoc(doc(db, "tagihan/t1")));
  await assertFails(getDoc(doc(db, "tagihan/t-lain")));
  await assertSucceeds(getDoc(doc(db, "pembayaran/pay-1")));
  await assertFails(getDoc(doc(db, "pembayaran/pay-lain")));

  await assertFails(
    setDoc(doc(db, "tagihan/t-palsu"), {
      praktikanId: "p1",
      mataKuliahId: "mk-1",
      nominal: 10000,
      status: "dibayar",
    })
  );
});
