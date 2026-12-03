import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  BottomSheet,
  Card,
  EmptyState,
  SearchBar,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import {
  MAKS_ASPRAK_PER_KELAS,
  type HasilAksi,
  type KelasAslab,
  type MataKuliahInfo,
  type PenugasanAsprakKelas,
  type ProfilAnggotaKelas,
} from '@/lib/kelas';
import type { Laboratorium } from '@/lib/laboratorium';
import type {
  BarisReviewBulk,
  PayloadBulkAsprak,
  PayloadBulkPraktikan,
} from '@/lib/validasi';

import { KerangkaTabAslab } from './kerangka-tab-aslab';
import { PanelBulkCsv } from './panel-bulk-csv';
import { PilihDropdownCari } from './pilih-dropdown-cari';
import { PopupTengahAslab } from './popup-tengah-aslab';

type SubTabDistribusi = 'praktikan' | 'asprak' | 'pindah';
type JenisPindah = 'praktikan' | 'asprak';

type AnggotaDihapus = {
  jenis: 'praktikan' | 'asprak';
  kelasId: string;
  namaKelas: string;
  uid: string;
  nama: string;
  nomorInduk: string;
};

type DistribusiAslabScreenProps = {
  daftarKelas: KelasAslab[];
  daftarLab: Laboratorium[];
  mataKuliah: MataKuliahInfo | null;
  statusKelas: 'memuat' | 'siap' | 'gagal';
  pesanGalatKelas?: string;
  onCobaLagiKelas: () => void;
  kelasIdAktif: string;
  onPilihKelas: (kelasId: string) => void;
  daftarPeserta: ProfilAnggotaKelas[];
  statusPeserta: 'memuat' | 'siap' | 'gagal';
  pesanGalatPeserta?: string;
  onCobaLagiPeserta: () => void;
  onTambahPraktikan: (kelasId: string, nim: string) => Promise<HasilAksi>;
  onHapusPraktikan: (
    kelasId: string,
    praktikanUid: string,
  ) => Promise<HasilAksi>;
  onSimpanBulkPraktikan: (
    baris: BarisReviewBulk<PayloadBulkPraktikan>[],
  ) => Promise<HasilAksi>;
  daftarMasterPraktikan: ProfilAnggotaKelas[];
  daftarMasterAsprak: ProfilAnggotaKelas[];
  penugasanByKelas: Record<string, PenugasanAsprakKelas[]>;
  statusAsprak: 'memuat' | 'siap' | 'gagal';
  pesanGalatAsprak?: string;
  onCobaLagiAsprak: () => void;
  onTugaskanAsprak: (kelasId: string, asprakUid: string) => Promise<HasilAksi>;
  onCabutAsprak: (kelasId: string, asprakUid: string) => Promise<HasilAksi>;
  onSimpanBulkAsprak: (
    baris: BarisReviewBulk<PayloadBulkAsprak>[],
  ) => Promise<HasilAksi>;
  kelasAsalPindahId: string;
  onPilihKelasAsalPindah: (kelasId: string) => void;
  daftarPesertaPindah: ProfilAnggotaKelas[];
  statusPesertaPindah: 'memuat' | 'siap' | 'gagal';
  pesanGalatPesertaPindah?: string;
  onCobaLagiPesertaPindah: () => void;
  onPindahkanPraktikan: (
    dariKelasId: string,
    keKelasId: string,
    praktikanUid: string,
  ) => Promise<HasilAksi>;
  onPindahkanAsprak: (
    dariKelasId: string,
    keKelasId: string,
    asprakUid: string,
  ) => Promise<HasilAksi>;
};

