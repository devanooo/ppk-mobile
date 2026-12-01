import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { AppButton, Card, StatusBadge } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import {
  OPSI_RENTANG_WAKTU,
  adalahHariSama,
  formatLabelRentangPatokan,
  geserTanggalPatokan,
  type RentangFilterWaktu,
  type SesiMonitoringAslab,
} from '@/lib/laboratorium';

const HARI_KALENDER = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const BARIS_BULAN = [
  [
    { indeks: 0, label: 'Jan' },
    { indeks: 1, label: 'Feb' },
    { indeks: 2, label: 'Mar' },
  ],
  [
    { indeks: 3, label: 'Apr' },
    { indeks: 4, label: 'Mei' },
    { indeks: 5, label: 'Jun' },
  ],
  [
    { indeks: 6, label: 'Jul' },
    { indeks: 7, label: 'Agu' },
    { indeks: 8, label: 'Sep' },
  ],
  [
    { indeks: 9, label: 'Okt' },
    { indeks: 10, label: 'Nov' },
    { indeks: 11, label: 'Des' },
  ],
];

type ModeKalender = 'tanggal' | 'bulan-tahun';

function buatMatriksBulan(tahun: number, bulan: number): (Date | null)[][] {
  const hariPertama = new Date(tahun, bulan, 1);
  const offsetSenin = (hariPertama.getDay() + 6) % 7;
  const jumlahHari = new Date(tahun, bulan + 1, 0).getDate();

  const sel: (Date | null)[] = [];
  for (let i = 0; i < offsetSenin; i += 1) {
    sel.push(null);
  }
  for (let d = 1; d <= jumlahHari; d += 1) {
    sel.push(new Date(tahun, bulan, d));
  }
  while (sel.length % 7 !== 0) {
    sel.push(null);
  }

  const baris: (Date | null)[][] = [];
  for (let i = 0; i < sel.length; i += 7) {
    baris.push(sel.slice(i, i + 7));
  }
  return baris;
}

function dalamRentangMingguPatokan(tanggal: Date, patokan: Date): boolean {
  const awal = new Date(
    patokan.getFullYear(),
    patokan.getMonth(),
    patokan.getDate(),
  );
  const akhir = new Date(
    awal.getFullYear(),
    awal.getMonth(),
    awal.getDate() + 6,
  );
  return tanggal >= awal && tanggal <= akhir;
}

type FilterRentangWaktuProps = {
  rentang: RentangFilterWaktu;
  onPilih: (rentang: RentangFilterWaktu) => void;
  patokanTanggal: Date;
  onUbahPatokan: (tanggal: Date) => void;
};

