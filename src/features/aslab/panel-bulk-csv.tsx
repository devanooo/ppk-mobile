import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';

import {
  AppButton,
  Banner,
  Card,
  SearchBar,
  StatusBadge,
  TextField,
} from '@/components/ui';
import { gayaBayangan } from '@/components/ui/shadow-style';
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
  type InfoKelasValidasi,
  type InfoLabValidasi,
  type InfoMatkulValidasi,
  type JenisBulkInsert,
  type PayloadBulkAsprak,
  type PayloadBulkKelas,
  type PayloadBulkPraktikan,
} from '@/lib/validasi';

import { pilihFileCsv, unduhTemplateCsv } from './csv-helper';
import { useKerangkaScroll } from './kerangka-tab-aslab';

type PanelBulkCsvProps = {
  jenis: JenisBulkInsert;
  matkulList: InfoMatkulValidasi[];
  ruangLabList: InfoLabValidasi[];
  kelasList: InfoKelasValidasi[];
  onSimpanKelas?: (
    baris: BarisReviewBulk<PayloadBulkKelas>[],
  ) => Promise<HasilAksi>;
  onSimpanPraktikan?: (
    baris: BarisReviewBulk<PayloadBulkPraktikan>[],
  ) => Promise<HasilAksi>;
  onSimpanAsprak?: (
    baris: BarisReviewBulk<PayloadBulkAsprak>[],
  ) => Promise<HasilAksi>;
  onSelesaiSimpan?: (pesan: string) => void;
  dalamModal?: boolean;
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
  },
  asprak: {
    nomorInduk: 'Nomor Induk Asprak (14 digit)',
    namaKelas: 'Nama Kelas Tujuan',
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
  dalamModal = false,
}: PanelBulkCsvProps) {
  const skema = useColorScheme();
  const palet = skema === 'dark' ? Colors.dark : Colors.light;
  const { gulirKeBawah } = useKerangkaScroll();
  const infoTemplate = TEMPLATE_CSV[jenis];

  const [teksCsv, setTeksCsv] = useState('');
  const [barisReview, setBarisReview] = useState<BarisUmum[]>([]);
  const [tahapReview, setTahapReview] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);
  const [pesanGalatModal, setPesanGalatModal] = useState<string | null>(null);
  const [modalKodeLab, setModalKodeLab] = useState(false);
  const [cariKodeLab, setCariKodeLab] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);
  const [umpanBalik, setUmpanBalik] = useState<{
    jenis: 'sukses' | 'gagal';
    pesan: string;
  } | null>(null);

  const isiTemplateKontekstual = useMemo(() => {
    if (jenis === 'kelas' && matkulList.length > 0) {
      const namaMatkul = matkulList[0].nama;
      const kodeLab1 = ruangLabList[0]?.code ?? 'LAB_AP';
      const kodeLab2 = ruangLabList[1]?.code ?? kodeLab1;

      return [
        'mata_kuliah,nama_kelas,kode_lab',
        `${namaMatkul},Kelas C,${kodeLab1}`,
        `${namaMatkul},Kelas D,${kodeLab2}`,
      ].join('\n');
    }

    if (jenis === 'praktikan' && kelasList.length > 0) {
      const kelas1 = kelasList[0].nama;
      const kelas2 = kelasList[1]?.nama ?? kelas1;

      return [
        'nim,nama_kelas',
        `24060123120001,${kelas1}`,
        `24060123120002,${kelas2}`,
      ].join('\n');
    }

    if (jenis === 'asprak' && kelasList.length > 0) {
      const kelas1 = kelasList[0].nama;

      return [
        'nomor_induk,nama_kelas',
        `24060121120001,${kelas1}`,
        `24060121120002,${kelas1}`,
      ].join('\n');
    }

    return infoTemplate.isi;
  }, [infoTemplate.isi, jenis, kelasList, matkulList, ruangLabList]);

  const jumlahDiterima = barisReview.filter(
    (b) => b.status === 'diterima',
  ).length;
  const jumlahDitolak = barisReview.length - jumlahDiterima;

  const labKodeTerfilter = useMemo(() => {
    const cari = cariKodeLab.trim().toLowerCase();
    if (!cari) return ruangLabList;
    return ruangLabList.filter(
      (lab) =>
        lab.code.toLowerCase().includes(cari) ||
        lab.name.toLowerCase().includes(cari),
    );
  }, [cariKodeLab, ruangLabList]);

  async function aksiUnduhTemplate() {
    const hasil = await unduhTemplateCsv(
      infoTemplate.namaFile,
      isiTemplateKontekstual,
    );
    if (!hasil.ok) {
      setUmpanBalik({
        jenis: 'gagal',
        pesan: hasil.pesan,
      });
    }
  }

  async function aksiPilihFile() {
    const hasil = await pilihFileCsv();
    if (!hasil.ok) {
      if (hasil.pesan) {
        setUmpanBalik({ jenis: 'gagal', pesan: hasil.pesan });
      }
      return;
    }

    setTeksCsv(hasil.teks);
    prosesCsvKeReview(hasil.teks);
  }

  function prosesCsvKeReview(sumberTeks: string) {
    let hasil: BarisUmum[] = [];
    if (jenis === 'kelas') {
      hasil = parseCsvBulkKelas(
        sumberTeks,
        matkulList,
        ruangLabList,
        kelasList,
      );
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
        kelasList,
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

  async function konfirmasiSimpanBulk() {
    if (menyimpan) return;

    setMenyimpan(true);
    let hasil: HasilAksi = {
      ok: false,
      pesan: 'Handler simpan belum tersedia.',
    };

    try {
      if (jenis === 'kelas' && onSimpanKelas) {
        hasil = await onSimpanKelas(
          barisReview as BarisReviewBulk<PayloadBulkKelas>[],
        );
      } else if (jenis === 'praktikan' && onSimpanPraktikan) {
        hasil = await onSimpanPraktikan(
          barisReview as BarisReviewBulk<PayloadBulkPraktikan>[],
        );
      } else if (jenis === 'asprak' && onSimpanAsprak) {
        hasil = await onSimpanAsprak(
          barisReview as BarisReviewBulk<PayloadBulkAsprak>[],
        );
      }
    } finally {
      setMenyimpan(false);
      setKonfirmasiSimpan(false);
    }

    if (hasil.ok) {
      setUmpanBalik({
        jenis: 'sukses',
        pesan: hasil.pesan,
      });
      setTahapReview(false);
      setBarisReview([]);
      setTeksCsv('');
      onSelesaiSimpan?.(hasil.pesan);
      return;
    }

    setPesanGalatModal(hasil.pesan);
  }

  if (dalamModal && modalKodeLab) {
    return (
      <View className="gap-three">
        <View className="flex-row items-center justify-between gap-two">
          <Text className="text-subtitle font-semibold text-text">
            Kode Lab Tersedia
          </Text>
          <AppButton
            accessibilityLabel="Kembali ke input CSV"
            label="Kembali"
            onPress={() => {
              setModalKodeLab(false);
              setCariKodeLab('');
            }}
            size="sm"
            variant="secondary"
          />
        </View>

        <SearchBar
          accessibilityLabel="Cari kode atau nama lab"
          nilai={cariKodeLab}
          onUbah={setCariKodeLab}
          placeholder="Cari kode atau nama lab"
        />

        <ScrollView
          className="max-h-64"
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          {labKodeTerfilter.length === 0 ? (
            <View className="items-center py-four">
              <Text className="text-small text-textSecondary">
                Tidak ada kode lab yang cocok.
              </Text>
            </View>
          ) : (
            <View className="gap-two">
              {labKodeTerfilter.map((lab) => (
                <View
                  key={lab.id}
                  className="rounded-md border border-border bg-surfaceMuted px-three py-two"
                >
                  <Text className="text-body font-semibold text-text">
                    {lab.code}
                  </Text>
                  <Text className="text-caption text-textSecondary">
                    {lab.name}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    );
  }

  if (dalamModal && pesanGalatModal !== null) {
    return (
      <View className="gap-three">
        <Text className="text-subtitle font-semibold text-danger">
          Gagal Menyimpan Bulk Insert
        </Text>
        <Text className="text-small text-text">{pesanGalatModal}</Text>
        <Text className="text-caption text-textSecondary">
          Perbaiki atau tolak baris bermasalah di layar review sebelum menyimpan ulang.
        </Text>
        <AppButton
          accessibilityLabel="Tutup pesan gagal bulk insert"
          fullWidth
          label="Tutup & Perbaiki"
          onPress={() => setPesanGalatModal(null)}
          variant="primary"
        />
      </View>
    );
  }

  if (dalamModal && konfirmasiSimpan) {
    return (
      <View className="gap-three">
        <Text className="text-subtitle font-semibold text-text">
          Simpan Hasil Bulk Insert?
        </Text>
        <Text className="text-small text-textSecondary">
          Sebanyak {jumlahDiterima} baris berstatus Diterima akan disimpan ke
          Firestore. {jumlahDitolak} baris Ditolak tidak akan dimasukkan.
        </Text>

        <View className="flex-row gap-two pt-one">
          <AppButton
            accessibilityLabel="Batal simpan bulk"
            className="flex-1"
            disabled={menyimpan}
            label="Batal"
            onPress={() => setKonfirmasiSimpan(false)}
            variant="secondary"
          />
          <AppButton
            accessibilityLabel="Konfirmasi simpan bulk"
            className="flex-1"
            disabled={menyimpan}
            label={menyimpan ? 'Menyimpan...' : 'Simpan'}
            loading={menyimpan}
            onPress={() => void konfirmasiSimpanBulk()}
          />
        </View>
      </View>
    );
  }

  const isiInputCsv = (
    <View className="gap-three">
      {!dalamModal ? (
        <Text className="text-subtitle font-semibold text-text">
          {infoTemplate.judul}
        </Text>
      ) : null}
      <Text className="text-small text-textSecondary">
        Unduh atau bagikan file template `.csv`, isi daftar baris, lalu pilih
        file `.csv` atau tempel isinya untuk ditinjau sebelum disimpan ke
        database.
      </Text>

      <View className="flex-row flex-wrap gap-two">
        <AppButton
          accessibilityLabel={`Unduh atau bagikan ${infoTemplate.namaFile}`}
          label="Unduh Template (.csv)"
          onPress={() => void aksiUnduhTemplate()}
          size="sm"
          variant="secondary"
        />

        <AppButton
          accessibilityLabel="Pilih file CSV dari perangkat"
          label="Pilih File (.csv)"
          onPress={() => void aksiPilihFile()}
          size="sm"
          variant="secondary"
        />

        {jenis === 'kelas' ? (
          <AppButton
            accessibilityLabel="Lihat daftar kode lab yang tersedia"
            label="Kode Lab Tersedia"
            onPress={() => setModalKodeLab(true)}
            size="sm"
            variant="secondary"
          />
        ) : null}

        <AppButton
          accessibilityLabel="Muat contoh format CSV sesuai panduan"
          label="Muat Contoh CSV"
          onPress={() => setTeksCsv(isiTemplateKontekstual)}
          size="sm"
          variant="ghost"
        />
      </View>

      <View className="gap-one">
        <Text className="text-caption font-medium text-textSecondary">
          Isi CSV (atau tempel langsung)
        </Text>
        <TextInput
          accessibilityLabel="Input teks CSV"
          multiline
          numberOfLines={5}
          onChangeText={setTeksCsv}
          onFocus={dalamModal ? undefined : gulirKeBawah}
          placeholder={isiTemplateKontekstual}
          placeholderTextColor={palet.textSecondary}
          textAlignVertical="top"
          value={teksCsv}
          className="min-h-28 rounded-md border border-border bg-surfaceMuted p-twoHalf text-small text-text"
        />
      </View>

      <AppButton
        accessibilityLabel="Proses CSV ke layar review"
        disabled={!teksCsv.trim()}
        fullWidth
        label="Lanjut ke Review"
        onPress={() => prosesCsvKeReview(teksCsv)}
      />
    </View>
  );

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
        dalamModal ? (
          isiInputCsv
        ) : (
          <Card tone="muted">{isiInputCsv}</Card>
        )
      ) : (
        <View className="gap-three">
          <Card tone="muted" className="gap-two">
            <Text className="text-subtitle font-semibold text-text">
              Review Hasil Bulk Insert ({barisReview.length} baris)
            </Text>
            <Text className="text-small text-textSecondary">
              Perbaiki kolom yang kosong/salah langsung di kartu, lalu pilih
              Terima atau Tolak sebelum menyimpan.
            </Text>
            <View className="flex-row flex-wrap gap-two pt-one">
              <StatusBadge
                label={`${jumlahDiterima} Diterima`}
                tone="success"
              />
              <StatusBadge
                label={`${jumlahDitolak} Ditolak`}
                tone={jumlahDitolak > 0 ? 'danger' : 'neutral'}
              />
            </View>
          </Card>

          <View className="gap-twoHalf">
            {barisReview.map((baris) => {
              const diterima = baris.status === 'diterima';
              const labelKolom = LABEL_KOLOM[jenis];

              return (
                <Card key={baris.id} tone="muted" className="gap-twoHalf">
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
                    <View className="rounded-md bg-surface p-two">
                      {baris.galat.map((pesan, idx) => (
                        <Text
                          key={`${baris.id}-galat-${idx}`}
                          className="text-caption text-danger"
                        >
                          • {pesan}
                        </Text>
                      ))}
                    </View>
                  ) : null}

                  <View className="gap-two">
                    {Object.entries(labelKolom).map(([kunci, label]) => (
                      <TextField
                        key={`${baris.id}-${kunci}`}
                        label={label}
                        onChangeText={(nilai) =>
                          ubahFieldBaris(baris.id, kunci, nilai)
                        }
                        value={baris.data[kunci] ?? ''}
                      />
                    ))}
                  </View>

                  <View className="flex-row gap-two pt-one">
                    <AppButton
                      accessibilityLabel={`Terima baris ${baris.nomorBaris}`}
                      className="flex-1"
                      disabled={diterima || menyimpang(baris)}
                      label="Terima"
                      onPress={() => ubahStatusBaris(baris.id, 'diterima')}
                      size="sm"
                      variant={diterima ? 'primary' : 'secondary'}
                    />
                    <AppButton
                      accessibilityLabel={`Tolak baris ${baris.nomorBaris}`}
                      className={`flex-1 rounded-pill border ${
                        !diterima ? 'border-danger/40' : 'border-danger'
                      }`}
                      disabled={!diterima}
                      label="Tolak"
                      onPress={() => ubahStatusBaris(baris.id, 'ditolak')}
                      size="sm"
                      variant="danger"
                    />
                  </View>
                </Card>
              );
            })}
          </View>

          <View className="flex-row gap-two">
            <AppButton
              accessibilityLabel="Kembali ke input CSV"
              className="flex-1"
              disabled={menyimpan}
              label="Ubah CSV"
              onPress={() => setTahapReview(false)}
              variant="secondary"
            />
            <AppButton
              accessibilityLabel={`Simpan ${jumlahDiterima} baris diterima`}
              className="flex-1"
              disabled={jumlahDiterima === 0 || menyimpan}
              label={`Simpan (${jumlahDiterima})`}
              loading={menyimpan}
              onPress={() => setKonfirmasiSimpan(true)}
            />
          </View>
        </View>
      )}

      {!dalamModal ? (
        <>
          <Modal
            animationType="fade"
            onRequestClose={() => {
              if (!menyimpan) setKonfirmasiSimpan(false);
            }}
            statusBarTranslucent
            transparent
            visible={konfirmasiSimpan}
          >
        <View className="flex-1 items-center justify-center bg-overlay/50 px-four">
          <Pressable
            accessibilityLabel="Tutup konfirmasi simpan bulk"
            accessibilityRole="button"
            className="absolute inset-0"
            onPress={() => {
              if (!menyimpan) setKonfirmasiSimpan(false);
            }}
          />

          <View
            accessibilityViewIsModal
            className="w-full max-w-md gap-three rounded-xl border border-border bg-backgroundElement p-four"
            style={gayaBayangan}
          >
            <Text className="text-subtitle font-semibold text-text">
              Simpan Hasil Bulk Insert?
            </Text>
            <Text className="text-small text-textSecondary">
              Sebanyak {jumlahDiterima} baris berstatus Diterima akan disimpan ke
              Firestore. {jumlahDitolak} baris Ditolak tidak akan dimasukkan.
            </Text>

            <View className="flex-row gap-two pt-one">
              <AppButton
                accessibilityLabel="Batal simpan bulk"
                className="flex-1"
                disabled={menyimpan}
                label="Batal"
                onPress={() => setKonfirmasiSimpan(false)}
                variant="secondary"
              />
              <AppButton
                accessibilityLabel="Konfirmasi simpan bulk"
                className="flex-1"
                disabled={menyimpan}
                label={menyimpan ? 'Menyimpan...' : 'Simpan'}
                loading={menyimpan}
                onPress={() => void konfirmasiSimpanBulk()}
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => setPesanGalatModal(null)}
        statusBarTranslucent
        transparent
        visible={pesanGalatModal !== null}
      >
        <View className="flex-1 items-center justify-center bg-overlay/50 px-four">
          <Pressable
            accessibilityLabel="Tutup popup gagal simpan bulk"
            accessibilityRole="button"
            className="absolute inset-0"
            onPress={() => setPesanGalatModal(null)}
          />

          <View
            accessibilityViewIsModal
            className="w-full max-w-md gap-three rounded-xl border border-border bg-backgroundElement p-four"
            style={gayaBayangan}
          >
            <Text className="text-subtitle font-semibold text-danger">
              Gagal Menyimpan Bulk Insert
            </Text>
            <Text className="text-small text-text">
              {pesanGalatModal}
            </Text>
            <Text className="text-caption text-textSecondary">
              Perbaiki atau tolak baris bermasalah di layar review sebelum menyimpan ulang.
            </Text>

            <View className="pt-one">
              <AppButton
                accessibilityLabel="Tutup pesan gagal bulk insert"
                fullWidth
                label="Tutup & Perbaiki"
                onPress={() => setPesanGalatModal(null)}
                variant="primary"
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => {
          setModalKodeLab(false);
          setCariKodeLab('');
        }}
        statusBarTranslucent
        transparent
        visible={modalKodeLab}
      >
        <View className="flex-1 items-center justify-center bg-overlay/50 px-four">
          <Pressable
            accessibilityLabel="Tutup daftar kode lab"
            accessibilityRole="button"
            className="absolute inset-0"
            onPress={() => {
              setModalKodeLab(false);
              setCariKodeLab('');
            }}
          />

          <View
            accessibilityViewIsModal
            className="w-full max-w-md gap-three rounded-xl border border-border bg-backgroundElement p-four"
            style={gayaBayangan}
          >
            <View className="flex-row items-center justify-between gap-two">
              <Text className="text-subtitle font-semibold text-text">
                Kode Lab Tersedia
              </Text>
              <Pressable
                accessibilityLabel="Tutup popup kode lab"
                accessibilityRole="button"
                onPress={() => {
                  setModalKodeLab(false);
                  setCariKodeLab('');
                }}
                className="min-h-touch min-w-touch items-center justify-center rounded-md px-two active:bg-backgroundSelected"
              >
                <Text className="text-small font-semibold text-textSecondary">
                  Tutup
                </Text>
              </Pressable>
            </View>

            <SearchBar
              accessibilityLabel="Cari kode atau nama lab"
              nilai={cariKodeLab}
              onUbah={setCariKodeLab}
              placeholder="Cari kode atau nama lab"
            />

            <ScrollView
              className="max-h-64"
              keyboardShouldPersistTaps="handled"
            >
              {labKodeTerfilter.length === 0 ? (
                <View className="items-center py-four">
                  <Text className="text-small text-textSecondary">
                    Tidak ada kode lab yang cocok.
                  </Text>
                </View>
              ) : (
                <View className="gap-two">
                  {labKodeTerfilter.map((lab) => (
                    <View
                      key={lab.id}
                      className="rounded-md border border-border bg-surface px-three py-two"
                    >
                      <Text className="text-body font-semibold text-text">
                        {lab.code}
                      </Text>
                      <Text className="text-caption text-textSecondary">
                        {lab.name}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
        </>
      ) : null}
    </View>
  );
}

function menyimpang(baris: BarisUmum): boolean {
  return baris.galat.length > 0;
}
