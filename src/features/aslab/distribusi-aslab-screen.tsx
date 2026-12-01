import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  BottomSheet,
  Card,
  EmptyState,
  FilterSelect,
  SearchBar,
  Skeleton,
  TextField,
} from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type {
  HasilAksi,
  KelasAslab,
  MataKuliahInfo,
  ProfilAnggotaKelas,
} from '@/lib/kelas';
import type { Laboratorium } from '@/lib/laboratorium';
import {
  PANJANG_NIM,
  validasiNim,
  type BarisReviewBulk,
  type PayloadBulkPraktikan,
} from '@/lib/validasi';

import { KerangkaTabAslab } from './kerangka-tab-aslab';
import { PanelBulkCsv } from './panel-bulk-csv';

type SubTabDistribusi = 'praktikan' | 'asprak' | 'pindah';
type ModePraktikan = 'kelola' | 'single' | 'bulk';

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
}: DistribusiAslabScreenProps) {
  const tema = useTheme();

  const [subTab, setSubTab] = useState<SubTabDistribusi>('praktikan');
  const [modePraktikan, setModePraktikan] = useState<ModePraktikan>('kelola');
  const [cariPeserta, setCariPeserta] = useState('');
  const [nimBaru, setNimBaru] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesertaDihapus, setPesertaDihapus] =
    useState<ProfilAnggotaKelas | null>(null);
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
      })),
    [daftarKelas],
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

  const nimValid = validasiNim(nimBaru).ok;

  async function aksiTambahPraktikan() {
    if (!kelasAktif || !nimValid || menyimpan) return;

    setMenyimpan(true);
    const hasil = await onTambahPraktikan(kelasAktif.id, nimBaru.trim());
    setMenyimpan(false);

    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });

    if (hasil.ok) {
      setNimBaru('');
    }
  }

  async function aksiKonfirmasiHapus() {
    if (!kelasAktif || !pesertaDihapus || menyimpan) return;

    setMenyimpan(true);
    const hasil = await onHapusPraktikan(kelasAktif.id, pesertaDihapus.uid);
    setMenyimpan(false);

    setPesertaDihapus(null);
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
            <View className="flex-row gap-two">
              <AppButton
                accessibilityLabel="Kelola dan lihat daftar praktikan kelas"
                className="flex-1"
                label="Kelola"
                onPress={() => setModePraktikan('kelola')}
                size="sm"
                variant={modePraktikan === 'kelola' ? 'primary' : 'secondary'}
              />
              <AppButton
                accessibilityLabel="Tambah satu praktikan dengan NIM"
                className="flex-1"
                label="+ Single"
                onPress={() => setModePraktikan('single')}
                size="sm"
                variant={modePraktikan === 'single' ? 'primary' : 'secondary'}
              />
              <AppButton
                accessibilityLabel="Impor massal praktikan lewat CSV"
                className="flex-1"
                label="Bulk CSV"
                onPress={() => setModePraktikan('bulk')}
                size="sm"
                variant={modePraktikan === 'bulk' ? 'primary' : 'secondary'}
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
              modePraktikan === 'bulk' ? (
                <PanelBulkCsv
                  jenis="praktikan"
                  kelasList={kelasUntukCsv}
                  matkulList={matkulUntukCsv}
                  onSelesaiSimpan={(pesan) => {
                    setUmpanBalik({ jenis: 'sukses', pesan });
                    setModePraktikan('kelola');
                  }}
                  onSimpanPraktikan={onSimpanBulkPraktikan}
                  ruangLabList={labUntukCsv}
                />
              ) : modePraktikan === 'single' ? (
                <Card tone="muted" className="gap-three">
                  <Text className="text-subtitle font-semibold text-text">
                    Tambah Praktikan ke Kelas
                  </Text>

                  <FilterSelect
                    label="Pilih Kelas"
                    nilai={kelasAktif?.id ?? ''}
                    onPilih={onPilihKelas}
                    opsi={opsiKelas}
                    tampilkanNilai
                  />

                  <TextField
                    helper={`Tepat ${PANJANG_NIM} digit angka`}
                    inputMode="numeric"
                    label="NIM Praktikan"
                    maxLength={PANJANG_NIM}
                    onChangeText={setNimBaru}
                    placeholder="24060123140099"
                    showCounter
                    value={nimBaru}
                  />

                  <AppButton
                    accessibilityLabel="Tambahkan praktikan ke kelas"
                    disabled={!kelasAktif || !nimValid || menyimpan}
                    disabledReason={
                      !kelasAktif
                        ? 'Pilih kelas tujuan terlebih dahulu'
                        : !nimValid
                          ? `Masukkan NIM ${PANJANG_NIM} digit angka`
                          : undefined
                    }
                    fullWidth
                    label="Tambah ke Kelas"
                    loading={menyimpan}
                    onPress={() => void aksiTambahPraktikan()}
                  />
                </Card>
              ) : (
                <View className="gap-three">
                  <Card tone="muted" className="gap-two">
                    <FilterSelect
                      label="Pilih Kelas"
                      nilai={kelasAktif?.id ?? ''}
                      onPilih={onPilihKelas}
                      opsi={opsiKelas}
                      tampilkanNilai
                    />
                    <Text className="text-caption text-textSecondary">
                      Total peserta terdaftar: {daftarPeserta.length} praktikan
                    </Text>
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
                        deskripsi={
                          cariPeserta.trim()
                            ? 'Ubah kata kunci nama atau NIM untuk melihat peserta lainnya.'
                            : 'Gunakan mode + Single atau Bulk CSV untuk menambahkan praktikan ke kelas ini.'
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
                              onPress={() => setPesertaDihapus(peserta)}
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
              )
            ) : null}
          </View>
        ) : null}

        {subTab === 'asprak' ? (
          <Card tone="muted">
            <EmptyState
              deskripsi="Penugasan maksimal 2 Asprak aktif per kelas akan diaktifkan pada Tahap 5."
              ikon={
                <SymbolView
                  name={{
                    ios: 'person.2.badge.gearshape',
                    android: 'group',
                    web: 'group',
                  }}
                  size={32}
                  tintColor={tema.primary}
                />
              }
              judul="Penugasan Asprak"
            />
          </Card>
        ) : null}

        {subTab === 'pindah' ? (
          <Card tone="muted">
            <EmptyState
              deskripsi="Perpindahan praktikan dan Asprak antarkelas dalam satu mata kuliah akan diaktifkan pada Tahap 6."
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
              judul="Pindah Lab / Kelas"
            />
          </Card>
        ) : null}
      </View>

      <BottomSheet
        bahaya
        deskripsi={
          pesertaDihapus && kelasAktif
            ? `${pesertaDihapus.nama} (${pesertaDihapus.nomorInduk}) akan dihapus dari ${kelasAktif.nama}.`
            : undefined
        }
        judul="Hapus Praktikan dari Kelas?"
        labelBatal="Batal"
        labelKonfirmasi="Ya, Hapus"
        onClose={() => {
          if (!menyimpan) setPesertaDihapus(null);
        }}
        onKonfirmasi={() => void aksiKonfirmasiHapus()}
        visible={pesertaDihapus !== null}
      />
    </KerangkaTabAslab>
  );
}
