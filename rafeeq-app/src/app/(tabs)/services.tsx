import { Icon } from '@/components/Icon';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, IconBadge, Row, Txt, useDirIcon, useUI } from '@/components/ui';
import { gatesFor, svcById, svcWhyLocked } from '@/content/catalog';
import { PHASES } from '@/content/journey';
import { GROUPS, SERVICES, type Service } from '@/content/services';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { inputFont } from '@/theme/fonts';
import { FS, R, SP } from '@/theme/tokens';

export default function Services() {
  const { colors, lang, isRTL, tx } = useUI();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');

  const groups = useMemo(() => {
    const query = q.trim().toLowerCase();
    return GROUPS.map((g) => ({
      ...g,
      items: SERVICES.filter(
        (s) => s.group === g.key && (!query || s.name.en.toLowerCase().includes(query) || s.name.ar.includes(q.trim()) || s.desc.en.toLowerCase().includes(query)),
      ),
    })).filter((g) => g.items.length > 0);
  }, [q]);

  const open = (s: Service) => {
    if (s.route && s.route.startsWith('messages')) return router.push('/messages');
    router.push(`/service/${s.id}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + SP.md, paddingBottom: SP.xxl }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: SP.lg }}>
          <Txt size="title" weight="800">{tx('الخدمات', 'Services')}</Txt>
          <Txt size="sub" faint style={{ marginTop: 3, marginBottom: SP.md }}>{tx('كل طلب يمكنك تقديمه بعد ترشيحك.', 'Every request you can file once nominated.')}</Txt>
          <Row gap={SP.sm} style={{ backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: R.pill, paddingHorizontal: SP.md, height: 46 }}>
            <Icon name="search" size={18} color={colors.inkFaint} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder={tx('ابحث عن خدمة', 'Search services')}
              placeholderTextColor={colors.inkFaint}
              style={{ flex: 1, color: colors.ink, fontSize: FS.body, fontFamily: inputFont(), textAlign: isRTL ? 'right' : 'left' }}
            />
          </Row>
        </View>

        {groups.map((g) => (
          <View key={g.key} style={{ marginTop: SP.lg }}>
            <Row gap={SP.sm} style={{ paddingHorizontal: SP.lg, marginBottom: SP.sm }}>
              <Icon name={g.icon} size={16} color={colors.accent} />
              <Txt size="sub" weight="700" muted>{g.name[lang]}</Txt>
            </Row>
            <View style={{ paddingHorizontal: SP.lg, gap: SP.sm }}>
              {g.items.map((s) => (
                <ServiceRow key={s.id} s={s} onPress={() => open(s)} />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function ServiceRow({ s, onPress }: { s: Service; onPress: () => void }) {
  const { colors, lang } = useUI();
  const { progress } = useRafeeq();
  const dir = useDirIcon();
  const web = svcById(s.id);
  const lock = web ? svcWhyLocked(web, gatesFor(progress, PHASES.length)) : null;
  return (
    <Card onPress={onPress} style={{ padding: SP.sm }}>
      <Row gap={SP.md}>
        <IconBadge icon={s.icon} size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <Row gap={SP.xs}>
            <Txt size="sub" weight="700" style={{ flexShrink: 1 }} numberOfLines={1}>{s.name[lang]}</Txt>
            {s.danger && <Icon name="alert" size={14} color={colors.red} />}
          </Row>
          {lock ? (
            <Row gap={4}>
              <Icon name="lock" size={12} color={colors.inkFaint} />
              <Txt size="cap" faint numberOfLines={1} style={{ flexShrink: 1 }}>{lock[lang]}</Txt>
            </Row>
          ) : (
            <Txt size="cap" faint numberOfLines={1}>{s.desc[lang]}</Txt>
          )}
        </View>
        <Icon name={dir.chevronNext} size={18} color={colors.inkFaint} />
      </Row>
    </Card>
  );
}
