import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, IconBadge, Row, Txt, useDirIcon, useUI } from '@/components/ui';
import { STAGE, flowOf, svcById } from '@/content/catalog';
import { PHASES, type Phase } from '@/content/journey';
import { serviceById } from '@/content/services';
import { useRafeeq, type Req } from '@/theme/RafeeqProvider';
import { SP } from '@/theme/tokens';
import { Icon } from '@/components/Icon';

export default function Requests() {
  const { colors, requests, phaseStatus, phaseRefs } = useRafeeq();
  const { tx } = useUI();
  const insets = useSafeAreaInsets();
  // Onboarding phases are requests too, as on the website: listed once they
  // are submitted, after the service requests.
  const phases = PHASES.filter((p) => phaseStatus[p.id] === 'submitted' || phaseStatus[p.id] === 'approved');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + SP.md, paddingBottom: SP.xxl, paddingHorizontal: SP.lg }} showsVerticalScrollIndicator={false}>
        <Txt size="title" weight="800">{tx('طلباتي', 'My requests')}</Txt>
        <Txt size="sub" faint style={{ marginTop: 3, marginBottom: SP.lg }}>{tx('تابِع حالة كل طلب قدّمته.', 'Track the status of everything you have filed.')}</Txt>

        {requests.length === 0 && phases.length === 0 ? (
          <View style={{ alignItems: 'center', gap: SP.md, paddingVertical: SP.xxl }}>
            <View style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="inbox" size={30} color={colors.accent} />
            </View>
            <Txt size="body" muted center>{tx('لا توجد طلبات بعد. قدّم خدمة من تبويب الخدمات.', 'No requests yet. File one from the Services tab.')}</Txt>
          </View>
        ) : (
          <View style={{ gap: SP.md }}>
            {requests.map((r) => (
              <RequestRow key={r.id} r={r} onPress={() => router.push(`/request/${r.id}`)} />
            ))}
            {phases.map((p) => (
              <PhaseRow key={p.id} p={p} refNo={phaseRefs[p.id]} done={phaseStatus[p.id] === 'approved'} />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function RequestRow({ r, onPress }: { r: Req; onPress: () => void }) {
  const { colors, lang, tx } = useUI();
  const dir = useDirIcon();
  const svc = serviceById(r.serviceId);
  if (!svc) return null;
  const web = svcById(r.serviceId);
  const stages = web ? flowOf(web, r.values || {}) : [];
  const done = r.stage >= stages.length;
  const stageLabel = stages.length ? STAGE[stages[Math.min(r.stage, stages.length - 1)]]?.[lang] : tx('مُرسل', 'Filed');

  return (
    <Card onPress={onPress}>
      <Row gap={SP.md} align="flex-start">
        <IconBadge icon={svc.icon} size={44} filled={done} />
        <View style={{ flex: 1, gap: 3 }}>
          <Row gap={SP.sm}>
            <Txt size="body" weight="700" style={{ flex: 1 }}>{svc.name[lang]}</Txt>
            <Icon name={dir.chevronNext} size={16} color={colors.inkFaint} />
          </Row>
          <Txt size="cap" faint>{r.ticket}</Txt>
          <Txt size="cap" weight="700" color={done && r.rejected ? colors.red : done ? colors.accent : colors.amber}>
            {done && r.rejected
              ? tx('مرفوض', 'Rejected')
              : done
              ? tx('مكتمل', 'Approved')
              : tx(`المرحلة ${Math.min(r.stage + 1, stages.length)} من ${stages.length}: ${stageLabel}`, `Stage ${Math.min(r.stage + 1, stages.length)} of ${stages.length}: ${stageLabel}`)}
          </Txt>
        </View>
      </Row>
    </Card>
  );
}

function PhaseRow({ p, refNo, done }: { p: Phase; refNo?: string; done: boolean }) {
  const { t } = useRafeeq();
  const { colors } = useUI();
  const dir = useDirIcon();
  return (
    <Card onPress={() => router.push(`/phase/${p.id}`)}>
      <Row gap={SP.md} align="flex-start">
        <IconBadge icon={p.icon} size={44} filled={done} />
        <View style={{ flex: 1, gap: 3 }}>
          <Row gap={SP.sm}>
            <Txt size="body" weight="700" style={{ flex: 1 }}>{t(p.nameKey)}</Txt>
            <Icon name={dir.chevronNext} size={16} color={colors.inkFaint} />
          </Row>
          {refNo ? <Txt size="cap" faint>{refNo}</Txt> : null}
          <Txt size="cap" weight="700" color={done ? colors.accent : colors.amber}>
            {done ? t('phase.status.approved') : t('phase.status.submitted')}
          </Txt>
        </View>
      </Row>
    </Card>
  );
}