export function DistribusiAslabScreen({
  daftarKelas,
  daftarLab,
  mataKuliah,
  statusKelas,
  pesanGalatKelas,
  onCobaLagiKelas,
  kelasIdAktif,
  onPilihKelas,
  daftarPeserta,
  statusPeserta,
  pesanGalatPeserta,
  onCobaLagiPeserta,
  onTambahPraktikan,
  onHapusPraktikan,
  onSimpanBulkPraktikan,
  daftarMasterPraktikan,
  daftarMasterAsprak,
  penugasanByKelas,
  statusAsprak,
  pesanGalatAsprak,
  onCobaLagiAsprak,
  onTugaskanAsprak,
  onCabutAsprak,
  onSimpanBulkAsprak,
  kelasAsalPindahId,
  onPilihKelasAsalPindah,
  daftarPesertaPindah,
  statusPesertaPindah,
  pesanGalatPesertaPindah,
  onCobaLagiPesertaPindah,
  onPindahkanPraktikan,
  onPindahkanAsprak,
}: DistribusiAslabScreenProps) {
  const tema = useTheme();

  const [subTab, setSubTab] = useState<SubTabDistribusi>('praktikan');
  const [modalSinglePraktikan, setModalSinglePraktikan] = useState(false);
  const [modalBulkPraktikan, setModalBulkPraktikan] = useState(false);
  const [galatSinglePraktikan, setGalatSinglePraktikan] = useState<string | null>(
    null,
  );

  const [modalSingleAsprak, setModalSingleAsprak] = useState(false);
  const [modalBulkAsprak, setModalBulkAsprak] = useState(false);
  const [galatSingleAsprak, setGalatSingleAsprak] = useState<string | null>(
    null,
  );

  const [cariPeserta, setCariPeserta] = useState('');
  const [praktikanUidDipilih, setPraktikanUidDipilih] = useState('');

  const [cariKelasAsprak, setCariKelasAsprak] = useState('');
  const [kelasTerbukaMap, setKelasTerbukaMap] = useState<
    Record<string, boolean>
  >({});
  const [asprakUidDipilih, setAsprakUidDipilih] = useState('');

  const [jenisPindah, setJenisPindah] = useState<JenisPindah>('praktikan');
  const [keKelasIdPindah, setKeKelasIdPindah] = useState('');
  const [anggotaPindahUid, setAnggotaPindahUid] = useState('');
  const [konfirmasiPindah, setKonfirmasiPindah] = useState(false);

  const [menyimpan, setMenyimpan] = useState(false);
  const [anggotaDihapus, setAnggotaDihapus] = useState<AnggotaDihapus | null>(
    null,
  );
  const [umpanBalik, setUmpanBalik] = useState<{
    jenis: 'sukses' | 'gagal';
    pesan: string;
  } | null>(null);

  const kelasAktif =
    daftarKelas.find((k) => k.id === kelasIdAktif) ?? daftarKelas[0];

  const opsiKelas = useMemo(
    () =>
      daftarKelas.map((item) => ({
        nilai: item.id,
        label: item.nama,
        sublabel: `Lab: ${item.lab}`,
      })),
    [daftarKelas],
  );

  const opsiKelasDenganKuota = useMemo(
    () =>
      daftarKelas.map((item) => {
        const jumlah = (penugasanByKelas[item.id] ?? []).length;
        return {
          nilai: item.id,
          label: item.nama,
          sublabel: `Lab: ${item.lab} · ${jumlah}/${MAKS_ASPRAK_PER_KELAS} Aktif`,
        };
      }),
    [daftarKelas, penugasanByKelas],
  );

  const matkulUntukCsv = useMemo(
    () =>
      mataKuliah
        ? [{ id: mataKuliah.id, nama: mataKuliah.nama, kode: mataKuliah.kode }]
        : [],
    [mataKuliah],
  );

  const labUntukCsv = useMemo(
    () =>
      daftarLab.map((item) => ({
        id: item.id,
        name: item.name,
        code: item.code,
      })),
    [daftarLab],
  );

  const kelasUntukCsv = useMemo(
    () =>
      daftarKelas.map((item) => ({
        id: item.id,
        nama: item.nama,
        mataKuliahId: item.mataKuliahId,
      })),
    [daftarKelas],
  );

  const pesertaTersaring = useMemo(() => {
    const kueri = cariPeserta.trim().toLowerCase();
    if (!kueri) return daftarPeserta;
    return daftarPeserta.filter(
      (item) =>
        item.nama.toLowerCase().includes(kueri) ||
        item.nomorInduk.toLowerCase().includes(kueri),
    );
  }, [cariPeserta, daftarPeserta]);

  const kelasAsprakTersaring = useMemo(() => {
    const kueri = cariKelasAsprak.trim().toLowerCase();
    if (!kueri) return daftarKelas;
    return daftarKelas.filter(
      (item) =>
        item.nama.toLowerCase().includes(kueri) ||
        item.lab.toLowerCase().includes(kueri),
    );
  }, [cariKelasAsprak, daftarKelas]);

  const asprakAktifDiKelas = useMemo(
    () => (kelasAktif ? (penugasanByKelas[kelasAktif.id] ?? []) : []),
    [kelasAktif, penugasanByKelas],
  );

  const kandidatAsprakTersedia = useMemo(() => {
    const aktifSet = new Set(asprakAktifDiKelas.map((item) => item.uid));
    return daftarMasterAsprak.filter((item) => !aktifSet.has(item.uid));
  }, [asprakAktifDiKelas, daftarMasterAsprak]);

  const kandidatDipilih =
    kandidatAsprakTersedia.find((item) => item.uid === asprakUidDipilih) ??
    kandidatAsprakTersedia[0];

  const kandidatPraktikanTersedia = useMemo(() => {
    const pesertaSet = new Set(kelasAktif?.pesertaIds ?? []);
    return daftarMasterPraktikan.filter((item) => !pesertaSet.has(item.uid));
  }, [daftarMasterPraktikan, kelasAktif]);

  const kandidatPraktikanDipilih =
    kandidatPraktikanTersedia.find(
      (item) => item.uid === praktikanUidDipilih,
    ) ?? kandidatPraktikanTersedia[0];

  const kelasAsalPindah =
    daftarKelas.find((k) => k.id === kelasAsalPindahId) ?? daftarKelas[0];

  const opsiKelasAsalPindah = useMemo(
    () =>
      daftarKelas.map((item) => ({
        nilai: item.id,
        label: item.nama,
        sublabel: `Lab: ${item.lab}`,
      })),
    [daftarKelas],
  );

  const daftarKelasTujuanPindah = useMemo(() => {
    if (!kelasAsalPindah) return [];
    return daftarKelas.filter(
      (item) =>
        item.id !== kelasAsalPindah.id &&
        item.mataKuliahId === kelasAsalPindah.mataKuliahId,
    );
  }, [daftarKelas, kelasAsalPindah]);

  const kelasTujuanPindah =
    daftarKelasTujuanPindah.find((k) => k.id === keKelasIdPindah) ??
    daftarKelasTujuanPindah[0];

  const opsiKelasTujuanPindah = useMemo(
    () =>
      daftarKelasTujuanPindah.map((item) => {
        if (jenisPindah === 'asprak') {
          const jumlah = (penugasanByKelas[item.id] ?? []).length;
          return {
            nilai: item.id,
            label: item.nama,
            sublabel: `Lab: ${item.lab} · ${jumlah}/${MAKS_ASPRAK_PER_KELAS} Aktif`,
          };
        }
        return {
          nilai: item.id,
          label: item.nama,
          sublabel: `Lab: ${item.lab}`,
        };
      }),
    [daftarKelasTujuanPindah, jenisPindah, penugasanByKelas],
  );

  const daftarKandidatPindah = useMemo(() => {
    if (!kelasAsalPindah) return [];
    if (jenisPindah === 'praktikan') {
      return daftarPesertaPindah;
    }
    return penugasanByKelas[kelasAsalPindah.id] ?? [];
  }, [daftarPesertaPindah, jenisPindah, kelasAsalPindah, penugasanByKelas]);

  const anggotaTerpilihPindah =
    daftarKandidatPindah.find((item) => item.uid === anggotaPindahUid) ??
    daftarKandidatPindah[0];

  const opsiAnggotaPindah = useMemo(
    () =>
      daftarKandidatPindah.map((item) => ({
        nilai: item.uid,
        label: item.nama,
        sublabel: item.nomorInduk,
      })),
    [daftarKandidatPindah],
  );

  const asprakDiKelasTujuan = kelasTujuanPindah
    ? (penugasanByKelas[kelasTujuanPindah.id] ?? [])
    : [];
  const tujuanAsprakPenuh =
    jenisPindah === 'asprak' &&
    Boolean(kelasTujuanPindah) &&
    asprakDiKelasTujuan.length >= MAKS_ASPRAK_PER_KELAS;
  const sudahAktifDiTujuan =
    jenisPindah === 'asprak' &&
    Boolean(anggotaTerpilihPindah) &&
    asprakDiKelasTujuan.some((item) => item.uid === anggotaTerpilihPindah?.uid);

  const bisaPindahkan =
    Boolean(kelasAsalPindah) &&
    Boolean(kelasTujuanPindah) &&
    Boolean(anggotaTerpilihPindah) &&
    !tujuanAsprakPenuh &&
    !sudahAktifDiTujuan;

  const alasanTidakBisaPindah = !kelasAsalPindah || !kelasTujuanPindah
    ? 'Pilih kelas asal dan kelas tujuan pada mata kuliah yang sama'
    : !anggotaTerpilihPindah
      ? `Pilih ${jenisPindah === 'praktikan' ? 'praktikan' : 'Asprak'} dari kelas asal`
      : sudahAktifDiTujuan
        ? 'Asprak sudah aktif bertugas di kelas tujuan'
        : tujuanAsprakPenuh
          ? `Kelas tujuan sudah memiliki ${MAKS_ASPRAK_PER_KELAS}/${MAKS_ASPRAK_PER_KELAS} Asprak aktif`
          : undefined;

  function toggleExpandKelas(kelasId: string) {
    setKelasTerbukaMap((sebelum) => ({
      ...sebelum,
      [kelasId]: !sebelum[kelasId],
    }));
  }

  async function aksiTambahPraktikan() {
    if (!kelasAktif || !kandidatPraktikanDipilih || menyimpan) return;

    setGalatSinglePraktikan(null);
    setMenyimpan(true);
    const hasil = await onTambahPraktikan(
      kelasAktif.id,
      kandidatPraktikanDipilih.nomorInduk,
    );
    setMenyimpan(false);

    if (hasil.ok) {
      setUmpanBalik({
        jenis: 'sukses',
        pesan: hasil.pesan,
      });
      setPraktikanUidDipilih('');
      setGalatSinglePraktikan(null);
      setModalSinglePraktikan(false);
      return;
    }

    setGalatSinglePraktikan(hasil.pesan);
  }

  async function aksiTugaskanAsprak() {
    if (!kelasAktif || !kandidatDipilih || menyimpan) return;

    setGalatSingleAsprak(null);
    setMenyimpan(true);
    const hasil = await onTugaskanAsprak(kelasAktif.id, kandidatDipilih.uid);
    setMenyimpan(false);

    if (hasil.ok) {
      setUmpanBalik({
        jenis: 'sukses',
        pesan: hasil.pesan,
      });
      setAsprakUidDipilih('');
      setGalatSingleAsprak(null);
      setModalSingleAsprak(false);
      return;
    }

    setGalatSingleAsprak(hasil.pesan);
  }

  async function aksiKonfirmasiHapus() {
    if (!anggotaDihapus || menyimpan) return;

    setMenyimpan(true);
    const hasil =
      anggotaDihapus.jenis === 'praktikan'
        ? await onHapusPraktikan(anggotaDihapus.kelasId, anggotaDihapus.uid)
        : await onCabutAsprak(anggotaDihapus.kelasId, anggotaDihapus.uid);
    setMenyimpan(false);

    setAnggotaDihapus(null);
    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });
  }

  async function aksiPindahkan() {
    if (
      !kelasAsalPindah ||
      !kelasTujuanPindah ||
      !anggotaTerpilihPindah ||
      menyimpan
    ) {
      setKonfirmasiPindah(false);
      return;
    }

    setMenyimpan(true);
    const hasil =
      jenisPindah === 'praktikan'
        ? await onPindahkanPraktikan(
            kelasAsalPindah.id,
            kelasTujuanPindah.id,
            anggotaTerpilihPindah.uid,
          )
        : await onPindahkanAsprak(
            kelasAsalPindah.id,
            kelasTujuanPindah.id,
            anggotaTerpilihPindah.uid,
          );
    setMenyimpan(false);

    setKonfirmasiPindah(false);
    if (hasil.ok) {
      setAnggotaPindahUid('');
    }
    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });
  }

  return (
    <KerangkaTabAslab judul="Distribusi Anggota">
      <View className="gap-three">
        <View className="flex-row gap-one rounded-lg border border-border bg-surfaceMuted p-one">
          {(
            [
              { id: 'praktikan', label: 'Praktikan' },
              { id: 'asprak', label: 'Asprak' },
              { id: 'pindah', label: 'Pindah Lab' },
            ] as const
          ).map((item) => {
            const aktif = subTab === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityLabel={`Tab ${item.label}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: aktif }}
                onPress={() => setSubTab(item.id)}
                className={`min-h-touch flex-1 items-center justify-center rounded-md px-two ${
                  aktif
                    ? 'bg-primary'
                    : 'bg-transparent active:bg-backgroundSelected'
                }`}
              >
                <Text
                  className={`text-small font-semibold ${
                    aktif ? 'text-primaryText' : 'text-textSecondary'
                  }`}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {umpanBalik ? (
          <Banner
            jenis={umpanBalik.jenis}
            pesan={umpanBalik.pesan}
            onTutup={() => setUmpanBalik(null)}
          />
        ) : null}

        {subTab === 'praktikan' ? (
          <View className="gap-three">
            {statusKelas === 'memuat' ? (
              <View className="gap-two">
                <Skeleton className="h-24 w-full rounded-lg" />
                <Skeleton className="h-24 w-full rounded-lg" />
              </View>
            ) : null}

            {statusKelas === 'gagal' ? (
              <Card tone="muted" className="gap-three">
                <Banner
                  jenis="gagal"
                  pesan={pesanGalatKelas ?? 'Gagal memuat daftar kelas.'}
                />
                <AppButton
                  accessibilityLabel="Muat ulang daftar kelas"
                  label="Coba Lagi"
                  onPress={onCobaLagiKelas}
                  variant="secondary"
                />
              </Card>
            ) : null}

            {statusKelas === 'siap' && daftarKelas.length === 0 ? (
              <Card tone="muted">
                <EmptyState
                  deskripsi="Buat kelas praktikum terlebih dahulu di tab Lab sebelum mendistribusikan praktikan."
                  judul="Belum ada kelas"
                />
              </Card>
            ) : null}

            {statusKelas === 'siap' && daftarKelas.length > 0 ? (
              <View className="gap-three">
                <View className="flex-row gap-two">
                  <AppButton
                    accessibilityLabel="Tambah satu praktikan dengan NIM"
                    className="flex-1"
                    label="Single Insert"
                    onPress={() => {
                      setGalatSinglePraktikan(null);
                      setModalSinglePraktikan(true);
                    }}
                    size="sm"
                    variant="primary"
                  />
                  <AppButton
                    accessibilityLabel="Impor massal praktikan lewat CSV"
                    className="flex-1"
                    label="Bulk Insert"
                    onPress={() => setModalBulkPraktikan(true)}
                    size="sm"
                    variant="secondary"
                  />
                </View>

                <Card tone="muted" className="gap-two">
                  <View className="gap-one">
                    <Text className="text-caption font-medium text-textSecondary">
                      Pilih Kelas
                    </Text>
                    <PilihDropdownCari
                      label="Pilih Kelas"
                      nilai={kelasAktif?.id ?? ''}
                      onPilih={onPilihKelas}
                      opsi={opsiKelas}
                      placeholder="Pilih kelas"
                      placeholderCari="Cari nama kelas atau lab..."
                    />
                  </View>
                  <View className="flex-row items-center justify-between gap-two pt-one">
                    <Text className="text-caption text-textSecondary">
                      Total peserta terdaftar
                    </Text>
                    <StatusBadge
                      label={`${daftarPeserta.length} praktikan`}
                      tone="neutral"
                    />
                  </View>
                </Card>

                <SearchBar
                  accessibilityLabel="Cari praktikan berdasarkan nama atau NIM"
                  nilai={cariPeserta}
                  onUbah={setCariPeserta}
                  placeholder="Cari nama atau NIM peserta..."
                />

                {statusPeserta === 'memuat' ? (
                  <View className="gap-two">
                    <Skeleton className="h-20 w-full rounded-lg" />
                    <Skeleton className="h-20 w-full rounded-lg" />
                  </View>
                ) : null}

                {statusPeserta === 'gagal' ? (
                  <Card tone="muted" className="gap-three">
                    <Banner
                      jenis="gagal"
                      pesan={
                        pesanGalatPeserta ??
                        'Gagal memuat daftar peserta kelas.'
                      }
                    />
                    <AppButton
                      accessibilityLabel="Muat ulang daftar peserta"
                      label="Coba Lagi"
                      onPress={onCobaLagiPeserta}
                      variant="secondary"
                    />
                  </Card>
                ) : null}

                {statusPeserta === 'siap' && pesertaTersaring.length === 0 ? (
                  <Card tone="muted">
                    <EmptyState
                      aksi={
                        cariPeserta.trim()
                          ? {
                              label: 'Reset',
                              onPress: () => setCariPeserta(''),
                            }
                          : {
                              label: 'Single Insert',
                              onPress: () => {
                                setGalatSinglePraktikan(null);
                                setModalSinglePraktikan(true);
                              },
                            }
                      }
                      deskripsi={
                        cariPeserta.trim()
                          ? 'Ubah kata kunci nama atau NIM untuk melihat peserta lainnya.'
                          : 'Gunakan tombol Single Insert atau Bulk Insert untuk menambahkan praktikan ke kelas ini.'
                      }
                      judul={
                        cariPeserta.trim()
                          ? 'Peserta tidak ditemukan'
                          : 'Belum ada praktikan di kelas ini'
                      }
                    />
                  </Card>
                ) : null}

                {statusPeserta === 'siap' && pesertaTersaring.length > 0 ? (
                  <View className="gap-two">
                    {pesertaTersaring.map((peserta) => (
                      <Card key={peserta.uid} tone="default">
                        <View className="flex-row items-center justify-between gap-two">
                          <View className="flex-1">
                            <Text className="text-body font-semibold text-text">
                              {peserta.nama}
                            </Text>
                            <Text className="text-small text-textSecondary">
                              NIM: {peserta.nomorInduk}
                            </Text>
                          </View>

                          <Pressable
                            accessibilityLabel={`Hapus ${peserta.nama} dari kelas`}
                            accessibilityRole="button"
                            disabled={menyimpan}
                            onPress={() =>
                              kelasAktif &&
                              setAnggotaDihapus({
                                jenis: 'praktikan',
                                kelasId: kelasAktif.id,
                                namaKelas: kelasAktif.nama,
                                uid: peserta.uid,
                                nama: peserta.nama,
                                nomorInduk: peserta.nomorInduk,
                              })
                            }
                            className="min-h-touch justify-center px-two active:opacity-60"
                          >
                            <Text className="text-small font-semibold text-danger">
                              Hapus
                            </Text>
                          </Pressable>
                        </View>
                      </Card>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {subTab === 'asprak' ? (
          <View className="gap-three">
            {statusKelas === 'memuat' || statusAsprak === 'memuat' ? (
              <View className="gap-two">
                <Skeleton className="h-24 w-full rounded-lg" />
                <Skeleton className="h-24 w-full rounded-lg" />
              </View>
            ) : null}

            {statusKelas === 'gagal' || statusAsprak === 'gagal' ? (
              <Card tone="muted" className="gap-three">
                <Banner
                  jenis="gagal"
                  pesan={
                    pesanGalatKelas ??
                    pesanGalatAsprak ??
                    'Gagal memuat data penugasan Asprak.'
                  }
                />
                <AppButton
                  accessibilityLabel="Muat ulang penugasan Asprak"
                  label="Coba Lagi"
                  onPress={() => {
                    onCobaLagiKelas();
                    onCobaLagiAsprak();
                  }}
                  variant="secondary"
                />
              </Card>
            ) : null}

            {statusKelas === 'siap' &&
            statusAsprak === 'siap' &&
            daftarKelas.length === 0 ? (
              <Card tone="muted">
                <EmptyState
                  deskripsi="Buat kelas praktikum terlebih dahulu di tab Lab sebelum menugaskan Asprak."
                  judul="Belum ada kelas"
                />
              </Card>
            ) : null}

            {statusKelas === 'siap' &&
            statusAsprak === 'siap' &&
            daftarKelas.length > 0 ? (
              <View className="gap-three">
                <View className="flex-row gap-two">
                  <AppButton
                    accessibilityLabel="Tugaskan satu Asprak ke kelas"
                    className="flex-1"
                    label="Single Insert"
                    onPress={() => {
                      setGalatSingleAsprak(null);
                      setModalSingleAsprak(true);
                    }}
                    size="sm"
                    variant="primary"
                  />
                  <AppButton
                    accessibilityLabel="Impor massal penugasan Asprak lewat CSV"
                    className="flex-1"
                    label="Bulk Insert"
                    onPress={() => setModalBulkAsprak(true)}
                    size="sm"
                    variant="secondary"
                  />
                </View>

                <SearchBar
                  accessibilityLabel="Cari kelas berdasarkan nama kelas atau lab"
                  nilai={cariKelasAsprak}
                  onUbah={setCariKelasAsprak}
                  placeholder="Cari nama kelas atau lab..."
                />

                {kelasAsprakTersaring.length === 0 ? (
                  <Card tone="muted">
                    <EmptyState
                      aksi={{
                        label: 'Reset',
                        onPress: () => setCariKelasAsprak(''),
                      }}
                      deskripsi="Ubah kata kunci pencarian untuk melihat kelas lainnya."
                      judul="Kelas tidak ditemukan"
                    />
                  </Card>
                ) : (
                  <View className="gap-two">
                    {kelasAsprakTersaring.map((kelas) => {
                      const daftarAsprakKelas =
                        penugasanByKelas[kelas.id] ?? [];
                      const terbuka = Boolean(kelasTerbukaMap[kelas.id]);
                      const penuh =
                        daftarAsprakKelas.length >= MAKS_ASPRAK_PER_KELAS;

                      return (
                        <Card key={kelas.id} tone="default" className="gap-two">
                          <Pressable
                            accessibilityLabel={`${terbuka ? 'Tutup' : 'Lihat'} detail Asprak ${kelas.nama}`}
                            accessibilityRole="button"
                            onPress={() => toggleExpandKelas(kelas.id)}
                            className="min-h-touch flex-row items-center justify-between gap-two active:opacity-70"
                          >
                            <View className="flex-1">
                              <Text className="text-body font-semibold text-text">
                                {kelas.nama}
                              </Text>
                              <Text className="text-caption text-textSecondary">
                                Lab: {kelas.lab}
                              </Text>
                            </View>

                            <View className="flex-row items-center gap-two">
                              <StatusBadge
                                label={`${daftarAsprakKelas.length}/${MAKS_ASPRAK_PER_KELAS} Aktif`}
                                tone={penuh ? 'success' : 'warning'}
                              />
                              <SymbolView
                                name={{
                                  ios: terbuka
                                    ? 'chevron.up'
                                    : 'chevron.down',
                                  android: terbuka
                                    ? 'expand_less'
                                    : 'expand_more',
                                  web: terbuka
                                    ? 'expand_less'
                                    : 'expand_more',
                                }}
                                size={20}
                                tintColor={tema.textSecondary}
                              />
                            </View>
                          </Pressable>

                          {terbuka ? (
                            <View className="gap-two border-t border-border pt-two">
                              {daftarAsprakKelas.length === 0 ? (
                                <Text className="text-small text-textSecondary">
                                  Belum ada Asprak ditugaskan di kelas ini.
                                </Text>
                              ) : (
                                daftarAsprakKelas.map((asprak, indeks) => (
                                  <View
                                    key={asprak.uid}
                                    className="flex-row items-center justify-between gap-two rounded-md border border-border bg-surfaceMuted px-twoHalf py-two"
                                  >
                                    <View className="flex-1">
                                      <Text className="text-body font-semibold text-text">
                                        Asprak {indeks + 1}: {asprak.nama}
                                      </Text>
                                      <Text className="text-caption text-textSecondary">
                                        {asprak.nomorInduk}
                                      </Text>
                                    </View>

                                    <Pressable
                                      accessibilityLabel={`Cabut penugasan ${asprak.nama} dari ${kelas.nama}`}
                                      accessibilityRole="button"
                                      disabled={menyimpan}
                                      onPress={() =>
                                        setAnggotaDihapus({
                                          jenis: 'asprak',
                                          kelasId: kelas.id,
                                          namaKelas: kelas.nama,
                                          uid: asprak.uid,
                                          nama: asprak.nama,
                                          nomorInduk: asprak.nomorInduk,
                                        })
                                      }
                                      className="min-h-touch justify-center px-two active:opacity-60"
                                    >
                                      <Text className="text-small font-semibold text-danger">
                                        Cabut
                                      </Text>
                                    </Pressable>
                                  </View>
                                ))
                              )}
                            </View>
                          ) : null}
                        </Card>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}
          </View>
        ) : null}

        {subTab === 'pindah' ? (
          <View className="gap-three">
            <View className="flex-row gap-two">
              <AppButton
                accessibilityLabel="Pindahkan praktikan"
                className="flex-1"
                label="Pindah Praktikan"
                onPress={() => {
                  setJenisPindah('praktikan');
                  setAnggotaPindahUid('');
                }}
                size="sm"
                variant={jenisPindah === 'praktikan' ? 'primary' : 'secondary'}
              />
              <AppButton
                accessibilityLabel="Pindahkan Asprak"
                className="flex-1"
                label="Pindah Asprak"
                onPress={() => {
                  setJenisPindah('asprak');
                  setAnggotaPindahUid('');
                }}
                size="sm"
                variant={jenisPindah === 'asprak' ? 'primary' : 'secondary'}
              />
            </View>

            {statusKelas === 'memuat' ? (
              <View className="gap-two">
                <Skeleton className="h-24 w-full rounded-lg" />
                <Skeleton className="h-24 w-full rounded-lg" />
              </View>
            ) : null}

            {statusKelas === 'gagal' ? (
              <Card tone="muted" className="gap-three">
                <Banner
                  jenis="gagal"
                  pesan={pesanGalatKelas ?? 'Gagal memuat daftar kelas.'}
                />
                <AppButton
                  accessibilityLabel="Muat ulang daftar kelas"
                  label="Coba Lagi"
                  onPress={onCobaLagiKelas}
                  size="sm"
                  variant="secondary"
                />
              </Card>
            ) : null}

            {statusKelas === 'siap' && daftarKelas.length < 2 ? (
              <Card tone="muted">
                <EmptyState
                  deskripsi="Buat minimal dua kelas pada mata kuliah yang sama di tab Lab agar anggota dapat dipindahkan antarkelas."
                  ikon={
                    <SymbolView
                      name={{
                        ios: 'arrow.left.arrow.right',
                        android: 'swap_horiz',
                        web: 'swap_horiz',
                      }}
                      size={32}
                      tintColor={tema.primary}
                    />
                  }
                  judul="Belum Ada Kelas Tujuan"
                />
              </Card>
            ) : null}

            {statusKelas === 'siap' && daftarKelas.length >= 2 ? (
              <Card tone="muted" className="gap-three">
                <View className="gap-one">
                  <Text className="text-subtitle font-semibold text-text">
                    Pindah Lab / Kelas (Matkul Sama)
                  </Text>
                  <Text className="text-small text-textSecondary">
                    Riwayat sesi dan presensi lama tetap dipertahankan;
                    perpindahan berlaku untuk sesi berikutnya.
                  </Text>
                </View>

                <View className="gap-one">
                  <Text className="text-caption font-medium text-textSecondary">
                    Dari Kelas Asal
                  </Text>
                  <PilihDropdownCari
                    label="Pilih Kelas Asal"
                    nilai={kelasAsalPindah?.id ?? ''}
                    onPilih={(id) => {
                      onPilihKelasAsalPindah(id);
                      setAnggotaPindahUid('');
                      if (id === keKelasIdPindah) {
                        setKeKelasIdPindah('');
                      }
                    }}
                    opsi={opsiKelasAsalPindah}
                    placeholder="Pilih kelas asal"
                    placeholderCari="Cari nama kelas atau lab..."
                  />
                </View>

                <View className="gap-one">
                  <Text className="text-caption font-medium text-textSecondary">
                    Ke Kelas Tujuan (Mata Kuliah Sama)
                  </Text>
                  {opsiKelasTujuanPindah.length === 0 ? (
                    <Text className="text-small text-textSecondary">
                      Tidak ada kelas lain pada mata kuliah yang sama.
                    </Text>
                  ) : (
                    <PilihDropdownCari
                      label="Pilih Kelas Tujuan"
                      nilai={kelasTujuanPindah?.id ?? ''}
                      onPilih={setKeKelasIdPindah}
                      opsi={opsiKelasTujuanPindah}
                      placeholder="Pilih kelas tujuan"
                      placeholderCari="Cari nama kelas atau lab..."
                    />
                  )}
                </View>

                <View className="gap-one">
                  <Text className="text-caption font-medium text-textSecondary">
                    Pilih {jenisPindah === 'praktikan' ? 'Praktikan' : 'Asprak'}
                  </Text>

                  {jenisPindah === 'praktikan' &&
                  statusPesertaPindah === 'memuat' ? (
                    <Skeleton className="h-12 w-full rounded-md" />
                  ) : null}

                  {jenisPindah === 'praktikan' &&
                  statusPesertaPindah === 'gagal' ? (
                    <View className="gap-two">
                      <Banner
                        jenis="gagal"
                        pesan={
                          pesanGalatPesertaPindah ??
                          'Gagal memuat daftar praktikan kelas asal.'
                        }
                      />
                      <AppButton
                        accessibilityLabel="Muat ulang daftar praktikan kelas asal"
                        label="Coba Lagi"
                        onPress={onCobaLagiPesertaPindah}
                        size="sm"
                        variant="secondary"
                      />
                    </View>
                  ) : null}

                  {jenisPindah === 'asprak' && statusAsprak === 'memuat' ? (
                    <Skeleton className="h-12 w-full rounded-md" />
                  ) : null}

                  {jenisPindah === 'asprak' && statusAsprak === 'gagal' ? (
                    <View className="gap-two">
                      <Banner
                        jenis="gagal"
                        pesan={
                          pesanGalatAsprak ??
                          'Gagal memuat daftar Asprak kelas asal.'
                        }
                      />
                      <AppButton
                        accessibilityLabel="Muat ulang daftar Asprak kelas asal"
                        label="Coba Lagi"
                        onPress={onCobaLagiAsprak}
                        size="sm"
                        variant="secondary"
                      />
                    </View>
                  ) : null}

                  {((jenisPindah === 'praktikan' &&
                    statusPesertaPindah === 'siap') ||
                    (jenisPindah === 'asprak' && statusAsprak === 'siap')) &&
                  opsiAnggotaPindah.length === 0 ? (
                    <Text className="text-small text-textSecondary">
                      Tidak ada{' '}
                      {jenisPindah === 'praktikan'
                        ? 'praktikan'
                        : 'Asprak aktif'}{' '}
                      di kelas asal.
                    </Text>
                  ) : null}

                  {((jenisPindah === 'praktikan' &&
                    statusPesertaPindah === 'siap') ||
                    (jenisPindah === 'asprak' && statusAsprak === 'siap')) &&
                  opsiAnggotaPindah.length > 0 ? (
                    <PilihDropdownCari
                      label={`Pilih ${jenisPindah === 'praktikan' ? 'Praktikan' : 'Asprak'}`}
                      nilai={anggotaTerpilihPindah?.uid ?? ''}
                      onPilih={setAnggotaPindahUid}
                      opsi={opsiAnggotaPindah}
                      placeholder={`Pilih ${jenisPindah === 'praktikan' ? 'praktikan' : 'Asprak'}`}
                      placeholderCari={
                        jenisPindah === 'praktikan'
                          ? 'Cari nama atau NIM praktikan...'
                          : 'Cari nama atau nomor induk Asprak...'
                      }
                    />
                  ) : null}
                </View>

                {tujuanAsprakPenuh ? (
                  <Banner
                    jenis="gagal"
                    pesan={`Kelas ${kelasTujuanPindah?.nama ?? 'tujuan'} sudah memiliki ${MAKS_ASPRAK_PER_KELAS}/${MAKS_ASPRAK_PER_KELAS} Asprak aktif.`}
                  />
                ) : null}

                {sudahAktifDiTujuan && !tujuanAsprakPenuh ? (
                  <Banner
                    jenis="gagal"
                    pesan={`${anggotaTerpilihPindah?.nama ?? 'Asprak'} sudah aktif bertugas di ${kelasTujuanPindah?.nama ?? 'kelas tujuan'}.`}
                  />
                ) : null}

                <AppButton
                  accessibilityLabel="Pindahkan anggota ke kelas tujuan"
                  disabled={!bisaPindahkan || menyimpan}
                  disabledReason={alasanTidakBisaPindah}
                  fullWidth
                  label="Pindahkan Anggota"
                  loading={menyimpan}
                  onPress={() => setKonfirmasiPindah(true)}
                />
              </Card>
            ) : null}
          </View>
        ) : null}
      </View>

      <BottomSheet
        bahaya
        deskripsi={
          anggotaDihapus
            ? anggotaDihapus.jenis === 'praktikan'
              ? `${anggotaDihapus.nama} (${anggotaDihapus.nomorInduk}) akan dihapus dari ${anggotaDihapus.namaKelas}.`
              : `Penugasan ${anggotaDihapus.nama} (${anggotaDihapus.nomorInduk}) di ${anggotaDihapus.namaKelas} akan dinonaktifkan.`
            : undefined
        }
        judul={
          anggotaDihapus?.jenis === 'asprak'
            ? 'Cabut Penugasan Asprak?'
            : 'Hapus Praktikan dari Kelas?'
        }
        labelBatal="Batal"
        labelKonfirmasi={
          anggotaDihapus?.jenis === 'asprak' ? 'Ya, Cabut' : 'Ya, Hapus'
        }
        onClose={() => {
          if (!menyimpan) setAnggotaDihapus(null);
        }}
        onKonfirmasi={() => void aksiKonfirmasiHapus()}
        visible={anggotaDihapus !== null}
      />

      <BottomSheet
        deskripsi={
          anggotaTerpilihPindah && kelasAsalPindah && kelasTujuanPindah
            ? `Pindahkan ${anggotaTerpilihPindah.nama} (${anggotaTerpilihPindah.nomorInduk}) dari ${kelasAsalPindah.nama} ke ${kelasTujuanPindah.nama}? Riwayat sesi dan presensi lama tetap tersimpan.`
            : undefined
        }
        judul="Konfirmasi Perpindahan"
        labelBatal="Batal"
        labelKonfirmasi="Ya, Pindahkan"
        onClose={() => {
          if (!menyimpan) setKonfirmasiPindah(false);
        }}
        onKonfirmasi={() => void aksiPindahkan()}
        visible={konfirmasiPindah}
      />

      <PopupTengahAslab
        judul="Tambah Praktikan ke Kelas"
        nonaktifkanTutup={menyimpan}
        onClose={() => {
          setModalSinglePraktikan(false);
          setGalatSinglePraktikan(null);
        }}
        visible={modalSinglePraktikan}
      >
        {galatSinglePraktikan ? (
          <Banner
            jenis="gagal"
            onTutup={() => setGalatSinglePraktikan(null)}
            pesan={galatSinglePraktikan}
          />
        ) : null}

        <View className="gap-one">
          <Text className="text-caption font-medium text-textSecondary">
            Pilih Kelas
          </Text>
          <PilihDropdownCari
            dalamModal
            label="Pilih Kelas"
            nilai={kelasAktif?.id ?? ''}
            onPilih={onPilihKelas}
            opsi={opsiKelas}
            placeholder="Pilih kelas tujuan"
            placeholderCari="Cari nama kelas atau lab..."
          />
        </View>

        <View className="gap-one">
          <Text className="text-caption font-medium text-textSecondary">
            Pilih Praktikan
          </Text>
          <PilihDropdownCari
            dalamModal
            label="Pilih Praktikan"
            nilai={kandidatPraktikanDipilih?.uid ?? ''}
            onPilih={setPraktikanUidDipilih}
            opsi={kandidatPraktikanTersedia.map((item) => ({
              nilai: item.uid,
              label: item.nama,
              sublabel: item.nomorInduk,
            }))}
            pesanKosong="Semua akun praktikan sudah terdaftar di kelas ini atau tidak ada yang cocok."
            placeholder="Pilih praktikan"
            placeholderCari="Cari nama atau NIM praktikan..."
          />
        </View>

        <View className="flex-row gap-two pt-one">
          <AppButton
            accessibilityLabel="Batal tambah praktikan"
            className="flex-1"
            disabled={menyimpan}
            label="Batal"
            onPress={() => {
              setModalSinglePraktikan(false);
              setGalatSinglePraktikan(null);
            }}
            size="sm"
            variant="secondary"
          />
          <AppButton
            accessibilityLabel="Tambahkan praktikan ke kelas"
            className="flex-1"
            disabled={!kelasAktif || !kandidatPraktikanDipilih || menyimpan}
            disabledReason={
              !kelasAktif
                ? 'Pilih kelas tujuan terlebih dahulu'
                : !kandidatPraktikanDipilih
                  ? 'Semua akun praktikan sudah terdaftar di kelas ini'
                  : undefined
            }
            label="Tambah ke Kelas"
            loading={menyimpan}
            onPress={() => void aksiTambahPraktikan()}
            size="sm"
          />
        </View>
      </PopupTengahAslab>

      <PopupTengahAslab
        judul="Bulk Insert Praktikan (CSV)"
        onClose={() => setModalBulkPraktikan(false)}
        ukuran="lg"
        visible={modalBulkPraktikan}
      >
        <PanelBulkCsv
          dalamModal
          jenis="praktikan"
          kelasList={kelasUntukCsv}
          matkulList={matkulUntukCsv}
          onSelesaiSimpan={(pesan) => {
            setUmpanBalik({ jenis: 'sukses', pesan });
            setModalBulkPraktikan(false);
          }}
          onSimpanPraktikan={onSimpanBulkPraktikan}
          ruangLabList={labUntukCsv}
        />
      </PopupTengahAslab>

      <PopupTengahAslab
        judul="Tugaskan Asprak ke Kelas"
        nonaktifkanTutup={menyimpan}
        onClose={() => {
          setModalSingleAsprak(false);
          setGalatSingleAsprak(null);
        }}
        visible={modalSingleAsprak}
      >
        {galatSingleAsprak ? (
          <Banner
            jenis="gagal"
            onTutup={() => setGalatSingleAsprak(null)}
            pesan={galatSingleAsprak}
          />
        ) : null}

        {kelasAktif ? (
          <View className="flex-row items-center justify-between gap-two">
            <Text className="text-caption font-medium text-textSecondary">
              Kuota Asprak Kelas Aktif
            </Text>
            <StatusBadge
              label={`${asprakAktifDiKelas.length}/${MAKS_ASPRAK_PER_KELAS} Aktif`}
              tone={
                asprakAktifDiKelas.length >= MAKS_ASPRAK_PER_KELAS
                  ? 'success'
                  : 'warning'
              }
            />
          </View>
        ) : null}

        <View className="gap-one">
          <Text className="text-caption font-medium text-textSecondary">
            Pilih Kelas
          </Text>
          <PilihDropdownCari
            dalamModal
            label="Pilih Kelas"
            nilai={kelasAktif?.id ?? ''}
            onPilih={onPilihKelas}
            opsi={opsiKelasDenganKuota}
            placeholder="Pilih kelas tujuan"
            placeholderCari="Cari nama kelas atau lab..."
          />
        </View>

        <View className="gap-one">
          <Text className="text-caption font-medium text-textSecondary">
            Pilih Asprak
          </Text>
          <PilihDropdownCari
            dalamModal
            label="Pilih Asprak"
            nilai={kandidatDipilih?.uid ?? ''}
            onPilih={setAsprakUidDipilih}
            opsi={kandidatAsprakTersedia.map((item) => ({
              nilai: item.uid,
              label: item.nama,
              sublabel: item.nomorInduk,
            }))}
            pesanKosong="Semua akun Asprak sudah bertugas di kelas ini atau tidak ada yang cocok."
            placeholder="Pilih Asprak"
            placeholderCari="Cari nama atau nomor induk Asprak..."
          />
        </View>

        <View className="flex-row gap-two pt-one">
          <AppButton
            accessibilityLabel="Batal tugaskan Asprak"
            className="flex-1"
            disabled={menyimpan}
            label="Batal"
            onPress={() => {
              setModalSingleAsprak(false);
              setGalatSingleAsprak(null);
            }}
            size="sm"
            variant="secondary"
          />
          <AppButton
            accessibilityLabel="Tugaskan Asprak ke kelas"
            className="flex-1"
            disabled={
              !kelasAktif ||
              !kandidatDipilih ||
              asprakAktifDiKelas.length >= MAKS_ASPRAK_PER_KELAS ||
              menyimpan
            }
            disabledReason={
              !kelasAktif
                ? 'Pilih kelas tujuan terlebih dahulu'
                : asprakAktifDiKelas.length >= MAKS_ASPRAK_PER_KELAS
                  ? `Maksimal ${MAKS_ASPRAK_PER_KELAS} Asprak aktif per kelas`
                  : !kandidatDipilih
                    ? 'Semua akun Asprak sudah bertugas di kelas ini'
                    : undefined
            }
            label="Tugaskan Asprak"
            loading={menyimpan}
            onPress={() => void aksiTugaskanAsprak()}
            size="sm"
          />
        </View>
      </PopupTengahAslab>

      <PopupTengahAslab
        judul="Bulk Insert Asprak (CSV)"
        onClose={() => setModalBulkAsprak(false)}
        ukuran="lg"
        visible={modalBulkAsprak}
      >
        <PanelBulkCsv
          dalamModal
          jenis="asprak"
          kelasList={kelasUntukCsv}
          matkulList={matkulUntukCsv}
          onSelesaiSimpan={(pesan) => {
            setUmpanBalik({ jenis: 'sukses', pesan });
            setModalBulkAsprak(false);
          }}
          onSimpanAsprak={onSimpanBulkAsprak}
          ruangLabList={labUntukCsv}
        />
      </PopupTengahAslab>
    </KerangkaTabAslab>
  );
}
