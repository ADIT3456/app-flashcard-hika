// screens/CompanionScreen.js — preview 07-pilih-teman-belajar
import React, { useCallback, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../components/theme';
import Mascot from '../components/Mascot';
import { ScreenHeader } from '../components/ui';
import { COMPANIONS } from '../components/companions';
import { getSetting, setSetting } from '../db';

export default function CompanionScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const cardW = Math.min(width - 72, 360);
  const scrollRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [savedId, setSavedId] = useState('hika');

  useFocusEffect(useCallback(() => {
    getSetting('companion_id', 'hika').then((id) => {
      setSavedId(id || 'hika');
      const i = Math.max(0, COMPANIONS.findIndex((c) => c.id === id));
      setIndex(i);
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ x: i * (cardW + 16), animated: false });
      });
    }).catch(console.warn);
  }, [cardW]));

  const current = COMPANIONS[index];

  const goTo = (i) => {
    const next = Math.max(0, Math.min(COMPANIONS.length - 1, i));
    setIndex(next);
    scrollRef.current?.scrollTo({ x: next * (cardW + 16), animated: true });
  };

  const choose = async () => {
    await setSetting('companion_id', current.id);
    setSavedId(current.id);
    navigation.navigate('KanaPractice', { mode: 'belajar', category: 'all' });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <ScreenHeader
          title="Teman Belajar"
          onBack={() => navigation.goBack()}
          right={<Text style={styles.counter}>{index + 1} / {COMPANIONS.length}</Text>}
        />
        <Text style={styles.title}>Pilih teman belajarmu</Text>
        <Text style={styles.subtitle}>Tiap teman punya gaya belajar berbeda. Ganti kapan saja.</Text>

        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardW + 16}
          decelerationRate="fast"
          contentContainerStyle={styles.carousel}
          onMomentumScrollEnd={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / (cardW + 16));
            setIndex(Math.max(0, Math.min(COMPANIONS.length - 1, i)));
          }}
        >
          {COMPANIONS.map((c) => (
            <View key={c.id} style={[styles.card, { width: cardW, backgroundColor: c.cardBg }]}>
              <View style={styles.cardCircle} />
              <View style={styles.cardCircle2} />
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardName}>{c.name}</Text>
                  <Text style={[styles.cardTrait, { color: c.accent }]}>{c.title}</Text>
                </View>
                {savedId === c.id && (
                  <View style={styles.checkBadge}>
                    <Feather name="check" size={24} color={colors.ink} />
                  </View>
                )}
              </View>
              <Text style={styles.cardDesc}>{c.desc}</Text>
              <View style={styles.mascotWrap}>
                <Mascot size={190} variant={c.id} />
              </View>
              <View style={styles.chipRow}>
                {c.chips.map((chip) => (
                  <View key={chip.label} style={styles.chip}>
                    <Feather name={chip.icon} size={16} color={c.accent} />
                    <Text style={styles.chipText}>{chip.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={styles.dots}>
          {COMPANIONS.map((c, i) => (
            <TouchableOpacity key={c.id} onPress={() => goTo(i)} hitSlop={10} accessibilityLabel={`Teman ${c.name}`}>
              <View style={[styles.dot, i === index && styles.dotActive]} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.fitCard}>
          <View style={styles.fitIcon}>
            <Feather name="star" size={22} color={colors.blue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fitTitle}>{current.name} cocok untukmu</Text>
            <Text style={styles.fitDesc}>{current.fit}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.cta} activeOpacity={0.85} onPress={choose}>
          <Text style={styles.ctaText}>Mulai belajar dengan {current.name}</Text>
          <Feather name="arrow-right" size={21} color={colors.ink} />
        </TouchableOpacity>
        {savedId === current.id && <Text style={styles.savedNote}>{current.name} adalah teman belajarmu saat ini.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingTop: 14, paddingBottom: TAB_BAR_CLEARANCE },
  counter: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.muted },
  title: { fontSize: 27, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, paddingHorizontal: 20 },
  subtitle: { fontSize: 14, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, paddingHorizontal: 20, marginTop: 6, marginBottom: 22, lineHeight: 20 },
  carousel: { paddingHorizontal: 36, gap: 16, paddingBottom: 6 },
  card: { borderRadius: 34, padding: 24, overflow: 'hidden', ...shadow },
  cardCircle: { position: 'absolute', right: -60, top: -50, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.13)' },
  cardCircle2: { position: 'absolute', left: -70, bottom: -80, width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(255,255,255,0.10)' },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start' },
  cardName: { fontSize: 34, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white },
  cardTrait: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', marginTop: 3 },
  checkBadge: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  cardDesc: { fontSize: 14, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: 'rgba(255,255,255,0.92)', lineHeight: 21, marginTop: 14, minHeight: 63 },
  mascotWrap: { alignItems: 'center', marginVertical: 8 },
  chipRow: { flexDirection: 'row', gap: 10 },
  chip: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: 'rgba(255,255,255,0.20)', borderRadius: radius.pill, paddingVertical: 13, paddingHorizontal: 8 },
  chipText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, marginVertical: 18 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#C9D9F6' },
  dotActive: { width: 26, backgroundColor: colors.blue },
  fitCard: { flexDirection: 'row', gap: 14, backgroundColor: colors.white, borderRadius: radius.card, padding: 19, marginHorizontal: 20, marginBottom: 18, ...shadow },
  fitIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center' },
  fitTitle: { fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 4 },
  fitDesc: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, lineHeight: 19 },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: colors.yellow, borderRadius: radius.pill, paddingVertical: 18, marginHorizontal: 20, ...shadowSmall },
  ctaText: { fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  savedNote: { textAlign: 'center', fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, marginTop: 12 },
});
