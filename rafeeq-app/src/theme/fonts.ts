// The web's typefaces: SF Grandezza for Latin (light 300 / medium 500 / heavy
// 800) and Mada for Arabic. React Native picks a face by family name, so a
// requested weight maps to the face the browser would pick from those three
// (CSS matching: 400-500 -> medium, 600+ -> heavy). Arabic uses Mada at every
// weight, as on the web (it ships one face).
import type { TextStyle } from 'react-native';

export const FONT_FILES = {
  'Grandezza-Light': require('@/assets/fonts/sf-grandezza.light.ttf'),
  'Grandezza-Medium': require('@/assets/fonts/sf-grandezza.medium.ttf'),
  'Grandezza-Heavy': require('@/assets/fonts/sf-grandezza.heavy.ttf'),
  Mada: require('@/assets/fonts/mada.ttf'),
};

// Text inputs can't nest runs, so they use the Latin face and let iOS fall back
// to the system Arabic font for Arabic characters.
export const inputFont = () => 'Grandezza-Medium';

export function fontFor(lang: 'ar' | 'en', weight: TextStyle['fontWeight'] = '400'): string {
  if (lang === 'ar') return 'Mada';
  const w = weight === 'bold' ? 700 : weight === 'normal' || weight == null ? 400 : Number(weight);
  if (w <= 300) return 'Grandezza-Light';
  if (w < 600) return 'Grandezza-Medium';
  return 'Grandezza-Heavy';
}
