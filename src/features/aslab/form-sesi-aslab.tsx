import DateTimePicker from '@react-native-community/datetimepicker';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AppButton, Banner, Card } from '@/components/ui';
import { MaxContentWidth } from '@/constants/theme';
import {
  dariInputTanggal,
  dariTanggalJam,
  dariTanggalPicker,
  hariDariTanggal,
  jamValid,
  keInputTanggal,
  keTanggalJam,
  keTanggalPicker,
  maskJam,
  maskTanggal,
  tanggalPanjang,
  tanggalValid,
} from '@/features/asisten/format-edit-sesi';
import {
  kosongkanPilihanLaboratorium,
  labDariSesi,
  usePilihanLaboratorium,
  type LabTerpilih,
} from '@/features/maps/pemilihan-lab';
import { useTheme } from '@/hooks/use-theme';
import {
  validasiWaktuSesi,
  type DataLabSesi,
  type HasilAksiSesi,
  type SesiFirestore,
} from '@/lib/sesi';
import { konversiMenitJam } from '@/lib/validasi';

export type DataSesiFormAslab = {
  hari: string;
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
} & DataLabSesi;

type GalatField = {
  tanggal?: string;
  jamMulai?: string;
  jamSelesai?: string;
};

type PickerAktif = 'tanggal' | 'mulai' | 'selesai' | null;

type FormSesiAslabProps = {
  namaKelas: string;
  lab: string;
  labAwal?: LabTerpilih | null;
  sesi?: SesiFirestore | null;
  onSimpan: (data: DataSesiFormAslab) => Promise<HasilAksiSesi>;
  onBatal: () => void;
  onSelesai: () => void;
  onPilihDiMaps: () => void;
};

