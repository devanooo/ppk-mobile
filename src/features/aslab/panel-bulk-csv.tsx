import { useState } from 'react';
import {
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';

import {
  AppButton,
  Banner,
  BottomSheet,
  Card,
  StatusBadge,
  TextField,
} from '@/components/ui';
import { Colors } from '@/constants/theme';
import type { HasilAksi } from '@/lib/kelas';
import {
  TEMPLATE_CSV,
  parseCsvBulkAsprak,
  parseCsvBulkKelas,
  parseCsvBulkPraktikan,
  validasiBarisBulkAsprak,
  validasiBarisBulkKelas,
  validasiBarisBulkPraktikan,
  type BarisReviewBulk,
  type JenisBulkInsert,
  type KelasAslab,
  type MataKuliahMaster,
  type PayloadBulkAsprak,
  type PayloadBulkKelas,
  type PayloadBulkPraktikan,
  type RuangLab,
} from '@/lib/laboratorium';

import { pilihFileCsvWeb, unduhTemplateCsv } from './csv-helper';

type PanelBulkCsvProps = {
  jenis: JenisBulkInsert;
  matkulList: MataKuliahMaster[];
  ruangLabList: RuangLab[];
  kelasList: KelasAslab[];
  onSimpanKelas?: (baris: BarisReviewBulk<PayloadBulkKelas>[]) => HasilAksi;
  onSimpanPraktikan?: (
    baris: BarisReviewBulk<PayloadBulkPraktikan>[],
  ) => HasilAksi;
  onSimpanAsprak?: (baris: BarisReviewBulk<PayloadBulkAsprak>[]) => HasilAksi;
  onSelesaiSimpan?: (pesan: string) => void;
};

type BarisUmum = BarisReviewBulk<Record<string, string>>;

const LABEL_KOLOM: Record<JenisBulkInsert, Record<string, string>> = {
  kelas: {
    mataKuliah: 'Mata Kuliah',
    namaKelas: 'Nama Lab Kelas (mis. A / Kelas A)',
    kodeLab: 'Kode Lab Fisik (mis. LAB_AP)',
  },
  praktikan: {
    nim: 'NIM (14 digit angka)',
    namaKelas: 'Nama Kelas Tujuan',
    namaPraktikan: 'Nama Praktikan (opsional)',
  },
  asprak: {
    nomorInduk: 'Nomor Induk Asprak',
    namaKelas: 'Nama Kelas Tujuan',
    namaAsprak: 'Nama Asprak (opsional)',
  },
};

export function PanelBulkCsv({
  jenis,
  matkulList,
  ruangLabList,
  kelasList,
  onSimpanKelas,
  onSimpanPraktikan,
  onSimpanAsprak,
  onSelesaiSimpan,
}: PanelBulkCsvProps) {
  const skema = useColorScheme();
  const palet = skema === 'dark' ? Colors.dark : Colors.light;
  const infoTemplate = TEMPLATE_CSV[jenis];

  const [teksCsv, setTeksCsv] = useState('');
  const [barisReview, setBarisReview] = useState<BarisUmum[]>([]);
  const [tahapReview, setTahapReview] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);
  const [umpanBalik, setUmpanBalik] = useState<{
    jenis: 'sukses' | 'gagal';
    pesan: string;
  } | null>(null);

  const jumlahDiterima = barisReview.filter((b) => b.status === 'diterima').length;
  const jumlahDitolak = barisReview.length - jumlahDiterima;

  async function aksiUnduhTemplate() {
    const hasil = await unduhTemplateCsv(
      infoTemplate.namaFile,
      infoTemplate.isi,
    );
    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });
  }

  async function aksiPilihFileWeb() {
    const isi = await pilihFileCsvWeb();
    if (isi) {
      setTeksCsv(isi);
      prosesCsvKeReview(isi);
    }
  }

  function prosesCsvKeReview(sumberTeks: string) {
    let hasil: BarisUmum[] = [];
    if (jenis === 'kelas') {
      hasil = parseCsvBulkKelas(sumberTeks, matkulList, ruangLabList);
    } else if (jenis === 'praktikan') {
      hasil = parseCsvBulkPraktikan(sumberTeks, kelasList);
    } else {
      hasil = parseCsvBulkAsprak(sumberTeks, kelasList);
    }

    if (hasil.length === 0) {
      setUmpanBalik({
        jenis: 'gagal',
        pesan: 'Tidak ada baris data yang terbaca dari CSV.',
      });
      return;
    }

    setUmpanBalik(null);
    setBarisReview(hasil);
    setTahapReview(true);
  }

  function validasiUlangBaris(data: Record<string, string>): string[] {
    if (jenis === 'kelas') {
      return validasiBarisBulkKelas(
        data as PayloadBulkKelas,
        matkulList,
        ruangLabList,
      );
    }
    if (jenis === 'praktikan') {
      return validasiBarisBulkPraktikan(
        data as PayloadBulkPraktikan,
        kelasList,
      );
    }
    return validasiBarisBulkAsprak(data as PayloadBulkAsprak, kelasList);
  }

  function ubahFieldBaris(id: string, kunci: string, nilaiBaru: string) {
    setBarisReview((daftar) =>
      daftar.map((item) => {
        if (item.id !== id) return item;
        const dataBaru = { ...item.data, [kunci]: nilaiBaru };
        const galatBaru = validasiUlangBaris(dataBaru);
        return {
          ...item,
          data: dataBaru,
          galat: galatBaru,
          status: galatBaru.length === 0 ? 'diterima' : 'ditolak',
        };
      }),
    );
  }

  function ubahStatusBaris(id: string, statusBaru: 'diterima' | 'ditolak') {
    setBarisReview((daftar) =>
      daftar.map((item) => {
        if (item.id !== id) return item;
        if (statusBaru === 'diterima' && item.galat.length > 0) {
          setUmpanBalik({
            jenis: 'gagal',
            pesan: `Baris #${item.nomorBaris} masih memiliki data tidak valid. Lengkapi dulu sebelum menerima.`,
          });
          return item;
        }
        return { ...item, status: statusBaru };
      }),
    );
  }

  function konfirmasiSimpanBulk() {
    let hasil: HasilAksi = { ok: false, pesan: 'Handler simpan belum tersedia.' };
    if (jenis === 'kelas' && onSimpanKelas) {
      hasil = onSimpanKelas(
        barisReview as BarisReviewBulk<PayloadBulkKelas>[],
      );
    } else if (jenis === 'praktikan' && onSimpanPraktikan) {
      hasil = onSimpanPraktikan(
        barisReview as BarisReviewBulk<PayloadBulkPraktikan>[],
      );
    } else if (jenis === 'asprak' && onSimpanAsprak) {
      hasil = onSimpanAsprak(
        barisReview as BarisReviewBulk<PayloadBulkAsprak>[],
      );
    }

    setKonfirmasiSimpan(false);
    setUmpanBalik({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });

    if (hasil.ok) {
      setTahapReview(false);
      setBarisReview([]);
      setTeksCsv('');
      onSelesaiSimpan?.(hasil.pesan);
    }
  }

  return (
    <View className="gap-three">
      {umpanBalik ? (
        <Banner
          jenis={umpanBalik.jenis}
          pesan={umpanBalik.pesan}
          onTutup={() => setUmpanBalik(null)}
        />
      ) : null}

      {!tahapReview ? (
        <Card tone="muted" className="gap-three">
          <Text className="text-subtitle font-semibold text-text">
            {infoTemplate.judul}
          </Text>
          <Text className="text-small text-textSecondary">
            Unduh template CSV, isi daftar baris, lalu unggah atau tempel isinya untuk ditinjau sebelum disimpan ke database.
          </Text>

          <View className="flex-row flex-wrap gap-two">
            <AppButton
              accessibilityLabel={`Unduh ${infoTemplate.namaFile}`}
              label="Unduh Template CSV"
              onPress={() => void aksiUnduhTemplate()}
              size="sm"
              variant="secondary"
            />

            {Platform.OS === 'web' ? (
              <AppButton
                accessibilityLabel="Pilih file CSV dari perangkat"
                label="Pilih File CSV"
                onPress={() => void aksiPilihFileWeb()}
                size="sm"
                variant="secondary"
              />
            ) : null}

            <AppButton
              accessibilityLabel="Muat contoh CSV dengan data bermasalah untuk simulasi review"
              label="Muat Contoh CSV"
              onPress={() => {
                setTeksCsv(infoTemplate.contohBermasalah);
                setUmpanBalik(null);
              }}
              size="sm"
              variant="ghost"
            />
          </View>

          <View className="gap-one">
            <Text className="text-caption text-textSecondary">
              Isi CSV (bisa diedit atau ditempel langsung)
            </Text>
            <TextInput
              accessibilityLabel="Area teks isi CSV"
              multiline
              numberOfLines={5}
              onChangeText={setTeksCsv}
              placeholder={infoTemplate.isi}
              placeholderTextColor={palet.textSecondary}
              textAlignVertical="top"
              value={teksCsv}
              className="min-h-six rounded-md border border-border bg-backgroundElement p-twoHalf text-small text-text"
            />
          </View>

          <AppButton
            accessibilityLabel="Tinjau baris CSV sebelum disimpan"
            disabled={!teksCsv.trim()}
            disabledReason="Tempel isi CSV atau muat contoh terlebih dahulu"
            fullWidth
            label="Proses ke Halaman Review"
            onPress={() => prosesCsvKeReview(teksCsv)}
          />
        </Card>
      ) : (
        <View className="gap-three">
          <Card tone="muted" className="gap-two">
            <View className="flex-row items-center justify-between gap-two">
              <View className="flex-1">
                <Text className="text-subtitle font-semibold text-text">
                  Review Bulk Insert
                </Text>
                <Text className="text-small text-textSecondary">
                  {jumlahDiterima} diterima · {jumlahDitolak} ditolak/perlu perbaikan
                </Text>
              </View>

              <Pressable
                accessibilityLabel="Kembali ke input CSV"
                accessibilityRole="button"
                onPress={() => setTahapReview(false)}
                className="min-h-touch justify-center px-two active:opacity-60"
              >
                <Text className="text-small font-semibold text-primary">
                  Ubah CSV
                </Text>
              </Pressable>
            </View>
          </Card>

          {barisReview.map((baris) => {
            const labelMap = LABEL_KOLOM[jenis];
            const diterima = baris.status === 'diterima';

            return (
              <Card key={baris.id} tone="default" className="gap-twoHalf">
                <View className="flex-row items-center justify-between gap-two">
                  <Text className="text-body font-semibold text-text">
                    Baris #{baris.nomorBaris}
                  </Text>
                  <StatusBadge
                    label={diterima ? 'Diterima' : 'Ditolak'}
                    tone={diterima ? 'success' : 'danger'}
                  />
                </View>

                {baris.galat.length > 0 ? (
                  <View className="rounded-md bg-dangerSurface p-two">
                    {baris.galat.map((pesan) => (
                      <Text key={pesan} className="text-caption text-danger">
                        • {pesan}
                      </Text>
                    ))}
                  </View>
                ) : null}

                {Object.keys(labelMap).map((kunci) => (
                  <TextField
                    key={kunci}
                    label={labelMap[kunci]}
                    onChangeText={(nilai) => ubahFieldBaris(baris.id, kunci, nilai)}
                    placeholder={`Isi ${labelMap[kunci]}`}
                    value={baris.data[kunci] ?? ''}
                  />
                ))}

                <View className="flex-row gap-two pt-one">
                  <AppButton
                    accessibilityLabel={`Terima baris ${baris.nomorBaris}`}
                    className="flex-1"
                    label="Terima"
                    onPress={() => ubahStatusBaris(baris.id, 'diterima')}
                    size="sm"
                    variant={diterima ? 'primary' : 'secondary'}
                  />
                  <AppButton
                    accessibilityLabel={`Tolak baris ${baris.nomorBaris}`}
                    className="flex-1"
                    label="Tolak"
                    onPress={() => ubahStatusBaris(baris.id, 'ditolak')}
                    size="sm"
                    variant={!diterima ? 'danger' : 'ghost'}
                  />
                </View>
              </Card>
            );
          })}

          <AppButton
            accessibilityLabel="Simpan seluruh baris yang diterima"
            disabled={jumlahDiterima === 0}
            disabledReason="Minimal satu baris harus berstatus Diterima"
            fullWidth
            label={`Simpan ${jumlahDiterima} Baris Diterima`}
            onPress={() => setKonfirmasiSimpan(true)}
          />
        </View>
      )}

      <BottomSheet
        deskripsi={`Hanya ${jumlahDiterima} baris berstatus Diterima yang akan disimpan. ${jumlahDitolak} baris berstatus Ditolak akan dilewati.`}
        judul="Simpan Hasil Bulk Insert?"
        labelKonfirmasi="Ya, Simpan"
        onClose={() => setKonfirmasiSimpan(false)}
        onKonfirmasi={konfirmasiSimpanBulk}
        visible={konfirmasiSimpan}
      />
    </View>
  );
}
