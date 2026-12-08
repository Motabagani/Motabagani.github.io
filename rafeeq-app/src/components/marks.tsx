// Flag and university-mark images, as the web shows them in its chips. Both
// hide themselves if the image can't load (offline, unknown code) rather than
// leaving a broken box.
import { Image } from 'expo-image';
import { useState } from 'react';

import { useRafeeq } from '@/theme/RafeeqProvider';
import { countryCodeOf, flagUri, uniLogo } from '@/content/campus';
import type { Award } from '@/content/award';

export function Flag({ code, height = 14 }: { code?: string; height?: number }) {
  const [bad, setBad] = useState(false);
  const src = flagUri(code);
  if (!src || bad) return null;
  return <Image source={src} onError={() => setBad(true)} style={{ height, width: Math.round(height * 1.5), borderRadius: 2 }} contentFit="cover" />;
}

// The study country's flag for an award, including awards saved before the
// country code was stored.
export function AwardFlag({ award, height }: { award: Award; height?: number }) {
  return <Flag code={award.code || countryCodeOf(award.uni.en)} height={height} />;
}

export function UniMark({ uni, size = 22 }: { uni: { en: string; ar: string }; size?: number }) {
  const [bad, setBad] = useState(false);
  const { scheme } = useRafeeq();
  const logo = uniLogo(uni);
  // White wordmarks go black in light mode (web: filter brightness(0)); NYU's
  // purple square keeps its colour.
  const tint = scheme === 'light' && logo?.local && !/new york|nyu/i.test(uni.en) ? '#000' : undefined;
  if (!logo || bad) return null;
  // Local white wordmarks are wide; favicons are square and get a soft tile so
  // dark marks stay legible on the photo.
  return logo.local ? (
    <Image source={logo.src} tintColor={tint} onError={() => setBad(true)} style={/new york|nyu/i.test(uni.en) ? { height: size, width: size, borderRadius: 4 } : { height: size, width: size * 1.6 }} contentFit="contain" />
  ) : (
    <Image source={logo.src} onError={() => setBad(true)} style={{ height: size, width: size, borderRadius: 5, backgroundColor: '#fff' }} contentFit="contain" />
  );
}