export function FormSesiAslab({
  namaKelas,
  lab,
  labAwal,
  sesi,
  onSimpan,
  onBatal,
  onSelesai,
  onPilihDiMaps,
}: FormSesiAslabProps) {
  const tema = useTheme();
  const modeEdit = Boolean(sesi);

  const [tanggal, setTanggal] = useState(sesi?.tanggal ?? '');
  const [jamMulai, setJamMulai] = useState(sesi?.jamMulai ?? '');
  const [jamSelesai, setJamSelesai] = useState(sesi?.jamSelesai ?? '');
  const [pickerAktif, setPickerAktif] = useState<PickerAktif>(null);

  const [galat, setGalat] = useState<GalatField>({});
  const [pesanGalat, setPesanGalat] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);

  const pilihanDariMaps = usePilihanLaboratorium();
  const labTerpilih = pilihanDariMaps ?? labDariSesi(sesi);

  useEffect(() => {
    return () => {
      kosongkanPilihanLaboratorium();
    };
  }, []);

  const hari = hariDariTanggal(tanggal);
  const labTampil = labTerpilih ?? labAwal ?? null;

  function bukaPicker(jenis: Exclude<PickerAktif, null>) {
    setPickerAktif((aktif) => (aktif === jenis ? null : jenis));
  }

  function periksaField(): GalatField {
    const berikut: GalatField = {};

    if (!tanggal) {
      berikut.tanggal = 'Tanggal praktikum wajib diisi.';
    } else if (!tanggalValid(tanggal)) {
      berikut.tanggal = 'Tanggal tidak valid.';
    }

    const menitMulai = jamMulai ? konversiMenitJam(jamMulai) : null;
    const menitSelesai = jamSelesai ? konversiMenitJam(jamSelesai) : null;

    if (!jamMulai) {
      berikut.jamMulai = 'Jam mulai wajib diisi.';
    } else if (!jamValid(jamMulai) || menitMulai === null) {
      berikut.jamMulai = 'Gunakan format 24 jam, mis. 08:00.';
    } else if (menitMulai < 7 * 60 || menitMulai > 21 * 60) {
      berikut.jamMulai = 'Jam mulai harus antara pukul 07.00 sampai 21.00 WIB.';
    }

    if (!jamSelesai) {
      berikut.jamSelesai = 'Jam selesai wajib diisi.';
    } else if (!jamValid(jamSelesai) || menitSelesai === null) {
      berikut.jamSelesai = 'Gunakan format 24 jam, mis. 10:00.';
    } else if (menitSelesai < 7 * 60 || menitSelesai > 21 * 60) {
      berikut.jamSelesai =
        'Jam selesai harus antara pukul 07.00 sampai 21.00 WIB.';
    } else if (
      !berikut.jamMulai &&
      jamMulai &&
      jamValid(jamMulai) &&
      jamMulai >= jamSelesai
    ) {
      berikut.jamSelesai = 'Jam selesai harus setelah jam mulai.';
    }

    return berikut;
  }

  async function simpan() {
    if (menyimpan) return;

    setPesanGalat('');
    setPickerAktif(null);

    const hasilField = periksaField();
    setGalat(hasilField);
    if (Object.keys(hasilField).length > 0) return;

    const payload: DataSesiFormAslab = {
      hari,
      tanggal,
      jamMulai,
      jamSelesai,
      ...(labTampil
        ? {
            labId: labTampil.id,
            labNama: labTampil.nama,
            labLatitude: labTampil.latitude,
            labLongitude: labTampil.longitude,
            labRadiusMeters: labTampil.radiusMeters,
          }
        : {}),
    };

    const cek = validasiWaktuSesi(payload);
    if (!cek.ok) {
      setPesanGalat(cek.pesan);
      return;
    }

    setMenyimpan(true);
    try {
      const hasil = await onSimpan(payload);
      if (hasil.ok) {
        kosongkanPilihanLaboratorium();
        onSelesai();
        return;
      }
      setPesanGalat(hasil.pesan);
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1"
    >
      <ScrollView
        contentContainerClassName="px-three pb-five pt-three"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          className="w-full self-center gap-three"
          style={{ maxWidth: MaxContentWidth }}
        >
          <Pressable
            accessibilityLabel="Kembali ke kelola sesi"
            accessibilityRole="button"
            onPress={onBatal}
            className="min-h-touch flex-row items-center gap-one self-start pr-two active:opacity-70"
          >
            <SymbolView
              name={{
                ios: 'chevron.left',
                android: 'arrow_back',
                web: 'arrow_back',
              }}
              size={20}
              tintColor={tema.primary}
            />
            <Text className="text-body font-medium text-primary">
              Kelola Sesi
            </Text>
          </Pressable>

          <View>
            <Text
              accessibilityRole="header"
              className="text-title font-bold text-text"
            >
              {modeEdit ? 'Edit Sesi' : 'Tambah Sesi'}
            </Text>
            <Text className="mt-one text-small text-textSecondary">
              {namaKelas}
            </Text>
          </View>

          <View className="mt-one">
            <FieldTanggalOutlined
              aktif={pickerAktif === 'tanggal'}
              disabled={menyimpan}
              error={galat.tanggal}
              nilai={tanggal}
              onBuka={() => bukaPicker('tanggal')}
              onChange={setTanggal}
            />

            {pickerAktif === 'tanggal' && Platform.OS !== 'web' ? (
              <View className="-mx-three mt-two overflow-hidden">
                <DateTimePicker
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  mode="date"
                  onChange={(peristiwa, dipilih) => {
                    if (Platform.OS !== 'ios') setPickerAktif(null);
                    if (peristiwa.type === 'set' && dipilih) {
                      setTanggal(dariTanggalPicker(dipilih));
                    }
                  }}
                  style={{ width: '100%' }}
                  value={keTanggalPicker(tanggal)}
                />
                {Platform.OS === 'ios' ? (
                  <TombolSelesaiPicker
                    label="tanggal"
                    onPress={() => setPickerAktif(null)}
                  />
                ) : null}
              </View>
            ) : null}
          </View>

          <View>
            <Text className="mb-two text-small font-medium text-text">
              Laboratorium
            </Text>

            <Card tone="muted">
              <View className="flex-row items-center justify-between gap-two">
                <Text className="flex-1 text-body font-semibold text-text">
                  {labTampil?.nama ?? lab}
                </Text>

                <Pressable
                  accessibilityLabel="Pilih laboratorium di Maps"
                  accessibilityRole="button"
                  accessibilityState={{ disabled: menyimpan }}
                  disabled={menyimpan}
                  onPress={onPilihDiMaps}
                  className="min-h-touch flex-row items-center justify-center rounded-pill border border-border bg-backgroundElement px-three active:opacity-60"
                >
                  <Text className="text-small font-medium text-text">
                    Pilih di Maps
                  </Text>
                </Pressable>
              </View>

              <Text className="mt-two text-small text-textSecondary">
                {labTerpilih
                  ? 'Laboratorium dipilih dari Maps dan dipakai untuk sesi ini.'
                  : 'Laboratorium mengikuti data kelas. Pilih di Maps untuk menggantinya.'}
              </Text>

              <Text className="mt-one text-caption text-textSecondary">
                {labTampil
                  ? `Radius laboratorium: ${labTampil.radiusMeters} meter.`
                  : 'Radius laboratorium belum tersedia.'}
              </Text>
            </Card>
          </View>

          <View className="flex-row gap-two">
            <View className="flex-1">
              <FieldJamOutlined
                aktif={pickerAktif === 'mulai'}
                disabled={menyimpan}
                error={galat.jamMulai}
                label="Jam Mulai"
                nilai={jamMulai}
                onBuka={() => bukaPicker('mulai')}
                onChange={setJamMulai}
              />
            </View>

            <View className="flex-1">
              <FieldJamOutlined
                aktif={pickerAktif === 'selesai'}
                disabled={menyimpan}
                error={galat.jamSelesai}
                label="Jam Selesai"
                nilai={jamSelesai}
                onBuka={() => bukaPicker('selesai')}
                onChange={setJamSelesai}
              />
            </View>
          </View>

          <Text className="text-caption text-textSecondary">
            Jam operasional sesi berlaku pukul 07.00 sampai 21.00 WIB (Asia/Jakarta).
          </Text>

          {pickerAktif === 'mulai' && Platform.OS !== 'web' ? (
            <PemilihJam
              label="jam mulai"
              nilai={jamMulai}
              onPilih={setJamMulai}
              onTutup={() => setPickerAktif(null)}
            />
          ) : null}

          {pickerAktif === 'selesai' && Platform.OS !== 'web' ? (
            <PemilihJam
              label="jam selesai"
              nilai={jamSelesai}
              onPilih={setJamSelesai}
              onTutup={() => setPickerAktif(null)}
            />
          ) : null}

          {pesanGalat ? (
            <Banner
              jenis="gagal"
              onTutup={() => setPesanGalat('')}
              pesan={pesanGalat}
            />
          ) : null}

          <View className="mt-two flex-row gap-two">
            <View className="w-24">
              <AppButton
                disabled={menyimpan}
                label="Batal"
                onPress={onBatal}
                size="sm"
                variant="secondary"
              />
            </View>

            <View className="flex-1">
              <AppButton
                disabled={menyimpan}
                label={modeEdit ? 'Simpan Perubahan' : 'Simpan Sesi'}
                loading={menyimpan}
                onPress={() => {
                  void simpan();
                }}
                size="sm"
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FieldTanggalOutlined({
  nilai,
  onChange,
  onBuka,
  aktif,
  error,
  disabled = false,
}: {
  nilai: string;
  onChange: (tanggal: string) => void;
  onBuka: () => void;
  aktif: boolean;
  error?: string;
  disabled?: boolean;
}) {
  const tema = useTheme();
  const [teks, setTeks] = useState(keInputTanggal(nilai));
  const [fokus, setFokus] = useState(false);

  const garis = error
    ? 'border border-danger'
    : aktif || fokus
      ? 'border border-primary'
      : 'border border-border';

  const pesanGalat =
    error && teks.length > 0 && !nilai ? 'Tanggal tidak valid.' : error;

  function ubahTeks(masukan: string) {
    const bermasker = maskTanggal(masukan);
    setTeks(bermasker);
    onChange(dariInputTanggal(bermasker) ?? '');
  }

  return (
    <View>
      <Text className="mb-two text-small font-medium text-text">
        Tanggal Praktikum
      </Text>

      {Platform.OS === 'web' ? (
        <View>
          <TextInput
            accessibilityHint={pesanGalat ?? 'Gunakan format hari/bulan/tahun'}
            accessibilityLabel="Tanggal praktikum"
            autoComplete="off"
            className={`min-h-field rounded-md bg-surface pl-twoHalf pr-five text-body text-text ${garis}`}
            inputMode="numeric"
            maxLength={10}
            onBlur={() => setFokus(false)}
            onChangeText={ubahTeks}
            onFocus={() => setFokus(true)}
            placeholder="Pilih tanggal praktikum"
            placeholderTextColor={tema.textSecondary}
            value={teks}
          />
          <View
            pointerEvents="none"
            className="absolute inset-y-0 right-twoHalf items-center justify-center"
          >
            <SymbolView
              name={{
                ios: 'calendar',
                android: 'calendar_today',
                web: 'calendar_today',
              }}
              size={20}
              tintColor={tema.textSecondary}
            />
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityLabel={`Tanggal praktikum, ${
            nilai ? tanggalPanjang(nilai) : 'belum dipilih'
          }`}
          accessibilityRole="button"
          accessibilityState={{ disabled, expanded: aktif }}
          className={`min-h-field flex-row items-center justify-between gap-two rounded-md bg-surface px-twoHalf ${garis} ${
            disabled ? 'opacity-40' : ''
          }`}
          disabled={disabled}
          onPress={onBuka}
        >
          <Text
            className={
              nilai
                ? 'flex-1 text-body text-text'
                : 'flex-1 text-body text-textSecondary'
            }
          >
            {nilai ? tanggalPanjang(nilai) : 'Pilih tanggal praktikum'}
          </Text>

          <SymbolView
            name={{
              ios: 'calendar',
              android: 'calendar_today',
              web: 'calendar_today',
            }}
            size={20}
            tintColor={tema.textSecondary}
          />
        </Pressable>
      )}

      {pesanGalat ? (
        <Text accessibilityRole="alert" className="mt-one text-caption text-danger">
          {pesanGalat}
        </Text>
      ) : null}
    </View>
  );
}

function FieldJamOutlined({
  label,
  nilai,
  onChange,
  onBuka,
  aktif,
  error,
  disabled = false,
}: {
  label: string;
  nilai: string;
  onChange: (jam: string) => void;
  onBuka: () => void;
  aktif: boolean;
  error?: string;
  disabled?: boolean;
}) {
  const tema = useTheme();
  const [teks, setTeks] = useState(nilai);
  const [fokus, setFokus] = useState(false);

  const garis = error
    ? 'border border-danger'
    : aktif || fokus
      ? 'border border-primary'
      : 'border border-border';

  const pesanGalat =
    error && teks.length > 0 && !nilai
      ? 'Gunakan format 24 jam, mis. 08:00.'
      : error;

  function ubahTeks(masukan: string) {
    const bermasker = maskJam(masukan);
    setTeks(bermasker);
    onChange(jamValid(bermasker) ? bermasker : '');
  }

  return (
    <View>
      <Text className="mb-two text-small font-medium text-text">{label}</Text>

      {Platform.OS === 'web' ? (
        <View>
          <TextInput
            accessibilityHint={pesanGalat ?? 'Gunakan format 24 jam, mis. 08:00'}
            accessibilityLabel={label}
            autoComplete="off"
            className={`min-h-field rounded-md bg-surface pl-twoHalf pr-five text-body text-text ${garis}`}
            inputMode="numeric"
            maxLength={5}
            onBlur={() => setFokus(false)}
            onChangeText={ubahTeks}
            onFocus={() => setFokus(true)}
            placeholder="Pilih waktu"
            placeholderTextColor={tema.textSecondary}
            value={teks}
          />
          <View
            pointerEvents="none"
            className="absolute inset-y-0 right-twoHalf items-center justify-center"
          >
            <SymbolView
              name={{
                ios: 'clock',
                android: 'schedule',
                web: 'schedule',
              }}
              size={20}
              tintColor={tema.textSecondary}
            />
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityLabel={`${label}, ${nilai || 'belum diisi'}`}
          accessibilityRole="button"
          accessibilityState={{ disabled, expanded: aktif }}
          className={`min-h-field flex-row items-center justify-between gap-two rounded-md bg-surface px-twoHalf ${garis} ${
            disabled ? 'opacity-40' : ''
          }`}
          disabled={disabled}
          onPress={onBuka}
        >
          <Text
            className={
              nilai
                ? 'flex-1 text-body text-text'
                : 'flex-1 text-body text-textSecondary'
            }
          >
            {nilai || 'Pilih waktu'}
          </Text>

          <SymbolView
            name={{
              ios: 'clock',
              android: 'schedule',
              web: 'schedule',
            }}
            size={20}
            tintColor={tema.textSecondary}
          />
        </Pressable>
      )}

      {pesanGalat ? (
        <Text accessibilityRole="alert" className="mt-one text-caption text-danger">
          {pesanGalat}
        </Text>
      ) : null}
    </View>
  );
}

function TombolSelesaiPicker({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={`Tutup pemilih ${label}`}
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-touch items-end justify-center px-three active:opacity-60"
    >
      <Text className="text-small font-semibold text-primary">Selesai</Text>
    </Pressable>
  );
}

function PemilihJam({
  label,
  nilai,
  onPilih,
  onTutup,
}: {
  label: string;
  nilai: string;
  onPilih: (jam: string) => void;
  onTutup: () => void;
}) {
  return (
    <View className="-mx-three mt-two overflow-hidden">
      <DateTimePicker
        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
        is24Hour
        mode="time"
        onChange={(peristiwa, waktu) => {
          if (Platform.OS !== 'ios') onTutup();
          if (peristiwa.type === 'set' && waktu) {
            onPilih(dariTanggalJam(waktu));
          }
        }}
        style={{ width: '100%' }}
        value={keTanggalJam(nilai)}
      />

      {Platform.OS === 'ios' ? (
        <TombolSelesaiPicker label={label} onPress={onTutup} />
      ) : null}
    </View>
  );
}
