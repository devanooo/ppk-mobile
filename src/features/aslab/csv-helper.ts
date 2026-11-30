import { Platform, Share } from 'react-native';

import type { HasilAksi } from '@/lib/kelas';

/**
 * Mengunduh template CSV di Web lewat Blob URL, atau membagikan isi CSV
 * melalui Share sheet bawaan pada iOS/Android tanpa dependency tambahan.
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

    await Share.share({
      title: namaFile,
      message: isi,
    });

    return { ok: true, pesan: `Template ${namaFile} siap disimpan atau dibagikan.` };
  } catch {
    return { ok: false, pesan: 'Gagal menyiapkan template CSV.' };
  }
}

/**
 * Membuka pemilih file `.csv` di Web. Pada iOS/Android mengembalikan null
 * agar layar menawarkan tempel teks CSV atau muat contoh CSV.
 */
export function pilihFileCsvWeb(): Promise<string | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv,text/csv';

    input.onchange = () => {
      const berkas = input.files?.[0];
      if (!berkas) {
        resolve(null);
        return;
      }

      const pembaca = new FileReader();
      pembaca.onload = () => {
        resolve(typeof pembaca.result === 'string' ? pembaca.result : null);
      };
      pembaca.onerror = () => resolve(null);
      pembaca.readAsText(berkas);
    };

    input.click();
  });
}
