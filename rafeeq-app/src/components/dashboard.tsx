// The home once onboarding is done, as on the website: the journey gives way
// to a few grouped sections, each answering one thing the student opens the
// app for. Is anything waiting on me, how is my study going, where are my
// requests.
import { Icon, type IconName } from '@/components/Icon';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Group, ListRow, Section } from '@/components/list';
import { Txt, useUI } from '@/components/ui';
import { HOLDER, flowOf, gatesFor, svcById, svcWhyLocked } from '@/content/catalog';
import { PHASES } from '@/content/journey';
import { termOf } from '@/content/semester';
import { serviceById } from '@/content/services';
import { useRafeeq, type Req } from '@/theme/RafeeqProvider';
import { R, SP } from '@/theme/tokens';

// The web dashboard's default pinned services, minus the advisor inquiry,
// which has its own row further down.
const QUICK = ['reports', 'ticket', 'definition', 'compensation'];

const openService = (id: string) => {
  const s = svcById(id);
  if (s?.route?.startsWith('messages')) return router.push('/messages');
  router.push(`/service/${id}` as any);
};

export function Dashboard() {
  const { lang, colors, user, progress, requests, docs, issuing, phaseData, t } = useRafeeq();
  const { tx, isRTL } = useUI();
  if (!user?.award) return null;
  const a = user.award;
  const gates = gatesFor(progress, PHASES.length);

  const stagesOf = (r: Req) => {
    const web = svcById(r.serviceId);
    return web ? flowOf(web, r.values || {}) : ['submit'];
  };
  const isDone = (r: Req) => r.withdrawn || r.stage >= stagesOf(r).length;
  const open = requests.filter((r) => !isDone(r));
  const recent = (open.length ? open : requests).slice(0, 5);

  // What is waiting on the student: a ticket to email to Saudia, documents
  // that still need signing.
  const needs: { key: string; icon: IconName; title: string; sub?: string; go: () => void }[] = [];
  for (const r of open) {
    if (stagesOf(r)[r.stage] === 'airline')
      needs.push({
        key: r.id,
        icon: 'plane',
        title: tx('أرسل بيانات تذكرتك إلى الخطوط السعودية', 'Email your ticket details to Saudia'),
        sub: r.ticket,
        go: () => router.push(`/request/${r.id}` as any),
      });
  }
  if (!issuing && docs.some((d) => d.pending))
    needs.push({
      key: 'docs',
      icon: 'doc',
      title: tx('وثائق بانتظار التحقق', 'Documents waiting for verification'),
      go: () => router.push('/files' as any),
    });

  const quick = QUICK.map((id) => ({ web: svcById(id), app: serviceById(id) })).filter(
    (x) => x.web && x.app && !svcWhyLocked(x.web, gates),
  );

  const p3 = phaseData.p3 || {};
  const term = termOf(p3, lang);
  const issued = docs.filter((d) => !d.pending);

  return (
    <View style={{ gap: SP.xl }}>
      {needs.length > 0 && (
        <Section title={tx('يحتاج منك', 'Needs you')}>
          <Group tint={colors.amberSoft}>
            {needs.map((n) => (
              <ListRow key={n.key} icon={n.icon} iconColor={colors.amber} iconBg={colors.amberSoft} title={n.title} sub={n.sub} onPress={n.go} />
            ))}
          </Group>
        </Section>
      )}

      <Section title={tx('اختصارات', 'Shortcuts')} link={tx('كل الخدمات', 'All services')} onLink={() => router.push('/services')}>
        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: SP.sm }}>
          {quick.map(({ web, app }) => (
            <Pressable
              key={web!.id}
              onPress={() => openService(web!.id)}
              style={({ pressed }) => ({
                width: '48.5%',
                minHeight: 96,
                padding: SP.md,
                gap: SP.sm,
                justifyContent: 'space-between',
                borderRadius: R.md,
                backgroundColor: pressed ? colors.surface2 : colors.surface,
              })}>
              <View style={{ alignSelf: isRTL ? 'flex-end' : 'flex-start', width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentSoft }}>
                <Icon name={app!.icon} size={18} color={colors.accent} />
              </View>
              <Txt size="sub" weight="700" numberOfLines={2}>{web!.name[lang]}</Txt>
            </Pressable>
          ))}
        </View>
      </Section>

      <Section
        title={open.length ? tx('طلبات قيد الإجراء', 'Requests in progress') : tx('طلباتك', 'Your requests')}
        link={requests.length ? tx('كل الطلبات', 'All requests') : undefined}
        onLink={() => router.push('/requests')}>
        <Group>
          {recent.length ? (
            recent.map((r) => {
              const svc = serviceById(r.serviceId);
              const st = stagesOf(r);
              const done = isDone(r);
              const holder = !done ? HOLDER[st[Math.min(r.stage, st.length - 1)]] : null;
              const status = r.withdrawn
                ? tx('ملغى', 'Cancelled')
                : done
                  ? tx('مكتمل', 'Approved')
                  : holder
                    ? tx(`عند ${holder.ar}`, `With ${holder.en}`)
                    : tx('قيد الإجراء', 'In progress');
              return (
                <ListRow
                  key={r.id}
                  icon={svc?.icon || 'doc'}
                  title={svc?.name[lang] || r.serviceId}
                  sub={`${r.ticket}\n${status}`}
                  trailing={<Icon name={done ? 'check' : 'clock'} size={16} color={done ? colors.accent : colors.amber} />}
                  onPress={() => router.push(`/request/${r.id}` as any)}
                />
              );
            })
          ) : (
            <ListRow
              icon="inbox"
              title={tx('لا طلبات خدمات بعد', 'No service requests yet')}
              onPress={() => router.push('/services')}
            />
          )}
        </Group>
      </Section>

      <Section title={tx('دراستي', 'My study')}>
        <Group>
          <ListRow icon="cap" title={a.uni[lang]} sub={`${a.degree[lang]}${lang === 'ar' ? '، ' : ', '}${a.major[lang]}`} chevron={false} />
          <ListRow icon="route" title={tx('الخطة الدراسية', 'Study plan')} onPress={() => openService('studyplan')} />
          <ListRow
            icon="star"
            title={tx('التقارير الدراسية', 'Academic reports')}
            sub={term || undefined}
            onPress={() => openService('reports')}
          />
        </Group>
      </Section>

      <Group>
        <ListRow icon="chat" title={tx('مشرفك الدراسي', 'Your advisor')} onPress={() => router.push('/messages')} />
        <ListRow
          icon="doc"
          title={tx('مستنداتي', 'My documents')}
          sub={
            issuing > 0
              ? tx('جارٍ إصدار وثيقة…', 'Issuing a document…')
              : tx(`${issued.length} صادرة`, `${issued.length} issued`)
          }
          onPress={() => router.push('/files' as any)}
        />
      </Group>
    </View>
  );
}
