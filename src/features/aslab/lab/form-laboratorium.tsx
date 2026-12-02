import { useState } from 'react';
import { Platform, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  BottomSheet,
  Card,
  FilterSelect,
  SectionHeader,
  TextField,
} from '@/components/ui';
import {
  FieldJamAslab,
  PemilihJamAslab,
} from '@/features/aslab/field-jam-aslab';
import {
  BATAS_KETERLAMBATAN_BAWAAN,
  CAKUPAN_LOKASI_BAWAAN,
  JAM_MAKSIMAL_BUKA_SESI_BAWAAN,
  JAM_MINIMAL_BUKA_SESI_BAWAAN,
  OPSI_CAKUPAN_LOKASI,
  RADIUS_LAB_BAWAAN,
  validasiInputLaboratorium,
  type CakupanLokasiLab,
  type HasilAksiLab,
  type InputLaboratorium,
  type Laboratorium,
} from '@/lib/laboratorium';

import {
  validasiKoordinat,
} from '@/lib/validasi';

import {
  ModalPilihLokasiLab,
  PratinjauPetaLab,
  type KoordinatPeta,
} from './pemilih-lokasi-peta';

type FormLaboratoriumProps = {
  mode: 'tambah' | 'edit';
  nilaiAwal?: Laboratorium;
  daftarLabReferensi?: Laboratorium[];
  onSimpan: (input: InputLaboratorium) => Promise<HasilAksiLab>;
  onBerhasil: (pesan: string, id?: string) => void;
  onBatal?: () => void;
};

function normalisasiDesimal(teks: string): number {
  const bersih = teks.trim().replace(',', '.');
  if (!bersih) return Number.NaN;
  return Number(bersih);
}

function normalisasiBulat(teks: string): number {
  const bersih = teks.trim();
  if (!bersih || !/^-?\d+$/.test(bersih)) return Number.NaN;
  return Number.parseInt(bersih, 10);
}

