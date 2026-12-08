// Grouped lists, the way iOS settings and wallet screens lay things out: a
// rounded group on the surface colour, rows divided by hairlines, a short
// section title above. Used by the home screen and the dashboard.
import { Icon, type IconName } from '@/components/Icon';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Row, Txt, useDirIcon, useUI } from '@/components/ui';
import { R, SP } from '@/theme/tokens';

export function Section({ title, link, onLink, children }: { title?: string; link?: string; onLink?: () => void; children: React.ReactNode }) {
  const { colors } = useUI();
  return (
    <View style={{ gap: SP.sm }}>
      {title ? (
        <Row justify="space-between" style={{ paddingHorizontal: 4 }}>
          <Txt size="body" weight="700" style={{ flex: 1 }}>{title}</Txt>
          {link && onLink ? (
            <Pressable onPress={onLink} hitSlop={10}>
              <Txt size="sub" weight="700" color={colors.accent}>{link}</Txt>
            </Pressable>
          ) : null}
        </Row>
      ) : null}
      {children}
    </View>
  );
}

export function Group({ children, tint }: { children: React.ReactNode; tint?: string }) {
  const { colors, isRTL } = useUI();
  const rows = React.Children.toArray(children).filter(Boolean);
  // The divider starts after the icon tile, on whichever side the icons sit.
  const inset = isRTL ? { marginRight: 60 } : { marginLeft: 60 };
  return (
    <View style={{ backgroundColor: tint || colors.surface, borderRadius: R.md, overflow: 'hidden' }}>
      {rows.map((row, i) => (
        <View key={i}>
          {i > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line, ...inset }} />}
          {row}
        </View>
      ))}
    </View>
  );
}

// One row: a tinted icon tile, a title with an optional line under it, and a
// trailing status icon or chevron.
export function ListRow({
  icon,
  iconColor,
  iconBg,
  title,
  sub,
  trailing,
  chevron = true,
  onPress,
  dim,
}: {
  icon: IconName;
  iconColor?: string;
  iconBg?: string;
  title: string;
  sub?: string;
  trailing?: React.ReactNode;
  chevron?: boolean;
  onPress?: () => void;
  dim?: boolean;
}) {
  const { colors } = useUI();
  const dir = useDirIcon();
  const body = (
    <Row gap={SP.md} style={{ paddingHorizontal: SP.md, paddingVertical: 12, minHeight: 58, opacity: dim ? 0.55 : 1 }}>
      <View style={{ width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: iconBg || colors.accentSoft }}>
        <Icon name={icon} size={17} color={iconColor || colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt size="sub" weight="700">{title}</Txt>
        {sub ? <Txt size="cap" muted>{sub}</Txt> : null}
      </View>
      {trailing}
      {chevron && <Icon name={dir.chevronNext} size={14} color={colors.inkFaint} />}
    </Row>
  );
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ backgroundColor: pressed ? colors.lineSoft : 'transparent' })}>
      {body}
    </Pressable>
  );
}
