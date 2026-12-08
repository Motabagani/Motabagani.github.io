// Web only. When the phone version runs inside the iPhone frame on
// motabagani.com (an iframe), the browser reports no safe areas and draws no
// status bar. This gives the app an iPhone 18 Pro's insets and draws the status
// bar and home indicator itself, in the colour the app asked for.
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

export const IN_FRAME = Platform.OS === 'web' && typeof window !== 'undefined' && window.self !== window.top;

// iPhone 18 Pro, portrait, in points.
const INSETS = { top: 62, bottom: 34, left: 0, right: 0 };

// Inside the frame a mouse should scroll like a finger: grab and drag, with
// momentum on release. A drag never turns into a tap (react-native-web presses
// on 'click', so the click after a drag is swallowed). Scrolling stops at the
// app's edges instead of moving the page around the phone, and desktop
// scrollbars are hidden as on iOS.
function frameScroll() {
  const css = document.createElement('style');
  css.textContent = `
    * { overscroll-behavior: contain; scrollbar-width: none; }
    *::-webkit-scrollbar { display: none; }
    input, textarea { outline: none; }
    html.rq-dragging, html.rq-dragging * { user-select: none !important; cursor: grabbing !important; }
  `;
  document.head.appendChild(css);

  const canScroll = (el: HTMLElement, axis: 'x' | 'y') => {
    const st = getComputedStyle(el);
    const ov = axis === 'y' ? st.overflowY : st.overflowX;
    if (ov !== 'auto' && ov !== 'scroll') return false;
    return axis === 'y' ? el.scrollHeight > el.clientHeight + 1 : el.scrollWidth > el.clientWidth + 1;
  };
  const scroller = (from: EventTarget | null, axis: 'x' | 'y') => {
    for (let el = from as HTMLElement | null; el && el !== document.body; el = el.parentElement) {
      if (canScroll(el, axis)) return el;
    }
    return null;
  };

  let start: { x: number; y: number; target: EventTarget | null } | null = null;
  let drag: { el: HTMLElement; axis: 'x' | 'y'; from: number; last: number; t: number; v: number } | null = null;
  let glide = 0;
  let swallow = false;

  const down = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')) return;
    cancelAnimationFrame(glide);
    start = { x: e.clientX, y: e.clientY, target: e.target };
    drag = null;
  };
  const move = (e: PointerEvent) => {
    if (!start) return;
    if (!drag) {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) < 6) return;
      const axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
      const el = scroller(start.target, axis);
      if (!el) { start = null; return; }
      const pos = axis === 'y' ? start.y : start.x;
      drag = { el, axis, from: (axis === 'y' ? el.scrollTop : el.scrollLeft) + pos, last: pos, t: performance.now(), v: 0 };
      document.documentElement.classList.add('rq-dragging');
      window.getSelection()?.removeAllRanges();
    }
    const pos = drag.axis === 'y' ? e.clientY : e.clientX;
    const now = performance.now();
    const dt = Math.max(1, now - drag.t);
    drag.v = 0.8 * ((drag.last - pos) / dt) + 0.2 * drag.v;
    drag.last = pos;
    drag.t = now;
    if (drag.axis === 'y') drag.el.scrollTop = drag.from - pos;
    else drag.el.scrollLeft = drag.from - pos;
    e.preventDefault();
  };
  const up = () => {
    if (drag) {
      swallow = true;
      setTimeout(() => (swallow = false), 0);
      document.documentElement.classList.remove('rq-dragging');
      const { el, axis } = drag;
      // Momentum: px per ms, decaying like iOS's normal deceleration.
      let v = performance.now() - drag.t > 80 ? 0 : drag.v;
      let prev = performance.now();
      const step = (now: number) => {
        const dt = now - prev;
        prev = now;
        v *= Math.pow(0.998, dt);
        if (Math.abs(v) < 0.02) return;
        if (axis === 'y') el.scrollTop += v * dt;
        else el.scrollLeft += v * dt;
        glide = requestAnimationFrame(step);
      };
      glide = requestAnimationFrame(step);
    }
    start = null;
    drag = null;
  };
  const click = (e: MouseEvent) => {
    if (!swallow) return;
    swallow = false;
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointermove', move, { capture: true, passive: false });
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', up, true);
  // Let go outside the phone: end the drag there.
  document.documentElement.addEventListener('mouseleave', up);
  window.addEventListener('click', click, true);
  // A wheel or trackpad scroll inside the phone never moves the page around
  // it: when nothing under the pointer can scroll that way, it is dropped.
  window.addEventListener(
    'wheel',
    (e) => {
      cancelAnimationFrame(glide);
      const axis = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? 'y' : 'x';
      const d = axis === 'y' ? e.deltaY : e.deltaX;
      for (let el = e.target as HTMLElement | null; el && el !== document.body; el = el.parentElement) {
        if (!canScroll(el, axis)) continue;
        const pos = axis === 'y' ? el.scrollTop : el.scrollLeft;
        const max = axis === 'y' ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
        if ((d > 0 && pos < max - 1) || (d < 0 && pos > 0)) return;
      }
      e.preventDefault();
    },
    { passive: false },
  );
}
if (IN_FRAME) frameScroll();

