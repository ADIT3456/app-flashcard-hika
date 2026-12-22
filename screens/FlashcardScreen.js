// screens/FlashcardScreen.js — Flashcard karakter Hiragana/Katakana (gaya preview 02)
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Pressable, ActivityIndicator, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { speakJapanese } from '../utils/speech';
import { Feather } from '@expo/vector-icons';
import { useCharacters, getProgressMap, updateBatchProgress, recordStudySession } from '../db';
import { MASTERY_CONFIG } from '../utils/mastery';
import { colors, radius, shadow, shadowSmall } from '../components/theme';
import { ProgressBar, PillButton } from '../components/ui';
import Mascot from '../components/Mascot';

export default function FlashcardScreen({ route, navigation }) {
  const type = route?.params?.type || 'hiragana';
  const mode = route?.params?.mode || 'sequential';
  const { data: cards, loading } = useCharacters(type, mode);
  const sessionStartTime = useRef(new Date().toISOString());
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);
  const [progressMap, setProgressMap] = useState({});
  const { width, height } = useWindowDimensions();
  const guideSize = Math.max(168, Math.min(232, width * 0.6, height * 0.32));

  useEffect(() => {
    getProgressMap('kana').then(setProgressMap).catch(console.warn);
  }, []);

  const cardOpacity = useRef(new Animated.Value(1)).current;

  const flip = () => {
    Animated.timing(cardOpacity, { toValue: 0, duration: 130, useNativeDriver: true }).start(() => {
      setFlipped((f) => !f);
      Animated.timing(cardOpacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    });
  };

  const resetCardFace = () => {
    cardOpacity.setValue(1);
    setFlipped(false);
  };

  const finishSession = async () => {
    if (cards && cards.length > 0) {
      await updateBatchProgress('kana', cards.map((c) => ({ itemId: c.key, isCorrect: true })));
      await recordStudySession({
        mode, module: 'kana', score: cards.length, total: cards.length,
        startedAt: sessionStartTime.current, finishedAt: new Date().toISOString(),
      });
    }
    setDone(true);
  };

  const next = () => {
    if (index >= cards.length - 1) { finishSession(); return; }
    resetCardFace();
    setIndex((i) => i + 1);
  };

  const prev = () => {
    if (index > 0) { resetCardFace(); setIndex((i) => i - 1); }
  };

  const restart = () => {
    sessionStartTime.current = new Date().toISOString();
    resetCardFace(); setIndex(0); setDone(false);
  };

  const speak = () => {
    if (cards[index]?.char) {
      speakJapanese(cards[index].char);
    }
  };

  const goHome = () => navigation.navigate('HomeMain');
  const isHiragana = type === 'hiragana';
  const sessionTitle = isHiragana ? 'Hiragana' : 'Katakana';

  if (loading || !cards || cards.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.centerWrap}>
          <ActivityIndicator size="large" color={colors.blue} />
          <Text style={styles.loadingText}>Memuat karakter…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (done) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.centerWrap}>
          <Mascot size={150} />
          <Text style={styles.doneTitle}>Sesi Selesai!</Text>
          <Text style={styles.doneSubtitle}>
            {cards.length} kartu {sessionTitle.toLowerCase()} selesai dipelajari. Kerja bagus!
          </Text>
          <PillButton label="Kembali ke Beranda" icon="home" onPress={goHome} style={styles.doneBtn} />
          <PillButton label="Ulangi Sesi" icon="rotate-ccw" variant="white" onPress={restart} style={styles.doneBtn} />
        </View>
      </SafeAreaView>
    );
  }

  const card = cards[index];
  const level = progressMap[card?.key]?.mastery || 'unlearned';
  const masteryInfo = MASTERY_CONFIG[level] || MASTERY_CONFIG.unlearned;
  const progress = ((index + 1) / cards.length) * 100;

  const cardFace = (isBack) => (
    <>
      <View style={styles.decorCircleTop} />
      <View style={styles.decorCircleBottom} />
      <View style={styles.cardTopRow}>
        <View style={styles.chip}><Text style={styles.chipText}>{sessionTitle}</Text></View>
        <TouchableOpacity style={styles.audioBtn} activeOpacity={0.85} onPress={speak} accessibilityLabel="Putar audio">
          <Feather name="volume-2" size={21} color={colors.blue} />
        </TouchableOpacity>
      </View>
      {isBack ? (
        <View style={styles.centerContent}>
          <Text style={styles.romajiText} numberOfLines={1} adjustsFontSizeToFit>{card.romaji}</Text>
          <View style={styles.charPill}><Text style={styles.charPillText}>{card.char}</Text></View>
          <Text style={styles.backHint}>{card.char} dibaca “{card.romaji}”</Text>
        </View>
      ) : (
        <View style={styles.centerContent}>
          <View style={[styles.guideBox, { width: guideSize, height: guideSize }]}>
            <View style={styles.guideLineH} />
            <View style={styles.guideLineV} />
            <Text style={[styles.japaneseChar, { fontSize: guideSize * 0.52, lineHeight: guideSize * 0.62 }]}>{card.char}</Text>
          </View>
          <Text style={styles.frontHint}>Ingat cara bacanya, lalu ketuk kartu</Text>
        </View>
      )}
      <View style={styles.cardBottomRow}>
        <View style={[styles.masteryBadge, { backgroundColor: masteryInfo.bg }]}>
          <View style={[styles.masteryDot, { backgroundColor: masteryInfo.color }]} />
          <Text style={[styles.masteryBadgeText, { color: masteryInfo.color }]}>{masteryInfo.label}</Text>
        </View>
        <View style={styles.flipHintPill}>
          <Feather name="refresh-ccw" size={13} color={colors.muted} />
          <Text style={styles.flipHint}>{isBack ? 'Ketuk untuk kembali' : 'Ketuk untuk romaji'}</Text>
        </View>
      </View>
    </>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.body}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} activeOpacity={0.85} onPress={() => navigation.goBack()} accessibilityLabel="Keluar sesi">
            <Feather name="x" size={22} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.sessionTitle}>{sessionTitle} · Flashcard</Text>
          <Text style={styles.progressText}>{index + 1} / {cards.length}</Text>
        </View>
        <ProgressBar percent={progress} color={colors.blue} height={8} />
        <Pressable style={styles.cardWrapper} onPress={flip} accessibilityLabel="Balik kartu">
          <Animated.View style={[styles.card, { opacity: cardOpacity }]}>
            {cardFace(flipped)}
          </Animated.View>
        </Pressable>
        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.prevBtn, index === 0 && styles.prevBtnDisabled]}
            onPress={prev} disabled={index === 0} activeOpacity={0.85}
            accessibilityLabel="Kartu sebelumnya"
          >
            <Feather name="arrow-left" size={21} color={index === 0 ? colors.faint : colors.ink} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.speakBtn} onPress={speak} activeOpacity={0.85}>
            <Feather name="volume-2" size={19} color={colors.blue} />
            <Text style={styles.speakLabel}>Putar Audio</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.nextBtn} onPress={next} activeOpacity={0.85}>
            <Text style={styles.nextText}>{index === cards.length - 1 ? 'Selesai' : 'Lanjut'}</Text>
            <Feather name={index === cards.length - 1 ? 'check' : 'arrow-right'} size={20} color={colors.ink} />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 },
  centerWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, paddingBottom: 40 },
  loadingText: { marginTop: 14, fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  sessionTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  progressText: { minWidth: 48, textAlign: 'right', fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  cardWrapper: { flex: 1, marginVertical: 18 },
  card: { flex: 1, backgroundColor: colors.white, borderRadius: 32, padding: 22, overflow: 'hidden', ...shadow },
  decorCircleTop: { position: 'absolute', top: -70, right: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: colors.lightBlue, opacity: 0.65 },
  decorCircleBottom: { position: 'absolute', bottom: -80, left: -70, width: 180, height: 180, borderRadius: 90, backgroundColor: colors.lightBlue, opacity: 0.5 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 1 },
  chip: { backgroundColor: colors.lightBlue, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill },
  chipText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  audioBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center' },
  centerContent: { flex: 1, alignItems: 'center', justifyContent: 'center', zIndex: 1, paddingVertical: 12 },
  guideBox: { maxWidth: '86%', borderWidth: 1.5, borderColor: colors.line, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.72)' },
  guideLineH: { position: 'absolute', left: 16, right: 16, top: '50%', height: 1, backgroundColor: colors.line },
  guideLineV: { position: 'absolute', top: 16, bottom: 16, left: '50%', width: 1, backgroundColor: colors.line },
  japaneseChar: { fontSize: 118, lineHeight: 138, fontWeight: '700', color: colors.ink, textAlign: 'center', includeFontPadding: false },
  frontHint: { marginTop: 20, fontSize: 14, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, textAlign: 'center' },
  romajiText: { fontSize: 76, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue, textAlign: 'center', includeFontPadding: false },
  charPill: { marginTop: 16, backgroundColor: colors.lightBlue, borderRadius: radius.pill, paddingHorizontal: 26, paddingVertical: 10 },
  charPillText: { fontSize: 34, fontWeight: '700', color: colors.ink, includeFontPadding: false },
  backHint: { marginTop: 18, fontSize: 15, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, textAlign: 'center' },
  cardBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, zIndex: 1 },
  masteryBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 8, paddingHorizontal: 13, borderRadius: radius.pill },
  masteryDot: { width: 8, height: 8, borderRadius: 4 },
  masteryBadgeText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  flipHintPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bg, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.pill },
  flipHint: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  btnRow: { flexDirection: 'row', gap: 11, alignItems: 'center' },
  prevBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  prevBtnDisabled: { opacity: 0.45 },
  speakBtn: { flex: 1, height: 56, borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.pill, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8, backgroundColor: colors.white },
  speakLabel: { color: colors.blue, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', fontSize: 14 },
  nextBtn: { flex: 1.15, height: 56, backgroundColor: colors.yellow, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, ...shadowSmall },
  nextText: { color: colors.ink, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', fontSize: 16 },
  doneTitle: { fontSize: 27, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginTop: 18, marginBottom: 8, textAlign: 'center' },
  doneSubtitle: { fontSize: 15, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginBottom: 30, textAlign: 'center', lineHeight: 22 },
  doneBtn: { alignSelf: 'stretch', marginBottom: 12 },
});
