import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  Card,
  EmptyState,
  FilterSelect,
  SearchBar,
  Skeleton,
  StatusBadge,
  TextField,
} from '@/components/ui';
import { gayaBayangan } from '@/components/ui/shadow-style';
import { useTheme } from '@/hooks/use-theme';
import {
  type HasilAksi,
  type KelasAslab,
  type MataKuliahInfo,
} from '@/lib/kelas';
import { type Laboratorium } from '@/lib/laboratorium';
import {
  buatNamaKelasMatkul,
  ekstrakKodeKelas,
  type BarisReviewBulk,
  type PayloadBulkKelas,
} from '@/lib/validasi';

import { KerangkaTabAslab } from './kerangka-tab-aslab';
import { PanelBulkCsv } from './panel-bulk-csv';
import { PilihLabDropdown } from './pilih-lab-dropdown';
import { PopupTengahAslab } from './popup-tengah-aslab';

type ModeHalamanLab = 'kelas' | 'ruang';
type FilterStatusLab = 'semua' | 'aktif' | 'nonaktif';

const OPSI_STATUS_LAB: { nilai: FilterStatusLab; label: string }[] = [
  { nilai: 'semua', label: 'Semua status' },
  { nilai: 'aktif', label: 'Aktif' },
  { nilai: 'nonaktif', label: 'Nonaktif' },
];

type LabAslabScreenProps = {
  daftarLab: Laboratorium[];
  status: 'memuat' | 'siap' | 'gagal';
  pesanGalat?: string;
  onCobaLagi: () => void;
  onTambahLab: () => void;
  onBukaDetail: (labId: string) => void;
  daftarKelas: KelasAslab[];
  mataKuliah: MataKuliahInfo | null;
  statusKelas: 'memuat' | 'siap' | 'gagal';
  pesanGalatKelas?: string;
  onCobaLagiKelas: () => void;
  onTambahKelasTunggal: (input: {
    namaKelas: string;
    labId: string;
    labNama: string;
  }) => Promise<HasilAksi>;
  onEditKelas: (input: {
    kelasId: string;
    namaKelas: string;
    labId: string;
    labNama: string;
  }) => Promise<HasilAksi>;
  onHapusKelas: (kelasId: string) => Promise<HasilAksi>;
  onSimpanBulkKelas: (
    baris: BarisReviewBulk<PayloadBulkKelas>[],
  ) => Promise<HasilAksi>;
  onKelolaSesi: (kelasId: string) => void;
};

