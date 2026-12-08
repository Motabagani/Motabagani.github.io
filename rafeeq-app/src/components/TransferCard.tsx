// An approved transfer that hasn't settled yet (the web's Home "rq-xfer"):
// both universities side by side, and the steps still to do, each with the
// service that does it. The student stays at the current university until
// the required steps are done; then the new one becomes current on its own.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { TransferChecklist } from '@/components/serviceFields';
import { Card, Row, Txt, useUI } from '@/components/ui';
import { campusFocus, campusOf } from '@/content/campus';
import { count, numText } from '@/content/catalog';
import type { StudyStage } from '@/content/record';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { R, SP } from '@/theme/tokens';

// "services/reports" → the Reports service.
const open = (path: string) => {
  const id = path.replace(/^services\//, '');
  if (id) router.push(`/service/${id}` as any);
};

export function TransferCard() {
  const { record, lang } = useRafeeq();
  const { tx, colors } = useUI();
  const x = record.transfer;
  if (!x.pending || !x.from || !x.to) return null;
  const ar = lang === 'ar';
  return (
    <Card style={{ gap: SP.md }}>
      <Row gap={SP.sm}>
        <Icon name="swap" size={17} color={colors.accent} />
        <Txt size="body" weight="800" style={{ flex: 1 }}>{tx('انتقال جامعي معتمد', 'Approved transfer')}</Txt>
        <Txt size="cap" weight="700" color={colors.amber}>
          {ar ? `أُنجز ${numText(String(x.done || 0), 'ar')} من ${count(x.total || 0, 'step', 'ar', { obl: true })}` : `${x.done} of ${count(x.total || 0, 'step', 'en')} done`}
        </Txt>
      </Row>
      <Row gap={SP.sm} align="stretch">
        <UniTile stage={x.from} tag={tx('الحالية', 'Current')} />
        <View style={{ justifyContent: 'center' }}>
          <View style={{ transform: [{ scaleX: ar ? -1 : 1 }] }}>
            <Icon name="next" size={18} color={colors.inkSoft} />
          </View>
        </View>
        <UniTile stage={x.to} tag={tx('القادمة', 'Upcoming')} next />
      </Row>
      <TransferChecklist transfer={x} onOpen={open} />
    </Card>
  );
}

// A university on its campus photo, with whether it's where you are or where you're going.
function UniTile({ stage, tag, next }: { stage: StudyStage; tag: string; next?: boolean }) {
  const { lang } = useRafeeq();
  const { colors } = useUI();
  return (
    <View style={{ flex: 1, minHeight: 92, borderRadius: R.sm, overflow: 'hidden', borderWidth: next ? 2 : 0, borderColor: colors.accent }}>
      <Image source={campusOf(stage.uni.en)} contentFit="cover" contentPosition={campusFocus(stage.uni.en)} style={StyleSheet.absoluteFill} transition={150} />
      <LinearGradient colors={['rgba(0,0,0,0.15)', 'rgba(0,0,0,0.72)']} style={StyleSheet.absoluteFill} />
      <View style={{ flex: 1, padding: SP.sm, justifyContent: 'space-between', gap: SP.xs }}>
        <Txt size="cap" weight="700" color={next ? '#7FE3C9' : 'rgba(255,255,255,0.82)'}>{tag}</Txt>
        <Txt size="sub" weight="700" color="#fff" numberOfLines={3}>{stage.uni[lang]}</Txt>
      </View>
    </View>
  );
}
