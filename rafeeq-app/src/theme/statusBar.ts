// The status bar normally follows the theme. A screen whose top is a photo can
// ask for the style that reads on that photo instead; the root layout applies
// whichever is set. Kept outside the main provider so a scroll past the photo
// doesn't re-render the whole app.
import { useSyncExternalStore } from 'react';

type Style = 'light' | 'dark' | null;
let current: Style = null;
const subs = new Set<() => void>();

export function setStatusOverride(s: Style) {
  if (s === current) return;
  current = s;
  subs.forEach((f) => f());
}

export function useStatusOverride(): Style {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => current,
  );
}
