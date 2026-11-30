import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  BottomSheet,
  Card,
  FilterSelect,
  StatusBadge,
  TextField,
} from '@/components/ui';
import { buatNamaKelasMatkul, type KelasAslab } from '@/lib/laboratorium';
import type { User } from '@/types';

import { useAslabPreview } from './aslab-preview-store';
import { KerangkaTabAslab } from './kerangka-tab-aslab';
import { PanelBulkCsv } from './panel-bulk-csv';

type LabAslabScreenProps = {
  user: User;
};

type ModeHalamanLab = 'kelas' | 'ruang';
type ModeInputKelas = 'daftar' | 'single' | 'bulk';

export function LabAslabScreen({ user }: LabAslabScreenProps) {
  const router = useRouter();
  const {
    matkulList,
    ruangLabList,
    kelasList,
    tambahKelasTunggal,
    ubahKelas,
    simpanBulkKelas,
  } = useAslabPreview();

  const [tabAktif, setTabAktif] = useState<ModeHalamanLab>('kelas');
  const [modeInput, setModeInput] = useState<ModeInputKelas>('daftar');

  const [mataKuliahId, setMataKuliahId] = useState(matkulList[0]?.id ?? '');
  const [namaKelas, setNamaKelas] = useState('');
  const [labIdPilihan, setLabIdPilihan] = useState(ruangLabList[0]?.id ?? '');

  const [kelasDiedit, setKelasDiedit] = useState<KelasAslab | null>(null);
  const [editNamaKelas, setEditNamaKelas] = useState('');
  const [editLabId, setEditLabId] = useState('');

  const [umpanBalik, setUmpanBalik] = useState<{
    jenis: 'sukses' | 'gagal';
    pesan: string;
  } | null>(null);

  const matkulAktif = matkulList.find((m) => m.id === mataKuliahId);
  const pratinjauNama = buatNamaKelasMatkul(
    matkulAktif?.nama ?? '',
    namaKelas,
  );

  function simpanSingleKelas() {
    const hasil = tambahKelasTunggal({
      mataKuliahId,
      namaKelas,
      labId: labIdPilihan,
    });
    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });
    if (hasil.ok) {
      setNamaKelas('');
      setModeInput('daftar');
    }
  }

  function bukaEditKelas(kelas: KelasAslab) {
    setKelasDiedit(kelas);
    setEditNamaKelas(kelas.kodeKelas);
    setEditLabId(kelas.labId);
  }

  function simpanEditKelas() {
    if (!kelasDiedit) return;
    const hasil = ubahKelas(kelasDiedit.id, {
      namaKelas: editNamaKelas,
      labId: editLabId,
    });
    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });
    if (hasil.ok) {
      setKelasDiedit(null);
    }
  }

  return (
    <KerangkaTabAslab
      judul="Laboratorium & Kelas"
      subjudul={`Mode Preview · Pengelola: ${user.nama}`}
    >
      <View className="gap-three">
        <View className="flex-row gap-two rounded-lg bg-surfaceMuted p-one">
          <Pressable
            accessibilityLabel="Kelola kelas per mata kuliah"
            accessibilityRole="button"
            onPress={() => setTabAktif('kelas')}
            className={`min-h-touch flex-1 items-center justify-center rounded-md px-two ${
              tabAktif === 'kelas' ? 'bg-primary' : ''
            }`}
          >
            <Text
              className={`text-small font-semibold ${
                tabAktif === 'kelas' ? 'text-primaryText' : 'text-text'
              }`}
            >
              Lab per Matkul ({kelasList.length})
            </Text>
          </Pressable>

          <Pressable
            accessibilityLabel="Kelola konfigurasi ruang fisik laboratorium"
            accessibilityRole="button"
            onPress={() => setTabAktif('ruang')}
            className={`min-h-touch flex-1 items-center justify-center rounded-md px-two ${
              tabAktif === 'ruang' ? 'bg-primary' : ''
            }`}
          >
            <Text
              className={`text-small font-semibold ${
                tabAktif === 'ruang' ? 'text-primaryText' : 'text-text'
              }`}
            >
              Ruang Fisik ({ruangLabList.length})
            </Text>
          </Pressable>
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
                accessibilityLabel="Lihat daftar kelas"
                className="flex-1"
                label="Daftar"
                onPress={() => setModeInput('daftar')}
                size="sm"
                variant={modeInput === 'daftar' ? 'primary' : 'secondary'}
              />
              <AppButton
                accessibilityLabel="Tambah satu kelas praktikum"
                className="flex-1"
                label="+ Single"
                onPress={() => setModeInput('single')}
                size="sm"
                variant={modeInput === 'single' ? 'primary' : 'secondary'}
              />
              <AppButton
                accessibilityLabel="Tambah banyak kelas lewat CSV"
                className="flex-1"
                label="Bulk CSV"
                onPress={() => setModeInput('bulk')}
                size="sm"
                variant={modeInput === 'bulk' ? 'primary' : 'secondary'}
              />
            </View>

            {modeInput === 'single' ? (
              <Card tone="muted" className="gap-three">
                <Text className="text-subtitle font-semibold text-text">
                  Tambah Kelas Praktikum
                </Text>

                <View className="gap-one">
                  <Text className="text-caption text-textSecondary">
                    Mata Kuliah Tanggung Jawab
                  </Text>
                  <FilterSelect
                    label="Pilih Mata Kuliah"
                    nilai={mataKuliahId}
                    onPilih={setMataKuliahId}
                    opsi={matkulList.map((m) => ({
                      nilai: m.id,
                      label: `${m.kode} · ${m.nama}`,
                    }))}
                    tampilkanNilai
                  />
                </View>

                <TextField
                  helper="Cukup tulis A / B / Kelas C, sistem membentuk nama gabungan otomatis"
                  label="Nama Lab Kelas"
                  onChangeText={setNamaKelas}
                  placeholder="Contoh: A atau Kelas C"
                  value={namaKelas}
                />

                <View className="gap-one">
                  <Text className="text-caption text-textSecondary">
                    Lab Fisik Utama
                  </Text>
                  <FilterSelect
                    label="Pilih Lab Fisik"
                    nilai={labIdPilihan}
                    onPilih={setLabIdPilihan}
                    opsi={ruangLabList.map((l) => ({
                      nilai: l.id,
                      label: `${l.name} (${l.code})`,
                    }))}
                    tampilkanNilai
                  />
                </View>

                {pratinjauNama ? (
                  <View className="rounded-md bg-backgroundSelected p-two">
                    <Text className="text-caption text-textSecondary">
                      Hasil nama kelas:
                    </Text>
                    <Text className="text-body font-semibold text-primary">
                      {pratinjauNama}
                    </Text>
                  </View>
                ) : null}

                <AppButton
                  accessibilityLabel="Simpan kelas baru"
                  disabled={!namaKelas.trim()}
                  disabledReason="Isi nama lab kelas terlebih dahulu"
                  fullWidth
                  label="Simpan Kelas"
                  onPress={simpanSingleKelas}
                />
              </Card>
            ) : null}

            {modeInput === 'bulk' ? (
              <PanelBulkCsv
                jenis="kelas"
                kelasList={kelasList}
                matkulList={matkulList}
                onSelesaiSimpan={(pesan) => {
                  setUmpanBalik({ jenis: 'sukses', pesan });
                  setModeInput('daftar');
                }}
                onSimpanKelas={simpanBulkKelas}
                ruangLabList={ruangLabList}
              />
            ) : null}

            {modeInput === 'daftar' ? (
              <View className="gap-twoHalf">
                {kelasList.map((kelas) => (
                  <Card key={kelas.id} tone="muted" className="gap-two">
                    <View className="flex-row items-start justify-between gap-two">
                      <View className="flex-1">
                        <Text className="text-subtitle font-semibold text-text">
                          {kelas.nama}
                        </Text>
                        <Text className="mt-half text-small text-textSecondary">
                          Ruang utama: {kelas.labNama}
                        </Text>
                      </View>
                      <StatusBadge
                        label={`${kelas.asprakList.length}/2 Asprak`}
                        tone={
                          kelas.asprakList.length === 2 ? 'success' : 'warning'
                        }
                      />
                    </View>

                    <Text className="text-small text-textSecondary">
                      {kelas.pesertaList.length} praktikan terdaftar
                    </Text>

                    <View className="flex-row gap-two pt-one">
                      <AppButton
                        accessibilityLabel={`Edit ${kelas.nama}`}
                        className="flex-1"
                        label="Edit Kelas"
                        onPress={() => bukaEditKelas(kelas)}
                        size="sm"
                        variant="secondary"
                      />
                    </View>
                  </Card>
                ))}
              </View>
            ) : null}
          </View>
        ) : (
          <View className="gap-twoHalf">
            {ruangLabList.map((lab) => (
              <Card key={lab.id} tone="muted" className="gap-two">
                <View className="flex-row items-start justify-between gap-two">
                  <View className="flex-1">
                    <Text className="text-subtitle font-semibold text-text">
                      {lab.name}
                    </Text>
                    <Text className="text-small text-textSecondary">
                      {lab.building} · Lantai {lab.floor} · {lab.code}
                    </Text>
                  </View>
                  <StatusBadge
                    label={
                      lab.cakupanLokasi === 'dalam-radius'
                        ? `Radius ${lab.radiusMeters}m`
                        : 'Bebas Lokasi'
                    }
                    tone={
                      lab.cakupanLokasi === 'dalam-radius'
                        ? 'success'
                        : 'neutral'
                    }
                  />
                </View>

                <Text className="text-caption text-textSecondary">
                  Koordinat: {lab.latitude.toFixed(5)}, {lab.longitude.toFixed(5)}
                </Text>
                <Text className="text-caption text-textSecondary">
                  Grace period: {lab.batasKeterlambatanMenit} menit · Jam sesi:{' '}
                  {lab.jamMinimalBukaSesi} - {lab.jamMaksimalBukaSesi}
                </Text>

                <AppButton
                  accessibilityLabel={`Ubah konfigurasi ${lab.name}`}
                  label="Ubah Konfigurasi"
                  onPress={() =>
                    router.push(`/(aslab)/lab/${lab.id}` as Href)
                  }
                  size="sm"
                  variant="secondary"
                />
              </Card>
            ))}
          </View>
        )}
      </View>

      <BottomSheet
        judul={kelasDiedit ? `Edit ${kelasDiedit.nama}` : 'Edit Kelas'}
        labelKonfirmasi="Simpan"
        onClose={() => setKelasDiedit(null)}
        onKonfirmasi={simpanEditKelas}
        visible={kelasDiedit !== null}
      >
        <View className="gap-three">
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
            <FilterSelect
              label="Pilih Lab Fisik"
              nilai={editLabId}
              onPilih={setEditLabId}
              opsi={ruangLabList.map((l) => ({
                nilai: l.id,
                label: `${l.name} (${l.code})`,
              }))}
              tampilkanNilai
            />
          </View>
        </View>
      </BottomSheet>
    </KerangkaTabAslab>
  );
}