// iOS shows a page sheet as a card below the status bar over a dimmed screen;
// a web Modal would fill the whole frame instead, under the Dynamic Island.
// Inside the frame, sheets are drawn that way; elsewhere children render as is.
export function FrameSheet({ dark, onClose, children }: { dark: boolean; onClose: () => void; children: ReactNode }) {
  if (!IN_FRAME) return <>{children}</>;
  return (
    <View style={s.sheetBack}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
      <View style={s.sheet}>
        <View style={[s.grabber, { backgroundColor: dark ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.2)' }]} />
        <SafeAreaInsetsContext.Provider value={{ ...INSETS, top: 0 }}>{children}</SafeAreaInsetsContext.Provider>
      </View>
      <DeviceChrome bar="light" home={dark ? 'light' : 'dark'} />
    </View>
  );
}

export function FrameInsets({ children }: { children: ReactNode }) {
  if (!IN_FRAME) return <>{children}</>;
  return <SafeAreaInsetsContext.Provider value={INSETS}>{children}</SafeAreaInsetsContext.Provider>;
}

const clock = () => {
  const d = new Date();
  return `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function DeviceChrome({ bar, home }: { bar: 'light' | 'dark'; home?: 'light' | 'dark' }) {
  const [time, setTime] = useState(clock);
  useEffect(() => {
    const t = setInterval(() => setTime(clock()), 10_000);
    return () => clearInterval(t);
  }, []);
  if (!IN_FRAME) return null;
  const c = bar === 'light' ? '#fff' : '#000';
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={s.status}>
        <View style={s.side}>
          <Text style={[s.time, { color: c }]}>{time}</Text>
        </View>
        <View style={s.island} />
        <View style={[s.side, s.icons]}>
          <Svg width={19} height={12} viewBox="0 0 19 12">
            <Rect x={0} y={7.5} width={3.2} height={4.5} rx={1} fill={c} />
            <Rect x={5.1} y={5.2} width={3.2} height={6.8} rx={1} fill={c} />
            <Rect x={10.2} y={2.7} width={3.2} height={9.3} rx={1} fill={c} />
            <Rect x={15.3} y={0} width={3.2} height={12} rx={1} fill={c} />
          </Svg>
          <Svg width={17} height={12} viewBox="0 0 17 12">
            <Path d="M8.5 2.4c2.4 0 4.6.9 6.3 2.5l1.2-1.2A10.6 10.6 0 0 0 8.5.7 10.6 10.6 0 0 0 1 3.7l1.2 1.2a9 9 0 0 1 6.3-2.5Z" fill={c} />
            <Path d="M8.5 5.8c1.5 0 2.9.6 3.9 1.5l1.2-1.2a7.3 7.3 0 0 0-10.2 0l1.2 1.2c1-.9 2.4-1.5 3.9-1.5Z" fill={c} />
            <Path d="M8.5 9.1c.6 0 1.1.2 1.6.6L8.5 11.3 6.9 9.7c.5-.4 1-.6 1.6-.6Z" fill={c} />
          </Svg>
          <Svg width={27} height={13} viewBox="0 0 27 13">
            <Rect x={0.5} y={0.5} width={23} height={12} rx={3.8} stroke={c} strokeOpacity={0.4} fill="none" />
            <Rect x={2} y={2} width={20} height={9} rx={2.5} fill={c} />
            <Path d="M25 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2Z" fill={c} fillOpacity={0.45} />
          </Svg>
        </View>
      </View>
      <View style={[s.home, { backgroundColor: home ? (home === 'light' ? '#fff' : '#000') : c }]} />
    </View>
  );
}

const s = StyleSheet.create({
  status: { position: 'absolute', top: 0, left: 0, right: 0, height: 54, flexDirection: 'row', alignItems: 'center', paddingTop: 6 },
  side: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icons: { flexDirection: 'row', gap: 6 },
  island: { width: 126 },
  time: { fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif', fontSize: 17, fontWeight: '600' },
  sheetBack: { flex: 1, backgroundColor: 'rgba(0,0,0,.45)' },
  sheet: { flex: 1, marginTop: INSETS.top + 10, borderTopLeftRadius: 34, borderTopRightRadius: 34, overflow: 'hidden' },
  grabber: { position: 'absolute', top: 6, left: '50%', marginLeft: -18, width: 36, height: 5, borderRadius: 3, zIndex: 1 },
  home: { position: 'absolute', bottom: 8, left: '50%', marginLeft: -70, width: 140, height: 5, borderRadius: 3 },
});