export function LabAslabScreen({
  daftarLab,
  status,
  pesanGalat,
  onCobaLagi,
  onTambahLab,
  onBukaDetail,
  daftarKelas,
  mataKuliah,
  statusKelas,
  pesanGalatKelas,
  onCobaLagiKelas,
  onTambahKelasTunggal,
  onEditKelas,
  onHapusKelas,
  onSimpanBulkKelas,
  onKelolaSesi,
}: LabAslabScreenProps) {
  const tema = useTheme();
  const [tabAktif, setTabAktif] = useState<ModeHalamanLab>('kelas');
  const [modalSingleTerbuka, setModalSingleTerbuka] = useState(false);
  const [modalBulkTerbuka, setModalBulkTerbuka] = useState(false);
  const [galatSingle, setGalatSingle] = useState<string | null>(null);

  const [kataKunci, setKataKunci] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatusLab>('semua');
  const [cariKelas, setCariKelas] = useState('');

  const [namaKelas, setNamaKelas] = useState('');
  const [labIdPilihan, setLabIdPilihan] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);

  const [kelasDiedit, setKelasDiedit] = useState<KelasAslab | null>(null);
  const [kelasDihapus, setKelasDihapus] = useState<KelasAslab | null>(null);
  const [editNamaKelas, setEditNamaKelas] = useState('');
  const [editLabId, setEditLabId] = useState('');

  const [umpanBalik, setUmpanBalik] = useState<{
    jenis: 'sukses' | 'gagal';
    pesan: string;
  } | null>(null);

  const labIdEfektif = labIdPilihan || daftarLab[0]?.id || '';
  const pratinjauNama = buatNamaKelasMatkul(mataKuliah?.nama ?? '', namaKelas);

  const kelasTerfilter = useMemo(() => {
    const cari = cariKelas.trim().toLowerCase();
    if (!cari) return daftarKelas;

    return daftarKelas.filter(
      (item) =>
        item.nama.toLowerCase().includes(cari) ||
        item.lab.toLowerCase().includes(cari),
    );
  }, [cariKelas, daftarKelas]);

  const terfilter = useMemo(() => {
    const cari = kataKunci.trim().toLowerCase();

    return daftarLab.filter((item) => {
      if (filterStatus === 'aktif' && !item.isActive) return false;
      if (filterStatus === 'nonaktif' && item.isActive) return false;

      if (!cari) return true;

      return (
        item.name.toLowerCase().includes(cari) ||
        item.code.toLowerCase().includes(cari) ||
        item.building.toLowerCase().includes(cari)
      );
    });
  }, [daftarLab, filterStatus, kataKunci]);

  async function simpanSingleKelas() {
    if (menyimpan) return;
    const labDipilih = daftarLab.find((item) => item.id === labIdEfektif);

    setGalatSingle(null);
    setMenyimpan(true);
    const hasil = await onTambahKelasTunggal({
      namaKelas,
      labId: labDipilih?.id ?? '',
      labNama: labDipilih?.name ?? '',
    });
    setMenyimpan(false);

    if (hasil.ok) {
      setUmpanBalik({
        jenis: 'sukses',
        pesan: hasil.pesan,
      });
      setNamaKelas('');
      setGalatSingle(null);
      setModalSingleTerbuka(false);
      return;
    }

    setGalatSingle(hasil.pesan);
  }

  function bukaEditKelas(kelas: KelasAslab) {
    setKelasDiedit(kelas);
    setEditNamaKelas(ekstrakKodeKelas(kelas.nama, mataKuliah?.nama ?? ''));
    setEditLabId(kelas.labId || daftarLab[0]?.id || '');
  }

  async function simpanEditKelas() {
    if (!kelasDiedit || menyimpan) return;
    const labDipilih = daftarLab.find((item) => item.id === editLabId);

    setMenyimpan(true);
    const hasil = await onEditKelas({
      kelasId: kelasDiedit.id,
      namaKelas: editNamaKelas,
      labId: labDipilih?.id ?? '',
      labNama: labDipilih?.name ?? '',
    });
    setMenyimpan(false);

    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });

    if (hasil.ok) {
      setKelasDiedit(null);
    }
  }

  async function konfirmasiHapusKelas() {
    if (!kelasDihapus || menyimpan) return;

    setMenyimpan(true);
    const hasil = await onHapusKelas(kelasDihapus.id);
    setMenyimpan(false);

    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });
    setKelasDihapus(null);
  }

  return (
    <KerangkaTabAslab judul="Laboratorium & Kelas">
      <View className="gap-three">
        <View className="flex-row gap-two rounded-lg border border-border bg-surfaceMuted p-one">
          {(
            [
              { id: 'kelas', label: 'Lab per Matkul' },
              { id: 'ruang', label: 'Ruang Fisik' },
            ] as const
          ).map((tab) => {
            const aktif = tabAktif === tab.id;
            return (
              <Pressable
                key={tab.id}
                accessibilityLabel={tab.label}
                accessibilityRole="tab"
                accessibilityState={{ selected: aktif }}
                onPress={() => setTabAktif(tab.id)}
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
                  {tab.label}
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

        {tabAktif === 'kelas' ? (
          <View className="gap-three">
            <View className="flex-row gap-two">
              <AppButton
                accessibilityLabel="Tambah satu kelas praktikum"
                className="flex-1"
                label="Single Insert"
                onPress={() => {
                  setGalatSingle(null);
                  setModalSingleTerbuka(true);
                }}
                size="sm"
                variant="primary"
              />
              <AppButton
                accessibilityLabel="Tambah banyak kelas lewat CSV"
                className="flex-1"
                label="Bulk Insert"
                onPress={() => setModalBulkTerbuka(true)}
                size="sm"
                variant="secondary"
              />
            </View>

            <View className="gap-twoHalf">
              <SearchBar
                accessibilityLabel="Cari kelas praktikum"
                nilai={cariKelas}
                onUbah={setCariKelas}
                placeholder="Cari nama kelas atau ruang lab"
              />

              {statusKelas === 'memuat' ? (
                <View className="gap-twoHalf">
                  <Card>
                    <Skeleton
                      accessibilityLabel="Memuat daftar kelas"
                      baris={3}
                    />
                  </Card>
                  <Card>
                    <Skeleton baris={3} />
                  </Card>
                </View>
              ) : statusKelas === 'gagal' ? (
                <Card tone="muted">
                  <EmptyState
                    aksi={{ label: 'Coba lagi', onPress: onCobaLagiKelas }}
                    deskripsi={
                      pesanGalatKelas ??
                      'Gagal mengambil daftar kelas dari Firestore.'
                    }
                    judul="Gagal memuat kelas"
                    tone="gagal"
                  />
                </Card>
              ) : daftarKelas.length === 0 ? (
                <Card tone="muted">
                  <EmptyState
                    aksi={{
                      label: 'Single Insert',
                      onPress: () => {
                        setGalatSingle(null);
                        setModalSingleTerbuka(true);
                      },
                    }}
                    deskripsi="Belum ada kelas praktikum untuk mata kuliah ini. Gunakan Single Insert atau Bulk Insert."
                    judul="Belum ada kelas"
                    ikon={
                      <SymbolView
                        name={{
                          ios: 'books.vertical',
                          android: 'menu_book',
                          web: 'menu_book',
                        }}
                        size={32}
                        tintColor={tema.primary}
                      />
                    }
                  />
                </Card>
              ) : kelasTerfilter.length === 0 ? (
                <Card tone="muted">
                  <EmptyState
                    aksi={{
                      label: 'Reset',
                      onPress: () => setCariKelas(''),
                    }}
                    deskripsi="Ubah kata kunci pencarian kelas."
                    judul="Kelas tidak ditemukan"
                  />
                </Card>
              ) : (
                <View className="gap-twoHalf">
                  {kelasTerfilter.map((kelas) => (
                    <Card key={kelas.id} tone="default" className="gap-twoHalf">
                      <View className="flex-row items-start justify-between gap-two">
                        <View className="flex-1">
                          <Text className="text-subtitle font-semibold text-text">
                            {kelas.nama}
                          </Text>
                          <Text className="mt-one text-small text-textSecondary">
                            Lab: {kelas.lab}
                          </Text>
                        </View>

                        <StatusBadge
                          label={`${kelas.pesertaIds.length} peserta`}
                          tone="neutral"
                        />
                      </View>

                      <View className="flex-row gap-two pt-one">
                        <AppButton
                          accessibilityLabel={`Kelola sesi ${kelas.nama}`}
                          className="flex-1"
                          label="Kelola Sesi"
                          onPress={() => onKelolaSesi(kelas.id)}
                          size="sm"
                          variant="secondary"
                        />
                      </View>

                      <View className="flex-row items-center justify-between border-t border-border pt-one">
                        <Pressable
                          accessibilityLabel={`Edit kelas ${kelas.nama}`}
                          accessibilityRole="button"
                          onPress={() => bukaEditKelas(kelas)}
                          className="min-h-touch justify-center pr-three active:opacity-60"
                        >
                          <Text className="text-small font-medium text-primary">
                            Edit Kelas
                          </Text>
                        </Pressable>

                        <Pressable
                          accessibilityLabel={`Hapus kelas ${kelas.nama}`}
                          accessibilityRole="button"
                          onPress={() => setKelasDihapus(kelas)}
                          className="min-h-touch justify-center pl-three active:opacity-60"
                        >
                          <Text className="text-small font-semibold text-danger">
                            Hapus Kelas
                          </Text>
                        </Pressable>
                      </View>
                    </Card>
                  ))}
                </View>
              )}
            </View>
          </View>
        ) : (
          <>
            <AppButton
              fullWidth
              label="Tambah Laboratorium"
              onPress={onTambahLab}
            />

            <View className="gap-two">
              <SearchBar
                nilai={kataKunci}
                onUbah={setKataKunci}
                placeholder="Cari nama, kode, atau gedung"
                accessibilityLabel="Cari laboratorium"
              />

              <View className="flex-row items-center justify-between gap-two">
                <FilterSelect
                  label="Status"
                  nilai={filterStatus}
                  opsi={OPSI_STATUS_LAB}
                  tampilkanNilai
                  onPilih={(nilai) => setFilterStatus(nilai as FilterStatusLab)}
                />

                {status === 'siap' ? (
                  <Text className="text-caption text-textSecondary">
                    {terfilter.length} dari {daftarLab.length} lab
                  </Text>
                ) : null}
              </View>
            </View>

            {status === 'memuat' ? (
              <View className="gap-twoHalf">
                <Card>
                  <Skeleton
                    baris={3}
                    accessibilityLabel="Memuat daftar laboratorium"
                  />
                </Card>
                <Card>
                  <Skeleton baris={3} />
                </Card>
              </View>
            ) : status === 'gagal' ? (
              <Card tone="muted">
                <EmptyState
                  tone="gagal"
                  judul="Gagal memuat laboratorium"
                  deskripsi={pesanGalat ?? 'Gagal mengambil data dari Firestore.'}
                  aksi={{ label: 'Coba lagi', onPress: onCobaLagi }}
                />
              </Card>
            ) : daftarLab.length === 0 ? (
              <Card tone="muted">
                <EmptyState
                  judul="Belum ada laboratorium"
                  deskripsi="Tambahkan laboratorium untuk mengatur lokasi dan presensi."
                  ikon={
                    <SymbolView
                      name={{
                        ios: 'building.2',
                        android: 'science',
                        web: 'science',
                      }}
                      size={32}
                      tintColor={tema.primary}
                    />
                  }
                />
              </Card>
            ) : terfilter.length === 0 ? (
              <Card tone="muted">
                <EmptyState
                  judul="Tidak ditemukan"
                  deskripsi="Ubah kata kunci atau filter status."
                  aksi={{
                    label: 'Reset',
                    onPress: () => {
                      setKataKunci('');
                      setFilterStatus('semua');
                    },
                  }}
                />
              </Card>
            ) : (
              <View className="gap-twoHalf">
                {terfilter.map((lab) => (
                  <Pressable
                    key={lab.id}
                    accessibilityLabel={`Buka detail ${lab.name}`}
                    accessibilityRole="button"
                    onPress={() => onBukaDetail(lab.id)}
                    className="active:opacity-80"
                  >
                    <Card className="gap-two">
                      <View className="flex-row items-center justify-between gap-two">
                        <Text
                          className="flex-1 text-subtitle font-semibold text-text"
                          numberOfLines={1}
                        >
                          {lab.name}
                        </Text>

                        <StatusBadge
                          label={lab.isActive ? 'Aktif' : 'Nonaktif'}
                          tone={lab.isActive ? 'success' : 'neutral'}
                        />
                      </View>

                      <View className="flex-row items-center gap-two pt-half">
                        <SymbolView
                          name={{
                            ios: 'building.2',
                            android: 'domain',
                            web: 'domain',
                          }}
                          size={16}
                          tintColor={tema.textSecondary}
                        />
                        <Text
                          className="flex-1 text-small text-textSecondary"
                          numberOfLines={1}
                        >
                          {lab.floor !== null
                            ? `${lab.building} · Lt. ${lab.floor}`
                            : lab.building}
                        </Text>
                      </View>
                    </Card>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}
      </View>

      <Modal
        animationType="fade"
        onRequestClose={() => {
          if (!menyimpan) setKelasDiedit(null);
        }}
        statusBarTranslucent
        transparent
        visible={kelasDiedit !== null}
      >
        <View className="flex-1 items-center justify-center bg-overlay/50 px-four">
          <Pressable
            accessibilityLabel="Tutup modal edit kelas"
            accessibilityRole="button"
            className="absolute inset-0"
            onPress={() => {
              if (!menyimpan) setKelasDiedit(null);
            }}
          />

          <View
            accessibilityViewIsModal
            className="w-full max-w-md gap-three rounded-xl border border-border bg-backgroundElement p-four"
            style={gayaBayangan}
          >
            <Text className="text-subtitle font-semibold text-text">
              {kelasDiedit ? `Edit ${kelasDiedit.nama}` : 'Edit Kelas'}
            </Text>

            <TextField
              label="Nama Lab Kelas"
              onChangeText={setEditNamaKelas}
              placeholder="Contoh: Kelas A"
              value={editNamaKelas}
            />

            <View className="gap-one">
              <Text className="text-caption text-textSecondary">
                Lab Fisik Utama
              </Text>
              <PilihLabDropdown
                accessibilityLabel="Pilih lab fisik utama edit kelas"
                dalamModal
                daftarLab={daftarLab}
                nilai={editLabId}
                onPilih={setEditLabId}
              />
            </View>

            <View className="flex-row gap-two pt-one">
              <AppButton
                accessibilityLabel="Batal edit kelas"
                className="flex-1"
                disabled={menyimpan}
                label="Batal"
                onPress={() => setKelasDiedit(null)}
                variant="secondary"
              />
              <AppButton
                accessibilityLabel="Simpan perubahan kelas"
                className="flex-1"
                disabled={menyimpan}
                label={menyimpan ? 'Menyimpan...' : 'Simpan'}
                onPress={simpanEditKelas}
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => {
          if (!menyimpan) setKelasDihapus(null);
        }}
        statusBarTranslucent
        transparent
        visible={kelasDihapus !== null}
      >
        <View className="flex-1 items-center justify-center bg-overlay/50 px-four">
          <Pressable
            accessibilityLabel="Tutup konfirmasi hapus kelas"
            accessibilityRole="button"
            className="absolute inset-0"
            onPress={() => {
              if (!menyimpan) setKelasDihapus(null);
            }}
          />

          <View
            accessibilityViewIsModal
            className="w-full max-w-md gap-three rounded-xl border border-border bg-backgroundElement p-four"
            style={gayaBayangan}
          >
            <Text className="text-subtitle font-semibold text-text">
              Hapus Kelas?
            </Text>
            <Text className="text-small text-textSecondary">
              {kelasDihapus
                ? `Kelas "${kelasDihapus.nama}" akan dihapus permanen. Kelas hanya bisa dihapus jika belum memiliki sesi.`
                : ''}
            </Text>

            <View className="flex-row gap-two pt-one">
              <AppButton
                accessibilityLabel="Batal hapus kelas"
                className="flex-1"
                disabled={menyimpan}
                label="Batal"
                onPress={() => setKelasDihapus(null)}
                variant="secondary"
              />
              <AppButton
                accessibilityLabel="Konfirmasi hapus kelas"
                className={`flex-1 rounded-pill border ${
                  menyimpan ? 'border-danger/40' : 'border-danger'
                }`}
                disabled={menyimpan}
                label={menyimpan ? 'Menghapus...' : 'Hapus'}
                onPress={konfirmasiHapusKelas}
                variant="danger"
              />
            </View>
          </View>
        </View>
      </Modal>

      <PopupTengahAslab
        judul="Tambah Kelas Praktikum"
        nonaktifkanTutup={menyimpan}
        onClose={() => {
          setModalSingleTerbuka(false);
          setGalatSingle(null);
        }}
        visible={modalSingleTerbuka}
      >
        {galatSingle ? (
          <Banner
            jenis="gagal"
            onTutup={() => setGalatSingle(null)}
            pesan={galatSingle}
          />
        ) : null}

        <View className="gap-one">
          <Text className="text-caption text-textSecondary">
            Mata Kuliah Tanggung Jawab
          </Text>
          <View className="min-h-touch justify-center rounded-md border border-border bg-surfaceMuted px-three py-two">
            <Text className="text-body font-semibold text-text">
              {mataKuliah
                ? mataKuliah.kode
                  ? `${mataKuliah.kode} · ${mataKuliah.nama}`
                  : mataKuliah.nama
                : 'Memuat mata kuliah...'}
            </Text>
          </View>
        </View>

        <TextField
          helper="Cukup tulis A / B / Kelas C, sistem membentuk nama gabungan otomatis"
          label="Nama Lab Kelas"
          onChangeText={setNamaKelas}
          placeholder="Contoh: A atau Kelas C"
          value={namaKelas}
        />

        {pratinjauNama ? (
          <View className="rounded-md border border-border bg-surfaceMuted p-two">
            <Text className="text-caption text-textSecondary">
              Pratinjau nama kelas:
            </Text>
            <Text className="text-small font-semibold text-text">
              {pratinjauNama}
            </Text>
          </View>
        ) : null}

        <View className="gap-one">
          <Text className="text-caption text-textSecondary">
            Lab Fisik Utama
          </Text>
          <PilihLabDropdown
            accessibilityLabel="Pilih lab fisik utama kelas baru"
            dalamModal
            daftarLab={daftarLab}
            nilai={labIdEfektif}
            onPilih={setLabIdPilihan}
          />
          {daftarLab.length === 0 ? (
            <Text className="text-caption text-danger">
              Belum ada ruang lab fisik yang terhubung dengan mata kuliah ini.
            </Text>
          ) : null}
        </View>

        <View className="flex-row gap-two pt-one">
          <AppButton
            accessibilityLabel="Batal tambah kelas"
            className="flex-1"
            disabled={menyimpan}
            label="Batal"
            onPress={() => {
              setModalSingleTerbuka(false);
              setGalatSingle(null);
            }}
            size="sm"
            variant="secondary"
          />
          <AppButton
            accessibilityLabel="Simpan kelas praktikum baru"
            className="flex-1"
            disabled={menyimpan || !mataKuliah || daftarLab.length === 0}
            label={menyimpan ? 'Menyimpan...' : 'Simpan Kelas'}
            loading={menyimpan}
            onPress={simpanSingleKelas}
            size="sm"
          />
        </View>
      </PopupTengahAslab>

      <PopupTengahAslab
        judul="Bulk Insert Kelas (CSV)"
        onClose={() => setModalBulkTerbuka(false)}
        ukuran="lg"
        visible={modalBulkTerbuka}
      >
        <PanelBulkCsv
          dalamModal
          jenis="kelas"
          kelasList={daftarKelas}
          matkulList={mataKuliah ? [mataKuliah] : []}
          onSelesaiSimpan={(pesan) => {
            setUmpanBalik({ jenis: 'sukses', pesan });
            setModalBulkTerbuka(false);
          }}
          onSimpanKelas={onSimpanBulkKelas}
          ruangLabList={daftarLab}
        />
      </PopupTengahAslab>
    </KerangkaTabAslab>
  );
}
