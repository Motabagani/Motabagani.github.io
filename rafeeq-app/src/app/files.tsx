import { useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';

import { Btn, Card, Chip, IconBadge, Row, Txt, useUI, DetailHeader } from '@/components/ui';
import { DOC_TYPES, docTitle, ISSUERS, openDocument, type IssuedDoc } from '@/content/documents';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { SP } from '@/theme/tokens';

// Every document issued to the student. Tapping one opens the issued PDF in
// iOS Quick Look (share, print, save to Files). Every issued document carries a
// QR code that checks it on motabagani.com; one the site hasn't signed yet is
// shown as waiting, with no PDF, until the student tries again.
export default function Files() {
  const { t, lang, colors, docs, issuing, retryPending } = useRafeeq();
  const { tx } = useUI();
  const [missing, setMissing] = useState<string | null>(null);
  const list = docs.filter((d) => !d.pending).reverse();
  const pending = docs.filter((d) => d.pending);

  const open = async (d: IssuedDoc) => {
    setMissing(null);
    const ok = await openDocument(d, lang).catch(() => false);
    if (!ok) setMissing(d.ref);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <DetailHeader title={t('files.title')} />
      <ScrollView contentContainerStyle={{ padding: SP.lg, gap: SP.md, paddingBottom: SP.xxl }}>
        <Txt size="sub" muted>{t('files.sub')}</Txt>

        {pending.length > 0 && (
          <Card>
            <Row gap={SP.md} align="flex-start">
              <IconBadge icon="clock" />
              <View style={{ flex: 1, gap: 4 }}>
                <Txt size="body" weight="700">
                  {pending.length === 1
                    ? tx('وثيقة بانتظار التحقق', 'A document is waiting for verification')
                    : tx(`${pending.length} وثائق بانتظار التحقق`, `${pending.length} documents are waiting for verification`)}
                </Txt>
                <Txt size="sub" muted>
                  {issuing > 0
                    ? tx('جارٍ التوقيع على motabagani.com…', 'Signing on motabagani.com…')
                    : tx('تعذّر الوصول إلى خدمة التحقق على motabagani.com، فلم تصدر بعد. لا تصدر أي وثيقة لا يمكن التحقق منها. حاول مجددًا لاحقًا.',
                         pending.length === 1 ? 'motabagani.com couldn’t be reached to verify it, so it hasn’t been issued yet. Rafeeq doesn’t issue a document that can’t be verified. Try again later.' : 'motabagani.com couldn’t be reached to verify them, so they haven’t been issued yet. Rafeeq doesn’t issue a document that can’t be verified. Try again later.')}
                </Txt>
                {pending.map((d) => (
                  <Txt key={d.ref} size="sub" weight="600">{docTitle(d, lang)}</Txt>
                ))}
                {issuing > 0
                  ? <ActivityIndicator color={colors.accent} style={{ alignSelf: lang === 'ar' ? 'flex-end' : 'flex-start', marginTop: SP.sm }} />
                  : <Btn label={tx('حاول مجددًا', 'Try again')} variant="ghost" onPress={retryPending} style={{ marginTop: SP.sm }} />}
              </View>
            </Row>
          </Card>
        )}

        {issuing > 0 && pending.length === 0 && (
          <Card>
            <Row gap={SP.md}>
              <ActivityIndicator color={colors.accent} />
              <Txt size="sub" weight="600" style={{ flex: 1 }}>{tx('جارٍ إصدار وثيقة وتوقيعها…', 'Issuing and signing a document…')}</Txt>
            </Row>
          </Card>
        )}

        {list.length === 0 && pending.length === 0 && issuing === 0 && (
          <Card>
            <Row gap={SP.md}>
              <IconBadge icon="doc" />
              <Txt size="sub" muted style={{ flex: 1 }}>{t('files.empty')}</Txt>
            </Row>
          </Card>
        )}

        {list.map((d) => {
          const type = DOC_TYPES[d.kind];
          return (
            <Card key={d.ref} onPress={() => open(d)}>
              <Row gap={SP.md} align="flex-start">
                <IconBadge icon={type.icon} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Txt size="body" weight="700">{docTitle(d, lang)}</Txt>
                  <Txt size="sub" muted>{ISSUERS[type.issuer][lang]}{d.term ? (lang === 'ar' ? '، ' : ', ') + d.term : ''}</Txt>
                  <Txt size="cap" faint>{d.ref}</Txt>
                  <Txt size="cap" faint>{t('files.issued', { d: d.date })}</Txt>
                  <Row gap={SP.sm} style={{ marginTop: SP.xs }}>
                    <Chip label={tx('قابلة للتحقق', 'Verifiable')} tone="accent" />
                    <Txt size="sub" weight="700" color={colors.accent}>{t('files.viewpdf')}</Txt>
                  </Row>
                  {missing === d.ref && (
                    <Txt size="cap" color={colors.red} weight="600">{tx('تعذّر فتح الملف على هذا الجهاز.', 'This file couldn’t be opened on this device.')}</Txt>
                  )}
                </View>
              </Row>
            </Card>
          );
        })}

        <Txt size="cap" faint style={{ marginTop: SP.sm }}>
          {tx('تحمل كل وثيقة رمز QR يثبت، على موقع motabagani.com، أنها صدرت من رفيق ولم تُعدَّل. يجري التحقق في المتصفح ولا تُحفظ بياناتك على أي خادم.',
              'Every document carries a QR code that proves, on motabagani.com, it was issued by Rafeeq and hasn’t been altered. The check runs in the browser; your details aren’t stored on any server.')}
        </Txt>
      </ScrollView>
    </View>
  );
}
