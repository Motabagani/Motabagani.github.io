import { Icon } from '@/components/Icon';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Btn, Card, IconBadge, Row, Txt, useUI, DetailHeader } from '@/components/ui';
import { HOLDER, SAUDIA_MAIL, STAGE, bankFields, displayValue, flowOf, otbOf, svcById, ticketMailBody, visibleFields, visibleFiles, webReqs, webUser, type FieldDef } from '@/content/catalog';
import { TransferChecklist } from '@/components/serviceFields';
import { serviceById } from '@/content/services';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { R, SP } from '@/theme/tokens';

export default function RequestDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lang, colors, requests, advanceRequest, phaseData, user, runTask, t, rec, record } = useRafeeq();
  const { tx } = useUI();
  const insets = useSafeAreaInsets();

  const r = requests.find((x) => x.id === id);
  if (!r) return null;
  const svc = serviceById(r.serviceId);
  if (!svc) return null;
  const web = svcById(r.serviceId);
  const values = r.values || {};
  const stages = web ? flowOf(web, values) : ['submit'];
  const done = r.stage >= stages.length;
  const rejected = done && !!r.rejected;
  const notes = r.outcome || [];
  // The transfer this request approved, while it still waits on the student.
  const myTransfer = done && !rejected && record.transfer.pending && rec.transfer?.ref === r.ticket;
  const holder = HOLDER[stages[Math.min(r.stage, stages.length - 1)]];
  // A ticket's last stage is the student's: the approved request is emailed to
  // Saudia, who issue the ticket on that thread (the web's request page).
  const atAirline = !done && stages[r.stage] === 'airline';
  const deps = (phaseData.p1?.dependents || []) as { id: number | string; name: string }[];
  const who = Array.isArray(values.who) ? values.who : [];
  const mailBody =
    atAirline && web && user
      ? ticketMailBody(
          webUser(user),
          { ref: r.ticket, values },
          (web.fields || []).find((f) => f.k === 'type')?.opts?.find((o) => o.v === values.type)?.en || '',
          deps.filter((d) => who.some((w: any) => String(w) === String(d.id) || (w && String(w.id) === String(d.id)))),
        )
      : '';
  const mailTo = 'mailto:' + SAUDIA_MAIL + '?subject=' + encodeURIComponent(r.ticket + ', ' + otbOf(r.ticket)) + '&body=' + encodeURIComponent(mailBody);

  // "What you sent": the web's request page rows, from the same catalogue.
  const ctx = { dependents: phaseData.p1?.dependents || [], reqs: webReqs(requests) };
  const rows: [FieldDef, string][] = web
    ? visibleFields(web, values)
        .filter((f) => !['sec', 'info', 'calc', 'note'].includes(f.type))
        .flatMap((f): [FieldDef, string][] =>
          f.type === 'bank'
            ? bankFields(values.country).map((b) => [
                { k: b.k, type: 'text', label: b.label } as FieldDef,
                b.kind === 'select' ? (b.opts || []).find((o) => o.v === values[b.k])?.[lang] || '' : String(values[b.k] || ''),
              ])
            : [[f, displayValue(f, values, lang, ctx)]],
        )
        .filter(([, v]) => v)
    : [];
  const files = r.files || {};
  const atts = web
    ? [
        ...visibleFiles(web, values).filter((f) => files[f.k]).map((f) => f.label[lang]),
        ...(Array.isArray(files.more) ? files.more.map(() => tx('مستند إضافي', 'Additional document')) : []),
      ]
    : [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <DetailHeader title={svc.name[lang]} />
      <ScrollView contentContainerStyle={{ padding: SP.lg, paddingBottom: insets.bottom + SP.xxl, gap: SP.lg }}>
        <Card>
          <Row gap={SP.md} align="flex-start">
            <IconBadge icon={svc.icon} size={48} filled={done} />
            <View style={{ flex: 1, gap: 3 }}>
              <Txt size="body" weight="700">{svc.name[lang]}</Txt>
              <Txt size="cap" faint>{r.ticket}</Txt>
              <Txt size="cap" faint>{new Date(r.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')}</Txt>
              <Txt size="cap" weight="700" color={rejected ? colors.red : done ? colors.accent : colors.amber}>{rejected ? tx('مرفوض', 'Rejected') : done ? tx('مكتمل', 'Approved') : tx('قيد المعالجة', 'In progress')}</Txt>
            </View>
          </Row>
        </Card>

        <View>
          <Txt size="h2" weight="700" style={{ marginBottom: SP.md }}>{tx('مسار الطلب', 'Request progress')}</Txt>
          {stages.map((k, i) => {
            const state = i < r.stage ? 'done' : i === r.stage ? 'current' : 'pending';
            const last = i === stages.length - 1;
            return (
              <Row key={k} gap={SP.md} align="flex-start">
                <View style={{ alignItems: 'center' }}>
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: state === 'pending' ? colors.lineSoft : colors.accent,
                      borderWidth: state === 'current' ? 3 : 0,
                      borderColor: colors.accentSoft,
                    }}>
                    {state === 'done' ? <Icon name="check" size={16} color={colors.onAccent} /> : <Txt size="cap" weight="800" color={state === 'pending' ? colors.inkFaint : colors.onAccent}>{i + 1}</Txt>}
                  </View>
                  {!last && <View style={{ width: 2, height: 34, backgroundColor: i < r.stage ? colors.accent : colors.lineSoft }} />}
                </View>
                <View style={{ flex: 1, paddingTop: 4 }}>
                  <Txt size="body" weight={state === 'current' ? '700' : '500'} color={state === 'pending' ? colors.inkFaint : colors.ink}>{STAGE[k]?.[lang] ?? k}</Txt>
                  {state === 'current' && <Txt size="cap" color={colors.amber} weight="600">{tx('الآن', 'Now')}</Txt>}
                </View>
              </Row>
            );
          })}
        </View>

        {notes.length > 0 && (
          <Card style={{ gap: SP.md }}>
            <Txt size="sub" weight="800">{rejected ? tx('سبب الرفض', 'Why it was rejected') : tx('ما الذي تغيّر في ملفك', 'What changed on your record')}</Txt>
            {notes.map((o, i) => (
              <Row key={i} gap={SP.sm} align="flex-start">
                <Icon name={rejected ? 'x' : 'check'} size={15} color={rejected ? colors.red : colors.accent} />
                <Txt size="sub" style={{ flex: 1 }}>{o[lang]}</Txt>
              </Row>
            ))}
          </Card>
        )}

        {myTransfer && (
          <Card style={{ gap: SP.md }}>
            <Txt size="sub" weight="800">{tx('خطوات انتقالك', 'Your transfer steps')}</Txt>
            <TransferChecklist transfer={record.transfer} onOpen={(path) => router.push(`/service/${path.replace(/^services\//, '')}` as any)} />
          </Card>
        )}

        {atAirline && (
          <Card style={{ gap: SP.md }}>
            <Row gap={SP.sm} align="flex-start">
              <Icon name="plane" size={16} color={colors.accent} />
              <Txt size="sub" style={{ flex: 1 }}>
                {tx(
                  `اعتُمدت تذكرتك وصدر أمر الإركاب ${otbOf(r.ticket)}. الخطوة الأخيرة عندك: أرسل بياناتها بالبريد إلى الخطوط السعودية لتُصدر التذكرة.`,
                  `Your ticket is approved and boarding order ${otbOf(r.ticket)} is issued. The last step is yours: email the details to Saudia so they issue the ticket.`,
                )}
              </Txt>
            </Row>
            <View style={{ gap: 2 }}>
              <Txt size="sub" weight="800">{tx('أرسل هذه البيانات إلى الخطوط السعودية', 'Email this to Saudia')}</Txt>
              <Txt size="cap" muted>{tx(`بعد صدور رقم OTB، أرسل بريدًا إلى ${SAUDIA_MAIL} يتضمن التالي:`, `With your OTB issued, email ${SAUDIA_MAIL} including the following:`)}</Txt>
            </View>
            <View style={{ backgroundColor: colors.surface2, borderRadius: R.sm, padding: SP.md, direction: 'ltr' }}>
              <Txt size="cap" style={{ fontFamily: 'Menlo', textAlign: 'left', writingDirection: 'ltr' }}>{mailBody}</Txt>
            </View>
            <Row gap={SP.sm}>
              <View style={{ flex: 1 }}>
                <Btn label={tx('مشاركة النص', 'Share text')} icon="doc" variant="ghost" onPress={() => Share.share({ message: mailBody })} />
              </View>
              <View style={{ flex: 1 }}>
                <Btn label={tx('فتح البريد', 'Open email')} icon="plane" variant="ghost" onPress={() => Linking.openURL(mailTo)} />
              </View>
            </Row>
            <View style={{ gap: SP.xs }}>
              {[
                tx('أرفق صورة واضحة من جواز سفرك (وجوازات المرافقين إن وُجدوا).', "Attach a clear copy of your passport (and your dependents' passports, if any)."),
                tx('أرسل من بريدك المسجّل، واحتفظ برقم OTB في سطر الموضوع.', 'Send from your registered email, and keep the OTB number in the subject line.'),
                tx('تابع البريد، تصدر السعودية التذكرة عبر نفس المحادثة.', 'Follow up on the same email thread. Saudia issues the ticket there.'),
              ].map((line) => (
                <Row key={line} gap={SP.sm} align="flex-start">
                  <Txt size="cap" muted>{'\u2022'}</Txt>
                  <Txt size="cap" muted style={{ flex: 1 }}>{line}</Txt>
                </Row>
              ))}
            </View>
            <Btn label={tx('أرسلتُ البريد', "I've sent the email")} icon="check" onPress={() => runTask(t('busy.review'), () => advanceRequest(r.id), 800)} />
          </Card>
        )}

        {!done && !atAirline && holder && (
          <Row gap={SP.sm} align="flex-start">
            <Icon name="clock" size={16} color={colors.inkSoft} />
            <Txt size="sub" muted style={{ flex: 1 }}>
              {tx('الآن عند ', 'Now with ')}
              <Txt size="sub" weight="700">{holder[lang]}</Txt>
              {tx('. لا يلزمك شيء حاليًا.', '. Nothing is needed from you right now.')}
            </Txt>
          </Row>
        )}

        {(rows.length > 0 || atts.length > 0) && (
          <Card style={{ gap: SP.md }}>
            <Txt size="sub" weight="800">{tx('ما أرسلتَه', 'What you sent')}</Txt>
            {rows.map(([f, val]) => (
              <View key={f.k} style={{ gap: 2 }}>
                <Txt size="cap" faint>{f.label[lang]}</Txt>
                <Txt size="sub" weight="600">{val}</Txt>
              </View>
            ))}
            {atts.length > 0 && (
              <View style={{ gap: 6 }}>
                <Txt size="cap" faint>{tx('المرفقات', 'Attachments')}</Txt>
                {atts.map((a, i) => (
                  <Row key={i} gap={SP.xs}>
                    <Icon name="paperclip" size={14} color={colors.inkSoft} />
                    <Txt size="sub" style={{ flex: 1 }}>{a}</Txt>
                  </Row>
                ))}
              </View>
            )}
          </Card>
        )}

        {rejected ? (
          <Row gap={SP.sm} justify="center">
            <Icon name="x" size={20} color={colors.red} />
            <Txt size="sub" color={colors.red} weight="700">{tx('رُفض هذا الطلب', 'This request was rejected')}</Txt>
          </Row>
        ) : done ? (
          <Row gap={SP.sm} justify="center">
            <Icon name="check" size={20} color={colors.accent} />
            <Txt size="sub" color={colors.accent} weight="700">{tx('اكتمل هذا الطلب', 'This request is complete')}</Txt>
          </Row>
        ) : atAirline ? null : (
          <Btn label={tx('محاكاة الخطوة التالية', 'Simulate next step')} icon="next" variant="ghost" onPress={() => runTask(t('busy.review'), () => advanceRequest(r.id), 800)} />
        )}
      </ScrollView>
    </View>
  );
}