/** Pemilih mode Harian/Mingguan/Bulanan beserta navigator tanggal & modal kalender. */
export function FilterRentangWaktu({
  rentang,
  onPilih,
  patokanTanggal,
  onUbahPatokan,
}: FilterRentangWaktuProps) {
  const tema = useTheme();
  const [kalenderTerbuka, setKalenderTerbuka] = useState(false);
  const [modeKalender, setModeKalender] = useState<ModeKalender>('tanggal');
  const [tampilanBulan, setTampilanBulan] = useState(
    () => new Date(patokanTanggal.getFullYear(), patokanTanggal.getMonth(), 1),
  );

  const hariIni = new Date();
  const sedangHariIni =
    rentang === 'bulan'
      ? patokanTanggal.getFullYear() === hariIni.getFullYear() &&
        patokanTanggal.getMonth() === hariIni.getMonth()
      : adalahHariSama(patokanTanggal, hariIni);

  const mingguMatriks = useMemo(
    () =>
      buatMatriksBulan(
        tampilanBulan.getFullYear(),
        tampilanBulan.getMonth(),
      ),
    [tampilanBulan],
  );

  function bukaKalender() {
    setTampilanBulan(
      new Date(patokanTanggal.getFullYear(), patokanTanggal.getMonth(), 1),
    );
    setModeKalender(rentang === 'bulan' ? 'bulan-tahun' : 'tanggal');
    setKalenderTerbuka(true);
  }

  function geserBulanKalender(arah: -1 | 1) {
    setTampilanBulan(
      (sebelum) =>
        new Date(sebelum.getFullYear(), sebelum.getMonth() + arah, 1),
    );
  }

  function geserTahunKalender(arah: -1 | 1) {
    setTampilanBulan(
      (sebelum) =>
        new Date(sebelum.getFullYear() + arah, sebelum.getMonth(), 1),
    );
  }

  return (
    <View className="gap-two">
      <View className="flex-row gap-one rounded-lg border border-border bg-surfaceMuted p-one">
        {OPSI_RENTANG_WAKTU.map((item) => {
          const aktif = rentang === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityLabel={`Filter ${item.label}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: aktif }}
              onPress={() => onPilih(item.id)}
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

      <View className="flex-row items-center gap-two">
        <View className="flex-1 flex-row items-center gap-one rounded-md border border-border bg-backgroundElement px-one">
          <Pressable
            accessibilityLabel="Periode sebelumnya"
            accessibilityRole="button"
            onPress={() =>
              onUbahPatokan(geserTanggalPatokan(patokanTanggal, rentang, -1))
            }
            className="h-touch w-touch items-center justify-center rounded-md active:bg-backgroundSelected"
          >
            <SymbolView
              name={{
                ios: 'chevron.left',
                android: 'chevron_left',
                web: 'chevron_left',
              }}
              size={18}
              tintColor={tema.text}
            />
          </Pressable>

          <Pressable
            accessibilityLabel={
              rentang === 'bulan'
                ? 'Pilih bulan dan tahun pada kalender'
                : 'Pilih tanggal pada kalender'
            }
            accessibilityRole="button"
            onPress={bukaKalender}
            className="min-h-touch flex-1 flex-row items-center justify-center gap-two rounded-md px-two active:bg-backgroundSelected"
          >
            <SymbolView
              name={{
                ios: 'calendar',
                android: 'calendar_today',
                web: 'calendar_today',
              }}
              size={16}
              tintColor={tema.primary}
            />
            <Text
              numberOfLines={1}
              className="text-small font-semibold text-text"
            >
              {formatLabelRentangPatokan(patokanTanggal, rentang)}
            </Text>
          </Pressable>

          <Pressable
            accessibilityLabel="Periode berikutnya"
            accessibilityRole="button"
            onPress={() =>
              onUbahPatokan(geserTanggalPatokan(patokanTanggal, rentang, 1))
            }
            className="h-touch w-touch items-center justify-center rounded-md active:bg-backgroundSelected"
          >
            <SymbolView
              name={{
                ios: 'chevron.right',
                android: 'chevron_right',
                web: 'chevron_right',
              }}
              size={18}
              tintColor={tema.text}
            />
          </Pressable>
        </View>

        {!sedangHariIni ? (
          <Pressable
            accessibilityLabel="Kembali ke hari ini"
            accessibilityRole="button"
            onPress={() => onUbahPatokan(new Date())}
            className="min-h-touch justify-center rounded-md border border-border bg-backgroundElement px-three active:bg-backgroundSelected"
          >
            <Text className="text-caption font-semibold text-primary">
              {rentang === 'bulan' ? 'Bulan Ini' : 'Hari Ini'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Modal
        animationType="fade"
        onRequestClose={() => setKalenderTerbuka(false)}
        statusBarTranslucent
        transparent
        visible={kalenderTerbuka}
      >
        <View className="flex-1 justify-center bg-overlay/50 px-four">
          <Pressable
            accessibilityLabel="Tutup kalender"
            accessibilityRole="button"
            className="absolute inset-0"
            onPress={() => setKalenderTerbuka(false)}
          />

          <View
            accessibilityViewIsModal
            className="gap-three rounded-lg border border-border bg-backgroundElement p-four"
          >
            {modeKalender === 'bulan-tahun' ? (
              <>
                <View className="flex-row items-center justify-between gap-two">
                  <Pressable
                    accessibilityLabel="Tahun sebelumnya"
                    accessibilityRole="button"
                    onPress={() => geserTahunKalender(-1)}
                    className="h-touch w-touch items-center justify-center rounded-md active:bg-backgroundSelected"
                  >
                    <SymbolView
                      name={{
                        ios: 'chevron.left',
                        android: 'chevron_left',
                        web: 'chevron_left',
                      }}
                      size={18}
                      tintColor={tema.text}
                    />
                  </Pressable>

                  <Text className="text-subtitle font-semibold text-text">
                    {tampilanBulan.getFullYear()}
                  </Text>

                  <Pressable
                    accessibilityLabel="Tahun berikutnya"
                    accessibilityRole="button"
                    onPress={() => geserTahunKalender(1)}
                    className="h-touch w-touch items-center justify-center rounded-md active:bg-backgroundSelected"
                  >
                    <SymbolView
                      name={{
                        ios: 'chevron.right',
                        android: 'chevron_right',
                        web: 'chevron_right',
                      }}
                      size={18}
                      tintColor={tema.text}
                    />
                  </Pressable>
                </View>

                <View className="gap-two">
                  {BARIS_BULAN.map((baris, idxBaris) => (
                    <View key={idxBaris} className="flex-row gap-two">
                      {baris.map((bulanItem) => {
                        const tahunLihat = tampilanBulan.getFullYear();
                        const aktif =
                          patokanTanggal.getFullYear() === tahunLihat &&
                          patokanTanggal.getMonth() === bulanItem.indeks;
                        const bulanSekarang =
                          hariIni.getFullYear() === tahunLihat &&
                          hariIni.getMonth() === bulanItem.indeks;

                        return (
                          <Pressable
                            key={bulanItem.indeks}
                            accessibilityLabel={`Pilih ${bulanItem.label} ${tahunLihat}`}
                            accessibilityRole="button"
                            accessibilityState={{ selected: aktif }}
                            onPress={() => {
                              const tanggalBulanBaru = new Date(
                                tahunLihat,
                                bulanItem.indeks,
                                1,
                              );
                              if (rentang === 'bulan') {
                                onUbahPatokan(tanggalBulanBaru);
                                setKalenderTerbuka(false);
                              } else {
                                setTampilanBulan(tanggalBulanBaru);
                                setModeKalender('tanggal');
                              }
                            }}
                            className={`min-h-touch flex-1 items-center justify-center rounded-md ${
                              aktif
                                ? 'bg-primary'
                                : bulanSekarang
                                  ? 'border border-primary'
                                  : 'bg-surfaceMuted active:bg-backgroundSelected'
                            }`}
                          >
                            <Text
                              className={`text-small font-semibold ${
                                aktif
                                  ? 'text-primaryText'
                                  : bulanSekarang
                                    ? 'text-primary'
                                    : 'text-text'
                              }`}
                            >
                              {bulanItem.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <>
                <View className="flex-row items-center justify-between gap-two">
                  <Pressable
                    accessibilityLabel="Bulan sebelumnya"
                    accessibilityRole="button"
                    onPress={() => geserBulanKalender(-1)}
                    className="h-touch w-touch items-center justify-center rounded-md active:bg-backgroundSelected"
                  >
                    <SymbolView
                      name={{
                        ios: 'chevron.left',
                        android: 'chevron_left',
                        web: 'chevron_left',
                      }}
                      size={18}
                      tintColor={tema.text}
                    />
                  </Pressable>

                  <Pressable
                    accessibilityLabel="Pilih bulan dan tahun"
                    accessibilityRole="button"
                    onPress={() => setModeKalender('bulan-tahun')}
                    className="min-h-touch flex-row items-center gap-one rounded-md px-two active:bg-backgroundSelected"
                  >
                    <Text className="text-subtitle font-semibold text-text">
                      {formatLabelRentangPatokan(tampilanBulan, 'bulan')}
                    </Text>
                    <SymbolView
                      name={{
                        ios: 'chevron.down',
                        android: 'expand_more',
                        web: 'expand_more',
                      }}
                      size={16}
                      tintColor={tema.textSecondary}
                    />
                  </Pressable>

                  <Pressable
                    accessibilityLabel="Bulan berikutnya"
                    accessibilityRole="button"
                    onPress={() => geserBulanKalender(1)}
                    className="h-touch w-touch items-center justify-center rounded-md active:bg-backgroundSelected"
                  >
                    <SymbolView
                      name={{
                        ios: 'chevron.right',
                        android: 'chevron_right',
                        web: 'chevron_right',
                      }}
                      size={18}
                      tintColor={tema.text}
                    />
                  </Pressable>
                </View>

                <View className="flex-row">
                  {HARI_KALENDER.map((hari) => (
                    <View key={hari} className="flex-1 items-center py-one">
                      <Text className="text-caption font-semibold text-textSecondary">
                        {hari}
                      </Text>
                    </View>
                  ))}
                </View>

                <View className="gap-one">
                  {mingguMatriks.map((baris, indeksBaris) => (
                    <View key={indeksBaris} className="flex-row gap-one">
                      {baris.map((tgl, indeksKolom) => {
                        if (!tgl) {
                          return (
                            <View
                              key={`kosong-${indeksBaris}-${indeksKolom}`}
                              className="min-h-touch flex-1"
                            />
                          );
                        }

                        const terpilih = adalahHariSama(tgl, patokanTanggal);
                        const dalamMinggu =
                          rentang === 'minggu' &&
                          dalamRentangMingguPatokan(tgl, patokanTanggal);
                        const adalahToday = adalahHariSama(tgl, hariIni);

                        return (
                          <Pressable
                            key={tgl.toISOString()}
                            accessibilityLabel={`Pilih ${formatLabelRentangPatokan(tgl, 'hari')}`}
                            accessibilityRole="button"
                            accessibilityState={{ selected: terpilih }}
                            onPress={() => {
                              onUbahPatokan(tgl);
                              setKalenderTerbuka(false);
                            }}
                            className={`min-h-touch flex-1 items-center justify-center rounded-md ${
                              terpilih
                                ? 'bg-primary'
                                : dalamMinggu
                                  ? 'bg-backgroundSelected'
                                  : adalahToday
                                    ? 'border border-primary'
                                    : 'active:bg-backgroundSelected'
                            }`}
                          >
                            <Text
                              className={`text-small font-semibold ${
                                terpilih
                                  ? 'text-primaryText'
                                  : adalahToday
                                    ? 'text-primary'
                                    : 'text-text'
                              }`}
                            >
                              {tgl.getDate()}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              </>
            )}

            <View className="flex-row gap-two pt-one">
              <AppButton
                accessibilityLabel="Pilih tanggal hari ini"
                className="flex-1"
                label={rentang === 'bulan' ? 'Bulan Ini' : 'Hari Ini'}
                onPress={() => {
                  onUbahPatokan(new Date());
                  setKalenderTerbuka(false);
                }}
                size="sm"
                variant="secondary"
              />
              <AppButton
                accessibilityLabel="Tutup kalender"
                className="flex-1"
                label="Tutup"
                onPress={() => setKalenderTerbuka(false)}
                size="sm"
                variant="primary"
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

type KartuSesiMonitoringProps = {
  sesi: SesiMonitoringAslab;
  tone?: 'default' | 'muted';
  onPress?: () => void;
};

/** Kartu ringkas informasi satu sesi praktikum untuk Dashboard dan Monitoring Aslab. */
export function KartuSesiMonitoring({
  sesi,
  tone = 'default',
  onPress,
}: KartuSesiMonitoringProps) {
  const isi = (
    <Card tone={tone} className="gap-one">
      <View className="flex-row items-center justify-between gap-two">
        <Text className="flex-1 text-body font-semibold text-text">
          {sesi.kelasNama}
        </Text>
        <StatusBadge status={sesi.status} />
      </View>
      <Text className="text-small text-textSecondary">{sesi.labNama}</Text>
      <Text className="text-caption text-textSecondary">
        {sesi.hari}, {sesi.tanggal} · {sesi.jamMulai} - {sesi.jamSelesai}
      </Text>
      <Text className="text-caption text-textSecondary">
        Hadir {sesi.jumlahHadir}/{sesi.jumlahPeserta}
      </Text>
    </Card>
  );

  if (!onPress) {
    return isi;
  }

  return (
    <Pressable
      accessibilityLabel={`Lihat detail sesi ${sesi.kelasNama}`}
      accessibilityRole="button"
      onPress={onPress}
      className="active:opacity-80"
    >
      {isi}
    </Pressable>
  );
}

type HeaderKelompokSesiProps = {
  judul: string;
  jumlah: number;
  terbuka: boolean;
  onToggle: () => void;
};

/** Header kelompok sesi dengan tombol Tampilkan/Sembunyikan di sisi kanan. */
export function HeaderKelompokSesi({
  judul,
  jumlah,
  terbuka,
  onToggle,
}: HeaderKelompokSesiProps) {
  const tema = useTheme();

  return (
    <View className="flex-row items-center justify-between gap-two">
      <Text className="flex-1 text-small font-semibold text-text">
        {judul} ({jumlah})
      </Text>

      <Pressable
        accessibilityLabel={`${terbuka ? 'Sembunyikan' : 'Tampilkan'} ${judul}`}
        accessibilityRole="button"
        accessibilityState={{ expanded: terbuka }}
        onPress={onToggle}
        className="min-h-touch flex-row items-center gap-one rounded-md px-two active:bg-backgroundSelected"
      >
        <Text className="text-caption font-semibold text-primary">
          {terbuka ? 'Sembunyikan' : 'Tampilkan'}
        </Text>
        <SymbolView
          name={{
            ios: terbuka ? 'chevron.up' : 'chevron.down',
            android: terbuka ? 'expand_less' : 'expand_more',
            web: terbuka ? 'expand_less' : 'expand_more',
          }}
          size={16}
          tintColor={tema.primary}
        />
      </Pressable>
    </View>
  );
}
