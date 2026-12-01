import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import type { HasilAksi } from '@/lib/kelas';

/**
 * Mengunduh file `.csv` di Web lewat Blob URL, atau membuat file `.csv`
 * di cache perangkat lalu membagikannya via Share sheet pada iOS/Android.
 */
export async function unduhTemplateCsv(
  namaFile: string,
  isi: string,
): Promise<HasilAksi> {
  try {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([isi], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const tautan = document.createElement('a');
      tautan.href = url;
      tautan.download = namaFile;
      document.body.appendChild(tautan);
      tautan.click();
      document.body.removeChild(tautan);
      URL.revokeObjectURL(url);

      return { ok: true, pesan: `Template ${namaFile} berhasil diunduh.` };
    }

    const berkas = new File(Paths.cache, namaFile);
    berkas.write(isi);

    const bisaShare = await Sharing.isAvailableAsync();
    if (!bisaShare) {
      return {
        ok: false,
        pesan: 'Fitur bagikan file tidak tersedia di perangkat ini.',
      };
    }

    await Sharing.shareAsync(berkas.uri, {
      mimeType: 'text/csv',
      dialogTitle: namaFile,
      UTI: 'public.comma-separated-values-text',
    });

    return {
      ok: true,
      pesan: `File ${namaFile} siap disimpan atau dibagikan.`,
    };
  } catch {
    return { ok: false, pesan: 'Gagal menyiapkan file template CSV.' };
  }
}

export type HasilPilihCsv =
  | { ok: true; teks: string; namaFile: string }
  | { ok: false; pesan?: string };

/**
 * Membuka pemilih dokumen `.csv` lintas platform (Web, iOS, Android)
 * dan membaca isi teksnya.
 */
export async function pilihFileCsv(): Promise<HasilPilihCsv> {
  try {
    const hasil = await DocumentPicker.getDocumentAsync({
      type: [
        'text/csv',
        'text/comma-separated-values',
        'application/csv',
        'text/plain',
        '*/*',
      ],
      copyToCacheDirectory: true,
    });

    if (hasil.canceled || !hasil.assets?.[0]) {
      return { ok: false };
    }

    const aset = hasil.assets[0];

    if (Platform.OS === 'web') {
      if (aset.file) {
        const teks = await aset.file.text();
        return { ok: true, teks, namaFile: aset.name };
      }
      const respons = await fetch(aset.uri);
      const teks = await respons.text();
      return { ok: true, teks, namaFile: aset.name };
    }

    const berkas = new File(aset.uri);
    const teks = await berkas.text();
    return { ok: true, teks, namaFile: aset.name };
  } catch {
    return { ok: false, pesan: 'Gagal membaca file CSV yang dipilih.' };
  }
}
