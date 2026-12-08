import { Icon } from '@/components/Icon';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt, useUI, DetailHeader } from '@/components/ui';
import { inputFont } from '@/theme/fonts';
import { useRafeeq } from '@/theme/RafeeqProvider';
import { FS, R, SP } from '@/theme/tokens';

type Msg = { id: string; from: 'advisor' | 'me'; text: string };

export default function Messages() {
  const { colors } = useRafeeq();
  const { tx, isRTL } = useUI();
  const insets = useSafeAreaInsets();
  const scroller = useRef<any>(null);
  const [draft, setDraft] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: 'a0', from: 'advisor', text: tx('أهلاً بك، أنا مشرفك الدراسي. كيف أقدر أساعدك؟', "Hello, I'm your academic advisor. How can I help?") },
  ]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setMsgs((m) => [...m, { id: Math.random().toString(36).slice(2), from: 'me', text }]);
    setDraft('');
    setTimeout(() => {
      setMsgs((m) => [...m, { id: Math.random().toString(36).slice(2), from: 'advisor', text: tx('وصلتني رسالتك، سأراجعها وأعود إليك هنا في المحادثة نفسها.', "I have your message. I'll look into it and reply here in this conversation.") }]);
      scroller.current?.scrollToEnd({ animated: true });
    }, 700);
    setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 50);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <DetailHeader title={tx('مشرفي الدراسي', 'My advisor')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 56}>
        <ScrollView ref={scroller} contentContainerStyle={{ padding: SP.lg, gap: SP.sm }} onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}>
          {msgs.map((m) => {
            const mine = m.from === 'me';
            return (
              <View
                key={m.id}
                style={{
                  maxWidth: '82%',
                  alignSelf: mine ? (isRTL ? 'flex-start' : 'flex-end') : isRTL ? 'flex-end' : 'flex-start',
                  backgroundColor: mine ? colors.accent : colors.surface,
                  borderColor: colors.line,
                  borderWidth: mine ? 0 : 1,
                  borderRadius: R.md,
                  paddingHorizontal: SP.md,
                  paddingVertical: SP.sm,
                }}>
                <Txt size="sub" color={mine ? colors.onAccent : colors.ink} style={{ textAlign: isRTL ? 'right' : 'left' }}>{m.text}</Txt>
              </View>
            );
          })}
          <Txt size="cap" faint center style={{ marginTop: SP.sm }}>{tx('لا يوجد موظف حقيقي هنا، الردود محاكاة.', 'No real officer here; replies are simulated.')}</Txt>
        </ScrollView>

        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: SP.sm, padding: SP.sm, paddingBottom: insets.bottom + SP.sm, borderTopWidth: 1, borderTopColor: colors.lineSoft }}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={tx('اكتب رسالتك', 'Type your message')}
            placeholderTextColor={colors.inkFaint}
            style={{ flex: 1, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: R.pill, paddingHorizontal: SP.md, height: 46, color: colors.ink, fontSize: FS.body, fontFamily: inputFont(), textAlign: isRTL ? 'right' : 'left' }}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <Pressable onPress={send} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={isRTL ? 'back' : 'next'} size={20} color={colors.onAccent} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
