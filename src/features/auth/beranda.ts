import type { Href } from 'expo-router';

import type { Peran } from '@/types';

export function berandaUntuk(peran: Peran): Href {
  switch (peran) {
    case 'aslab':
      return '/(aslab)/dashboard' as Href;
    case 'asprak':
      return '/(asisten)/jadwal' as Href;
    case 'praktikan':
      return '/(praktikan)/jadwal' as Href;
  }
}
