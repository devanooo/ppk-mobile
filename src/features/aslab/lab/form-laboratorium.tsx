import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  BottomSheet,
  Card,
  FilterSelect,
  SectionHeader,
  TextField,
} from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import {
  BATAS_KETERLAMBATAN_BAWAAN,
  CAKUPAN_LOKASI_BAWAAN,
  OPSI_CAKUPAN_LOKASI,
  RADIUS_LAB_BAWAAN,
  validasiInputLaboratorium,
  type CakupanLokasiLab,
  type HasilAksiLab,
  type InputLaboratorium,
  type Laboratorium,
} from '@/lib/laboratorium';

type FormLaboratoriumProps = {
  mode: 'tambah' | 'edit';
  nilaiAwal?: Laboratorium;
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
  onSimpan,
  onBerhasil,
  onBatal,
}: FormLaboratoriumProps) {
  const tema = useTheme();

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
  const [roomCenterVerified, setRoomCenterVerified] = useState(
    nilaiAwal?.roomCenterVerified ?? false,
  );
  const [cakupanLokasi, setCakupanLokasi] = useState<CakupanLokasiLab>(
    nilaiAwal?.cakupanLokasi ?? CAKUPAN_LOKASI_BAWAAN,
  );
  const [batasKeterlambatan, setBatasKeterlambatan] = useState(
    String(nilaiAwal?.batasKeterlambatanMenit ?? BATAS_KETERLAMBATAN_BAWAAN),
  );

  const [pesanGagal, setPesanGagal] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiEditTerbuka, setKonfirmasiEditTerbuka] = useState(false);

  const kolomWajibTerisi =
    (mode === 'edit' || code.trim().length > 0) &&
    name.trim().length > 0 &&
    building.trim().length > 0 &&
    latitude.trim().length > 0 &&
    longitude.trim().length > 0 &&
    radiusMeters.trim().length > 0 &&
    batasKeterlambatan.trim().length > 0;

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
      plusCode: plusCode.trim() || '-',
      roomCenterVerified,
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
            label="Kode laboratorium"
            placeholder="Contoh: LAB_B"
            value={code}
            onChangeText={(nilai) => {
              setCode(nilai.toUpperCase());
              setPesanGagal(null);
            }}
            autoCapitalize="characters"
            maxLength={20}
            helper="Huruf kapital, angka, atau garis bawah (2 sampai 20 karakter)."
          />
        ) : (
          <View>
            <Text className="mb-one text-caption text-textSecondary">
              Kode laboratorium
            </Text>
            <View className="min-h-touch justify-center rounded-md bg-surfaceMuted px-twoHalf">
              <Text className="text-body font-semibold text-text">
                {nilaiAwal?.code}
              </Text>
            </View>
          </View>
        )}

        <TextField
          label="Nama laboratorium"
          placeholder="Contoh: Laboratorium Pemrograman B"
          value={name}
          onChangeText={(nilai) => {
            setName(nilai);
            setPesanGagal(null);
          }}
          autoCapitalize="words"
        />

        <TextField
          label="Gedung atau lokasi"
          placeholder="Contoh: Gedung E Dekanat FSM"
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
            placeholder="Contoh: 3"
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
        <SectionHeader judul="Koordinat dan Radius Presensi" />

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

        <TextField
          label="Radius validasi presensi (meter)"
          placeholder="30"
          value={radiusMeters}
          onChangeText={(nilai) => {
            setRadiusMeters(nilai.replace(/\D/g, ''));
            setPesanGagal(null);
          }}
          inputMode="numeric"
          helper="Jarak maksimum perangkat praktikan dari titik koordinat (10 sampai 1000 meter)."
        />

        <Pressable
          accessibilityLabel="Titik pusat ruangan sudah diverifikasi"
          accessibilityRole="switch"
          accessibilityState={{ checked: roomCenterVerified }}
          onPress={() => setRoomCenterVerified((sebelumnya) => !sebelumnya)}
          className="min-h-touch flex-row items-center justify-between gap-three rounded-md bg-surfaceMuted px-three py-two active:opacity-80"
        >
          <View className="flex-1">
            <Text className="text-body font-medium text-text">
              Titik pusat ruangan terverifikasi
            </Text>
            <Text className="mt-half text-caption text-textSecondary">
              Tandai bila koordinat sudah diukur langsung di ruangan laboratorium.
            </Text>
          </View>

          <SymbolView
            name={{
              ios: roomCenterVerified ? 'checkmark.circle.fill' : 'circle',
              android: roomCenterVerified
                ? 'check_circle'
                : 'radio_button_unchecked',
              web: roomCenterVerified
                ? 'check_circle'
                : 'radio_button_unchecked',
            }}
            size={24}
            tintColor={roomCenterVerified ? tema.primary : tema.textSecondary}
          />
        </Pressable>
      </Card>

      <Card className="gap-three">
        <SectionHeader judul="Cakupan Lokasi dan Keterlambatan" />

        <View>
          <Text className="mb-two text-caption text-textSecondary">
            Cakupan lokasi presensi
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
          <Text className="mt-one text-caption text-textSecondary">
            Menentukan apakah presensi praktikan wajib berada di dalam radius GPS laboratorium, area gedung, atau tanpa batas lokasi.
          </Text>
        </View>

        <TextField
          label="Batas keterlambatan (menit)"
          placeholder="15"
          value={batasKeterlambatan}
          onChangeText={(nilai) => {
            setBatasKeterlambatan(nilai.replace(/\D/g, ''));
            setPesanGagal(null);
          }}
          inputMode="numeric"
          helper="Toleransi waktu setelah sesi dimulai sebelum presensi dihitung terlambat (0 sampai 120 menit)."
        />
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
                ? 'Tambah Laboratorium'
                : 'Simpan Perubahan'
          }
          loading={menyimpan}
          disabled={!kolomWajibTerisi || menyimpan}
          disabledReason={
            !kolomWajibTerisi
              ? 'Lengkapi kode, nama, gedung, koordinat, radius, dan batas keterlambatan terlebih dahulu.'
              : undefined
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

      <BottomSheet
        visible={konfirmasiEditTerbuka}
        onClose={() => setKonfirmasiEditTerbuka(false)}
        judul="Simpan perubahan laboratorium?"
        deskripsi="Perubahan informasi lokasi, radius presensi, cakupan lokasi, dan batas keterlambatan akan langsung berlaku untuk pembacaan konfigurasi laboratorium ini."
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
