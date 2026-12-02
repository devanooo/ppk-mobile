import { useEffect, useState } from 'react';

/** Mengembalikan waktu saat ini dan memperbaruinya secara berkala agar status tombol tetap akurat. */
export function useWaktuSekarang(intervalMs: number = 15_000): Date {
  const [sekarang, setSekarang] = useState(() => new Date());

  useEffect(() => {
    const pengatur = setInterval(() => {
      setSekarang(new Date());
    }, intervalMs);

    return () => clearInterval(pengatur);
  }, [intervalMs]);

  return sekarang;
}
