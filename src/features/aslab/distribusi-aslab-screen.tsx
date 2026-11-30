import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  BottomSheet,
  Card,
  EmptyState,
  FilterSelect,
  SearchBar,
  StatusBadge,
  TextField,
} from '@/components/ui';
import {
  MAKS_ASPRAK_PER_KELAS,
  type AnggotaKelas,
} from '@/lib/laboratorium';

import { useAslabPreview } from './aslab-preview-store';
import { KerangkaTabAslab } from './kerangka-tab-aslab';
import { PanelBulkCsv } from './panel-bulk-csv';

type SubTabDistribusi = 'praktikan' | 'asprak' | 'pindah';
type ModeInputAnggota = 'kelola' | 'bulk';
type JenisPindah = 'praktikan' | 'asprak';

export function DistribusiAslabScreen() {
  const {
    matkulList,
    ruangLabList,
    kelasList,
    asprakMaster,
    tambahPraktikanTunggal,
    hapusPraktikan,
    simpanBulkPraktikan,
    tugaskanAsprak,
    cabutAsprak,
    simpanBulkAsprak,
    pindahkanPraktikan,
    pindahkanAsprak,
  } = useAslabPreview();

  const [subTab, setSubTab] = useState<SubTabDistribusi>('praktikan');
  const [modePraktikan, setModePraktikan] = useState<ModeInputAnggota>('kelola');
  const [modeAsprak, setModeAsprak] = useState<ModeInputAnggota>('kelola');

  const [kelasIdAktif, setKelasIdAktif] = useState(kelasList[0]?.id ?? '');
  const [cariPeserta, setCariPeserta] = useState('');
  const [nimBaru, setNimBaru] = useState('');
  const [namaBaru, setNamaBaru] = useState('');

  const [asprakIdDipilih, setAsprakIdDipilih] = useState(
    asprakMaster[3]?.nomorInduk ?? '',
  );

  const [jenisPindah, setJenisPindah] = useState<JenisPindah>('praktikan');
  const [dariKelasId, setDariKelasId] = useState(kelasList[0]?.id ?? '');
  const [keKelasId, setKeKelasId] = useState(kelasList[1]?.id ?? '');
  const [anggotaPindahUid, setAnggotaPindahUid] = useState('');
  const [konfirmasiPindah, setKonfirmasiPindah] = useState(false);

  const [anggotaDihapus, setAnggotaDihapus] = useState<{
    jenis: 'praktikan' | 'asprak';
    kelasId: string;
    anggota: AnggotaKelas;
  } | null>(null);

  const [umpanBalik, setUmpanBalik] = useState<{
    jenis: 'sukses' | 'gagal';
    pesan: string;
  } | null>(null);

  const kelasAktif =
    kelasList.find((k) => k.id === kelasIdAktif) ?? kelasList[0];

  const pesertaTersaring = (kelasAktif?.pesertaList ?? []).filter((p) => {
    const kueri = cariPeserta.trim().toLowerCase();
    if (!kueri) return true;
    return (
      p.nama.toLowerCase().includes(kueri) ||
      p.nomorInduk.toLowerCase().includes(kueri)
    );
  });

  const kelasAsal = kelasList.find((k) => k.id === dariKelasId) ?? kelasList[0];
  const opsiKelasTujuan = kelasList.filter(
    (k) =>
      k.id !== kelasAsal?.id && k.mataKuliahId === kelasAsal?.mataKuliahId,
  );
  const kelasTujuan =
    opsiKelasTujuan.find((k) => k.id === keKelasId) ?? opsiKelasTujuan[0];

  const daftarKandidatPindah =
    jenisPindah === 'praktikan'
      ? (kelasAsal?.pesertaList ?? [])
      : (kelasAsal?.asprakList ?? []);

  const anggotaTerpilihPindah =
    daftarKandidatPindah.find((a) => a.uid === anggotaPindahUid) ??
    daftarKandidatPindah[0];

  function aksiTambahPraktikan() {
    if (!kelasAktif) return;
    const hasil = tambahPraktikanTunggal({
      kelasId: kelasAktif.id,
      nim: nimBaru,
      nama: namaBaru,
    });
    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });
    if (hasil.ok) {
      setNimBaru('');
      setNamaBaru('');
    }
  }

  function aksiTugaskanAsprak() {
    if (!kelasAktif) return;
    const kandidat = asprakMaster.find(
      (a) => a.nomorInduk === asprakIdDipilih,
    );
    const hasil = tugaskanAsprak({
      kelasId: kelasAktif.id,
      nomorInduk: asprakIdDipilih,
      nama: kandidat?.nama ?? '',
    });
    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });
  }

  function aksiKonfirmasiHapus() {
    if (!anggotaDihapus) return;
    const hasil =
      anggotaDihapus.jenis === 'praktikan'
        ? hapusPraktikan(anggotaDihapus.kelasId, anggotaDihapus.anggota.uid)
        : cabutAsprak(anggotaDihapus.kelasId, anggotaDihapus.anggota.uid);

    setAnggotaDihapus(null);
    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });
  }

  function aksiPindahkan() {
    if (!kelasAsal || !kelasTujuan || !anggotaTerpilihPindah) {
      setKonfirmasiPindah(false);
      return;
    }

    const hasil =
      jenisPindah === 'praktikan'
        ? pindahkanPraktikan({
            dariKelasId: kelasAsal.id,
            keKelasId: kelasTujuan.id,
            praktikanUid: anggotaTerpilihPindah.uid,
          })
        : pindahkanAsprak({
            dariKelasId: kelasAsal.id,
            keKelasId: kelasTujuan.id,
            asprakUid: anggotaTerpilihPindah.uid,
          });

    setKonfirmasiPindah(false);
    setAnggotaPindahUid('');
    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });
  }

  return (
    <KerangkaTabAslab
      judul="Distribusi Anggota"
      subjudul="Mode Preview · Kelola peserta, penugasan 2 Asprak, & pindah kelas"
    >
      <View className="gap-three">
        <View className="flex-row gap-one rounded-lg bg-surfaceMuted p-one">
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
                accessibilityRole="button"
                onPress={() => setSubTab(item.id)}
                className={`min-h-touch flex-1 items-center justify-center rounded-md px-two ${
                  aktif ? 'bg-primary' : ''
                }`}
              >
                <Text
                  className={`text-small font-semibold ${
                    aktif ? 'text-primaryText' : 'text-text'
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
                accessibilityLabel="Kelola praktikan per kelas"
                className="flex-1"
                label="Kelola & Single"
                onPress={() => setModePraktikan('kelola')}
                size="sm"
                variant={modePraktikan === 'kelola' ? 'primary' : 'secondary'}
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

            {modePraktikan === 'bulk' ? (
              <PanelBulkCsv
                jenis="praktikan"
                kelasList={kelasList}
                matkulList={matkulList}
                onSelesaiSimpan={(pesan) => {
                  setUmpanBalik({ jenis: 'sukses', pesan });
                  setModePraktikan('kelola');
                }}
                onSimpanPraktikan={simpanBulkPraktikan}
                ruangLabList={ruangLabList}
              />
            ) : (
              <View className="gap-three">
                <Card tone="muted" className="gap-three">
                  <Text className="text-subtitle font-semibold text-text">
                    Tambah Praktikan ke Kelas
                  </Text>

                  <FilterSelect
                    label="Pilih Kelas"
                    nilai={kelasAktif?.id ?? ''}
                    onPilih={setKelasIdAktif}
                    opsi={kelasList.map((k) => ({
                      nilai: k.id,
                      label: k.nama,
                    }))}
                    tampilkanNilai
                  />

                  <TextField
                    helper="Tepat 14 digit angka"
                    inputMode="numeric"
                    label="NIM Praktikan"
                    maxLength={14}
                    onChangeText={setNimBaru}
                    placeholder="24060123140099"
                    showCounter
                    value={nimBaru}
                  />

                  <TextField
                    label="Nama Praktikan (opsional untuk preview)"
                    onChangeText={setNamaBaru}
                    placeholder="Nama lengkap praktikan"
                    value={namaBaru}
                  />

                  <AppButton
                    accessibilityLabel="Tambahkan praktikan ke kelas"
                    disabled={!nimBaru.trim()}
                    disabledReason="Masukkan NIM 14 digit terlebih dahulu"
                    fullWidth
                    label="Tambah ke Kelas"
                    onPress={aksiTambahPraktikan}
                  />
                </Card>

                <SearchBar
                  accessibilityLabel="Cari praktikan berdasarkan nama atau NIM"
                  nilai={cariPeserta}
                  onUbah={setCariPeserta}
                  placeholder="Cari nama atau NIM peserta..."
                />

                {pesertaTersaring.length === 0 ? (
                  <Card tone="muted">
                    <EmptyState
                      deskripsi="Tambahkan praktikan secara tunggal atau impor CSV untuk mengisi kelas ini."
                      judul="Belum ada praktikan di kelas ini"
                    />
                  </Card>
                ) : (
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
                            onPress={() =>
                              kelasAktif &&
                              setAnggotaDihapus({
                                jenis: 'praktikan',
                                kelasId: kelasAktif.id,
                                anggota: peserta,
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
                )}
              </View>
            )}
          </View>
        ) : null}

        {subTab === 'asprak' ? (
          <View className="gap-three">
            <View className="flex-row gap-two">
              <AppButton
                accessibilityLabel="Kelola penugasan Asprak per kelas"
                className="flex-1"
                label="Kelola & Single"
                onPress={() => setModeAsprak('kelola')}
                size="sm"
                variant={modeAsprak === 'kelola' ? 'primary' : 'secondary'}
              />
              <AppButton
                accessibilityLabel="Impor massal penugasan Asprak lewat CSV"
                className="flex-1"
                label="Bulk CSV"
                onPress={() => setModeAsprak('bulk')}
                size="sm"
                variant={modeAsprak === 'bulk' ? 'primary' : 'secondary'}
              />
            </View>

            {modeAsprak === 'bulk' ? (
              <PanelBulkCsv
                jenis="asprak"
                kelasList={kelasList}
                matkulList={matkulList}
                onSelesaiSimpan={(pesan) => {
                  setUmpanBalik({ jenis: 'sukses', pesan });
                  setModeAsprak('kelola');
                }}
                onSimpanAsprak={simpanBulkAsprak}
                ruangLabList={ruangLabList}
              />
            ) : (
              <View className="gap-three">
                <Card tone="muted" className="gap-three">
                  <View className="flex-row items-center justify-between gap-two">
                    <Text className="flex-1 text-subtitle font-semibold text-text">
                      Penugasan Asprak
                    </Text>
                    {kelasAktif ? (
                      <StatusBadge
                        label={`${kelasAktif.asprakList.length}/${MAKS_ASPRAK_PER_KELAS} Aktif`}
                        tone={
                          kelasAktif.asprakList.length === MAKS_ASPRAK_PER_KELAS
                            ? 'success'
                            : 'warning'
                        }
                      />
                    ) : null}
                  </View>

                  <FilterSelect
                    label="Pilih Kelas"
                    nilai={kelasAktif?.id ?? ''}
                    onPilih={setKelasIdAktif}
                    opsi={kelasList.map((k) => ({
                      nilai: k.id,
                      label: k.nama,
                    }))}
                    tampilkanNilai
                  />

                  <View className="gap-two">
                    {(kelasAktif?.asprakList ?? []).length === 0 ? (
                      <Text className="text-small text-textSecondary">
                        Belum ada Asprak ditugaskan di kelas ini.
                      </Text>
                    ) : (
                      kelasAktif?.asprakList.map((asprak, indeks) => (
                        <View
                          key={asprak.uid}
                          className="flex-row items-center justify-between rounded-md border border-border bg-backgroundElement px-twoHalf py-two"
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
                            accessibilityLabel={`Cabut penugasan ${asprak.nama}`}
                            accessibilityRole="button"
                            onPress={() =>
                              kelasAktif &&
                              setAnggotaDihapus({
                                jenis: 'asprak',
                                kelasId: kelasAktif.id,
                                anggota: asprak,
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

                  <View className="gap-one">
                    <Text className="text-caption text-textSecondary">
                      Pilih Asprak untuk Ditugaskan
                    </Text>
                    <FilterSelect
                      label="Pilih Asprak"
                      nilai={asprakIdDipilih}
                      onPilih={setAsprakIdDipilih}
                      opsi={asprakMaster.map((a) => ({
                        nilai: a.nomorInduk,
                        label: `${a.nama} (${a.nomorInduk})`,
                      }))}
                      tampilkanNilai
                    />
                  </View>

                  <AppButton
                    accessibilityLabel="Tugaskan Asprak ke kelas"
                    disabled={
                      !kelasAktif ||
                      kelasAktif.asprakList.length >= MAKS_ASPRAK_PER_KELAS
                    }
                    disabledReason={`Maksimal ${MAKS_ASPRAK_PER_KELAS} Asprak aktif per kelas`}
                    fullWidth
                    label="Tugaskan Asprak"
                    onPress={aksiTugaskanAsprak}
                  />
                </Card>
              </View>
            )}
          </View>
        ) : null}

        {subTab === 'pindah' ? (
          <Card tone="muted" className="gap-three">
            <Text className="text-subtitle font-semibold text-text">
              Pindah Lab / Kelas (Matkul Sama)
            </Text>
            <Text className="text-small text-textSecondary">
              Riwayat sesi dan presensi lama tetap dipertahankan; perpindahan berlaku untuk sesi berikutnya.
            </Text>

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

            <View className="gap-one">
              <Text className="text-caption text-textSecondary">
                Dari Kelas Asal
              </Text>
              <FilterSelect
                label="Pilih Kelas Asal"
                nilai={kelasAsal?.id ?? ''}
                onPilih={(id) => {
                  setDariKelasId(id);
                  setAnggotaPindahUid('');
                }}
                opsi={kelasList.map((k) => ({
                  nilai: k.id,
                  label: k.nama,
                }))}
                tampilkanNilai
              />
            </View>

            <View className="gap-one">
              <Text className="text-caption text-textSecondary">
                Pilih {jenisPindah === 'praktikan' ? 'Praktikan' : 'Asprak'}
              </Text>
              {daftarKandidatPindah.length === 0 ? (
                <Text className="text-small text-textSecondary">
                  Tidak ada anggota di kelas asal.
                </Text>
              ) : (
                <FilterSelect
                  label="Pilih Anggota"
                  nilai={anggotaTerpilihPindah?.uid ?? ''}
                  onPilih={setAnggotaPindahUid}
                  opsi={daftarKandidatPindah.map((a) => ({
                    nilai: a.uid,
                    label: `${a.nama} (${a.nomorInduk})`,
                  }))}
                  tampilkanNilai
                />
              )}
            </View>

            <View className="gap-one">
              <Text className="text-caption text-textSecondary">
                Ke Kelas Tujuan (Mata Kuliah Sama)
              </Text>
              {opsiKelasTujuan.length === 0 ? (
                <Text className="text-small text-textSecondary">
                  Buat minimal satu kelas lain pada mata kuliah yang sama di tab Lab.
                </Text>
              ) : (
                <FilterSelect
                  label="Pilih Kelas Tujuan"
                  nilai={kelasTujuan?.id ?? ''}
                  onPilih={setKeKelasId}
                  opsi={opsiKelasTujuan.map((k) => ({
                    nilai: k.id,
                    label: k.nama,
                  }))}
                  tampilkanNilai
                />
              )}
            </View>

            <AppButton
              accessibilityLabel="Pindahkan anggota ke kelas tujuan"
              disabled={!anggotaTerpilihPindah || !kelasTujuan}
              disabledReason="Pilih anggota dan kelas tujuan pada mata kuliah yang sama"
              fullWidth
              label="Pindahkan Anggota"
              onPress={() => setKonfirmasiPindah(true)}
            />
          </Card>
        ) : null}
      </View>

      <BottomSheet
        bahaya
        deskripsi={
          anggotaDihapus
            ? `Apakah kamu yakin ingin menghapus ${anggotaDihapus.anggota.nama} dari kelas ini?`
            : ''
        }
        judul={
          anggotaDihapus?.jenis === 'asprak'
            ? 'Cabut Penugasan Asprak?'
            : 'Hapus Praktikan?'
        }
        labelKonfirmasi="Ya, Lanjutkan"
        onClose={() => setAnggotaDihapus(null)}
        onKonfirmasi={aksiKonfirmasiHapus}
        visible={anggotaDihapus !== null}
      />

      <BottomSheet
        deskripsi={
          anggotaTerpilihPindah && kelasAsal && kelasTujuan
            ? `Pindahkan ${anggotaTerpilihPindah.nama} dari ${kelasAsal.nama} ke ${kelasTujuan.nama}? Riwayat sesi lama tetap tersimpan.`
            : ''
        }
        judul="Konfirmasi Perpindahan"
        labelKonfirmasi="Ya, Pindahkan"
        onClose={() => setKonfirmasiPindah(false)}
        onKonfirmasi={aksiPindahkan}
        visible={konfirmasiPindah}
      />
    </KerangkaTabAslab>
  );
}