export function FormLaboratorium({
  mode,
  nilaiAwal,
  daftarLabReferensi,
  onSimpan,
  onBerhasil,
  onBatal,
}: FormLaboratoriumProps) {
  const [code, setCode] = useState(nilaiAwal?.code ?? '');
  const [name, setName] = useState(nilaiAwal?.name ?? '');
  const [building, setBuilding] = useState(nilaiAwal?.building ?? '');
  const [floor, setFloor] = useState(
    nilaiAwal?.floor !== null && nilaiAwal?.floor !== undefined
      ? String(nilaiAwal.floor)
      : '',
  );
  const [plusCode, setPlusCode] = useState(
    nilaiAwal?.plusCode && nilaiAwal.plusCode !== '-'
      ? nilaiAwal.plusCode
      : '',
  );
  const [latitude, setLatitude] = useState(
    nilaiAwal ? String(nilaiAwal.latitude) : '',
  );
  const [longitude, setLongitude] = useState(
    nilaiAwal ? String(nilaiAwal.longitude) : '',
  );
  const [radiusMeters, setRadiusMeters] = useState(
    String(nilaiAwal?.radiusMeters ?? RADIUS_LAB_BAWAAN),
  );
  const [cakupanLokasi, setCakupanLokasi] = useState<CakupanLokasiLab>(
    nilaiAwal?.cakupanLokasi === 'tanpa-batas'
      ? 'tanpa-batas'
      : CAKUPAN_LOKASI_BAWAAN,
  );
  const [batasKeterlambatan, setBatasKeterlambatan] = useState(
    String(nilaiAwal?.batasKeterlambatanMenit ?? BATAS_KETERLAMBATAN_BAWAAN),
  );
  const [jamMinimalBukaSesi, setJamMinimalBukaSesi] = useState(
    nilaiAwal?.jamMinimalBukaSesi ?? JAM_MINIMAL_BUKA_SESI_BAWAAN,
  );
  const [jamMaksimalBukaSesi, setJamMaksimalBukaSesi] = useState(
    nilaiAwal?.jamMaksimalBukaSesi ?? JAM_MAKSIMAL_BUKA_SESI_BAWAAN,
  );
  const [pickerJamAktif, setPickerJamAktif] = useState<
    'minimal' | 'maksimal' | null
  >(null);

  const [pesanGagal, setPesanGagal] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiEditTerbuka, setKonfirmasiEditTerbuka] = useState(false);
  const [modalPetaTerbuka, setModalPetaTerbuka] = useState(false);

  const koordinatTerpilih: KoordinatPeta | null = (() => {
    const lat = normalisasiDesimal(latitude);
    const lng = normalisasiDesimal(longitude);
    if (!validasiKoordinat(lat, lng).ok) {
      return null;
    }
    return { latitude: lat, longitude: lng };
  })();

  const kolomWajibTerisi =
    (mode === 'edit' || code.trim().length > 0) &&
    name.trim().length > 0 &&
    building.trim().length > 0 &&
    latitude.trim().length > 0 &&
    longitude.trim().length > 0 &&
    radiusMeters.trim().length > 0 &&
    batasKeterlambatan.trim().length > 0 &&
    jamMinimalBukaSesi.trim().length > 0 &&
    jamMaksimalBukaSesi.trim().length > 0;

  function susunInput(): { ok: true; data: InputLaboratorium } | { ok: false; pesan: string } {
    const nilaiFloor =
      floor.trim() === '' ? null : normalisasiBulat(floor);

    if (floor.trim() !== '' && Number.isNaN(nilaiFloor)) {
      return {
        ok: false,
        pesan: 'Lantai harus berupa bilangan bulat atau dikosongkan.',
      };
    }

    const kandidat: InputLaboratorium = {
      code: mode === 'edit' && nilaiAwal ? nilaiAwal.code : code.trim().toUpperCase(),
      name: name.trim(),
      building: building.trim(),
      floor: nilaiFloor,
      latitude: normalisasiDesimal(latitude),
      longitude: normalisasiDesimal(longitude),
      radiusMeters: normalisasiBulat(radiusMeters),
      cakupanLokasi,
      batasKeterlambatanMenit: normalisasiBulat(batasKeterlambatan),
      jamMinimalBukaSesi: jamMinimalBukaSesi.trim(),
      jamMaksimalBukaSesi: jamMaksimalBukaSesi.trim(),
      plusCode: plusCode.trim() || '-',
      roomCenterVerified: nilaiAwal?.roomCenterVerified ?? false,
    };

    const cek = validasiInputLaboratorium(kandidat);
    if (!cek.ok) {
      return cek;
    }

    return { ok: true, data: kandidat };
  }

  function tekanSimpan() {
    setPesanGagal(null);
    const hasil = susunInput();

    if (!hasil.ok) {
      setPesanGagal(hasil.pesan);
      return;
    }

    if (mode === 'edit') {
      setKonfirmasiEditTerbuka(true);
      return;
    }

    void eksekusiSimpan(hasil.data);
  }

  async function eksekusiSimpan(data: InputLaboratorium) {
    setKonfirmasiEditTerbuka(false);
    setMenyimpan(true);
    setPesanGagal(null);

    try {
      const hasil = await onSimpan(data);
      if (!hasil.ok) {
        setPesanGagal(hasil.pesan);
        return;
      }

      onBerhasil(hasil.pesan, hasil.id);
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <View className="gap-four">
      <Card className="gap-three">
        <SectionHeader judul="Identitas dan Lokasi" />

        {mode === 'tambah' ? (
          <TextField
            label="Kode lab"
            placeholder="LAB_B"
            value={code}
            onChangeText={(nilai) => {
              setCode(nilai.toUpperCase());
              setPesanGagal(null);
            }}
            autoCapitalize="characters"
            maxLength={20}
          />
        ) : (
          <View>
            <Text className="mb-one text-caption text-textSecondary">
              Kode lab
            </Text>
            <View className="min-h-touch justify-center rounded-md bg-surfaceMuted px-twoHalf">
              <Text className="text-body font-semibold text-text">
                {nilaiAwal?.code}
              </Text>
            </View>
          </View>
        )}

        <TextField
          label="Nama lab"
          placeholder="Laboratorium Informatika B"
          value={name}
          onChangeText={(nilai) => {
            setName(nilai);
            setPesanGagal(null);
          }}
          autoCapitalize="words"
        />

        <TextField
          label="Gedung"
          placeholder="Gedung E FSM UNDIP"
          value={building}
          onChangeText={(nilai) => {
            setBuilding(nilai);
            setPesanGagal(null);
          }}
          autoCapitalize="words"
        />

        <View className="flex-row gap-two">
          <TextField
            className="flex-1"
            label="Lantai (opsional)"
            placeholder="3"
            value={floor}
            onChangeText={(nilai) => {
              setFloor(nilai);
              setPesanGagal(null);
            }}
            inputMode="numeric"
          />

          <TextField
            className="flex-1"
            label="Plus Code (opsional)"
            placeholder="6P5GRC2R+P8"
            value={plusCode}
            onChangeText={(nilai) => {
              setPlusCode(nilai);
              setPesanGagal(null);
            }}
            autoCapitalize="characters"
          />
        </View>
      </Card>

      <Card className="gap-three">
        <SectionHeader judul="Koordinat dan Radius" />

        {Platform.OS === 'web' ? (
          <>
            <Text className="text-caption text-textSecondary">
              Pemilih pin peta tersedia di Android/iOS. Pada web, isi koordinat secara manual.
            </Text>
            <View className="flex-row gap-two">
              <TextField
                className="flex-1"
                label="Latitude"
                placeholder="-7.048237"
                value={latitude}
                onChangeText={(nilai) => {
                  setLatitude(nilai);
                  setPesanGagal(null);
                }}
                inputMode="decimal"
              />

              <TextField
                className="flex-1"
                label="Longitude"
                placeholder="110.440765"
                value={longitude}
                onChangeText={(nilai) => {
                  setLongitude(nilai);
                  setPesanGagal(null);
                }}
                inputMode="decimal"
              />
            </View>
          </>
        ) : (
          <PratinjauPetaLab
            koordinat={koordinatTerpilih}
            radiusMeters={normalisasiBulat(radiusMeters)}
            disabled={menyimpan}
            onBukaPeta={() => setModalPetaTerbuka(true)}
          />
        )}

        <TextField
          label="Radius presensi (10–1000 m)"
          placeholder="30"
          value={radiusMeters}
          onChangeText={(nilai) => {
            setRadiusMeters(nilai.replace(/\D/g, ''));
            setPesanGagal(null);
          }}
          inputMode="numeric"
        />
      </Card>

      <Card className="gap-three">
        <SectionHeader judul="Aturan Presensi" />

        <View>
          <Text className="mb-two text-caption text-textSecondary">
            Cakupan lokasi
          </Text>
          <FilterSelect
            label="Pilih cakupan lokasi"
            nilai={cakupanLokasi}
            opsi={OPSI_CAKUPAN_LOKASI}
            tampilkanNilai
            onPilih={(nilai) => {
              setCakupanLokasi(nilai as CakupanLokasiLab);
              setPesanGagal(null);
            }}
          />
        </View>

        <TextField
          label="Batas keterlambatan (0–120 menit)"
          placeholder="15"
          value={batasKeterlambatan}
          onChangeText={(nilai) => {
            setBatasKeterlambatan(nilai.replace(/\D/g, ''));
            setPesanGagal(null);
          }}
          inputMode="numeric"
        />

        <View className="flex-row gap-two">
          <View className="flex-1">
            <FieldJamAslab
              aktif={pickerJamAktif === 'minimal'}
              disabled={menyimpan}
              label="Jam minimal buka sesi"
              nilai={jamMinimalBukaSesi}
              onBuka={() =>
                setPickerJamAktif((aktif) =>
                  aktif === 'minimal' ? null : 'minimal',
                )
              }
              onChange={(nilai) => {
                setJamMinimalBukaSesi(nilai);
                setPesanGagal(null);
              }}
            />
          </View>
          <View className="flex-1">
            <FieldJamAslab
              aktif={pickerJamAktif === 'maksimal'}
              disabled={menyimpan}
              label="Jam maksimal buka sesi"
              nilai={jamMaksimalBukaSesi}
              onBuka={() =>
                setPickerJamAktif((aktif) =>
                  aktif === 'maksimal' ? null : 'maksimal',
                )
              }
              onChange={(nilai) => {
                setJamMaksimalBukaSesi(nilai);
                setPesanGagal(null);
              }}
            />
          </View>
        </View>

        {pickerJamAktif === 'minimal' && Platform.OS !== 'web' ? (
          <PemilihJamAslab
            label="jam minimal buka sesi"
            nilai={jamMinimalBukaSesi}
            onPilih={(nilai) => {
              setJamMinimalBukaSesi(nilai);
              setPesanGagal(null);
            }}
            onTutup={() => setPickerJamAktif(null)}
          />
        ) : null}

        {pickerJamAktif === 'maksimal' && Platform.OS !== 'web' ? (
          <PemilihJamAslab
            label="jam maksimal buka sesi"
            nilai={jamMaksimalBukaSesi}
            onPilih={(nilai) => {
              setJamMaksimalBukaSesi(nilai);
              setPesanGagal(null);
            }}
            onTutup={() => setPickerJamAktif(null)}
          />
        ) : null}
      </Card>

      {pesanGagal ? (
        <Banner
          jenis="gagal"
          pesan={pesanGagal}
          onTutup={() => setPesanGagal(null)}
        />
      ) : null}

      <View className="gap-two">
        <AppButton
          fullWidth
          label={
            menyimpan
              ? 'Menyimpan...'
              : mode === 'tambah'
                ? 'Simpan Laboratorium'
                : 'Simpan Perubahan'
          }
          loading={menyimpan}
          disabled={!kolomWajibTerisi || menyimpan}
          disabledReason={
            !kolomWajibTerisi ? 'Lengkapi semua kolom wajib.' : undefined
          }
          onPress={tekanSimpan}
        />

        {onBatal ? (
          <AppButton
            fullWidth
            variant="ghost"
            label="Batal"
            disabled={menyimpan}
            onPress={onBatal}
          />
        ) : null}
      </View>

      <ModalPilihLokasiLab
        visible={modalPetaTerbuka}
        koordinatAwal={koordinatTerpilih}
        radiusMeters={normalisasiBulat(radiusMeters)}
        daftarLabReferensi={daftarLabReferensi}
        labIdDikecualikan={mode === 'edit' ? nilaiAwal?.id : undefined}
        onPilih={(koordinat) => {
          setLatitude(koordinat.latitude.toFixed(6));
          setLongitude(koordinat.longitude.toFixed(6));
          setPesanGagal(null);
          setModalPetaTerbuka(false);
        }}
        onTutup={() => setModalPetaTerbuka(false)}
      />

      <BottomSheet
        visible={konfirmasiEditTerbuka}
        onClose={() => setKonfirmasiEditTerbuka(false)}
        judul="Simpan perubahan?"
        deskripsi="Perubahan lokasi dan aturan presensi akan langsung diterapkan."
        labelKonfirmasi="Simpan"
        onKonfirmasi={() => {
          const hasil = susunInput();
          if (hasil.ok) {
            void eksekusiSimpan(hasil.data);
          } else {
            setKonfirmasiEditTerbuka(false);
            setPesanGagal(hasil.pesan);
          }
        }}
      />
    </View>
  );
}
