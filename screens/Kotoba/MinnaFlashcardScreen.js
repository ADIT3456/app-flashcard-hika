// screens/Kotoba/MinnaFlashcardScreen.js
// Latihan Flashcard Kosakata Minna no Nihongo dengan Sinkronisasi SQLite Lokal
// Tampilan mengikuti flashcard Kana (preview 02)
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Pressable, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { speakJapanese, stopSpeaking } from '../../utils/speech';
import { Feather } from '@expo/vector-icons';
import { getVocabItems, getProgressMap, updateBatchProgress, recordStudySession } from '../../db';
import { MASTERY_CONFIG } from '../../utils/mastery';
import { colors, radius, shadow, shadowSmall } from '../../components/theme';
import { ProgressBar, PillButton } from '../../components/ui';
import Mascot from '../../components/Mascot';

export default function MinnaFlashcardScreen({ route, navigation }) {
  const unitId = route?.params?.unitId;
  const bab = route?.params?.bab || 'Bab';
  const title = route?.params?.title || 'Flashcard Kosakata';
  const mode = route?.params?.mode || 'sequential';

  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [progressMap, setProgressMap] = useState({});
  const [sessionResults, setSessionResults] = useState([]); // [{ id, isCorrect }]
  const [isFinished, setIsFinished] = useState(false);
  const [loading, setLoading] = useState(true);

  const sessionStartTime = useRef(new Date().toISOString());
  const cardOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [items, pMap] = await Promise.all([
          getVocabItems(unitId, mode),
          getProgressMap('vocab'),
        ]);
        if (active) {
          setCards(items);
          setProgressMap(pMap || {});
          setLoading(false);
        }
      } catch (err) {
        console.warn('Error loading flashcard items:', err);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [unitId, mode]);

  const flip = () => {
    Animated.timing(cardOpacity, { toValue: 0, duration: 130, useNativeDriver: true }).start(() => {
      setFlipped((f) => !f);
      Animated.timing(cardOpacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    });
  };

  const playAudio = (text) => {
    stopSpeaking();
    speakJapanese(text);
  };

  const handleVote = async (isCorrect) => {
    const current = cards[currentIndex];
    const newResults = [
      ...sessionResults,
      { itemId: current.key, isCorrect },
    ];
    setSessionResults(newResults);

    if (currentIndex >= cards.length - 1) {
      await updateBatchProgress('vocab', newResults);
      await recordStudySession({
        mode: `flashcard_${mode}`,
        module: 'vocab',
        score: newResults.filter((r) => r.isCorrect).length,
        total: cards.length,
        startedAt: sessionStartTime.current,
        finishedAt: new Date().toISOString(),
      });
      setIsFinished(true);
    } else {
      cardOpacity.setValue(1);
      setFlipped(false);
      setCurrentIndex((i) => i + 1);
    }
  };

  if (loading || !cards || cards.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.blue} />
          <Text style={styles.loadingText}>Memuat kartu belajar…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isFinished) {
    const correctCount = sessionResults.filter((r) => r.isCorrect).length;
    const totalCount = cards.length;
    const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
    const wrongCount = totalCount - correctCount;

    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.resultContainer}>
          <Mascot size={140} />
          <Text style={styles.resultTitle}>Sesi {bab} Selesai!</Text>
          <Text style={styles.resultSubtitle} numberOfLines={2}>{title}</Text>

          <View style={styles.scoreCard}>
            <Text style={styles.scoreNumber}>{correctCount} / {totalCount}</Text>
            <Text style={styles.scoreAccuracy}>Tingkat Penguasaan: {accuracy}%</Text>
            <View style={styles.doneStatsRow}>
              <View style={[styles.doneStatBox, { backgroundColor: colors.mint }]}>
                <Feather name="check-circle" size={20} color={colors.greenDark} />
                <Text style={[styles.doneStatNum, { color: colors.greenDark }]}>{correctCount}</Text>
                <Text style={styles.doneStatLabel}>Paham</Text>
              </View>
              <View style={[styles.doneStatBox, { backgroundColor: colors.pink }]}>
                <Feather name="rotate-ccw" size={20} color={colors.rose} />
                <Text style={[styles.doneStatNum, { color: colors.rose }]}>{wrongCount}</Text>
                <Text style={styles.doneStatLabel}>Belum Ingat</Text>
              </View>
            </View>
          </View>

          <PillButton
            label="Pelajari Lagi"
            icon="rotate-ccw"
            onPress={() => {
              setCurrentIndex(0);
              setFlipped(false);
              setSessionResults([]);
              setIsFinished(false);
              cardOpacity.setValue(1);
            }}
            style={styles.doneBtn}
          />
          <PillButton
            label="Kembali ke Bab"
            icon="arrow-left"
            variant="white"
            onPress={() => navigation.goBack()}
            style={styles.doneBtn}
          />
        </View>
      </SafeAreaView>
    );
  }

  const current = cards[currentIndex];
  const progressPercent = ((currentIndex + 1) / cards.length) * 100;
  const p = progressMap[current.key];
  const status = p?.status || 'new';
  const mConfig = MASTERY_CONFIG[status === 'new' ? 'unlearned' : status] || MASTERY_CONFIG.unlearned;

  const cardFace = (isBack) => (
    <>
      <View style={styles.decorCircleTop} />
      <View style={styles.decorCircleBottom} />
      <View style={styles.cardTopRow}>
        <View style={styles.chip}>
          <Text style={styles.chipText} numberOfLines={1}>{bab}</Text>
        </View>
        <TouchableOpacity
          style={styles.audioBtn}
          activeOpacity={0.85}
          onPress={(e) => {
            e.stopPropagation();
            playAudio(isBack ? (current.example_sentence || current.word) : current.word);
          }}
          accessibilityLabel="Putar audio"
        >
          <Feather name="volume-2" size={21} color={colors.blue} />
        </TouchableOpacity>
      </View>

      {isBack ? (
        <View style={styles.centerContent}>
          <Text style={styles.backMeaning} numberOfLines={3} adjustsFontSizeToFit>{current.meaning_id}</Text>
          <Text style={styles.backSubWord} numberOfLines={2} adjustsFontSizeToFit>
            {current.word} ({current.reading})
          </Text>
          {!!current.example_sentence && (
            <View style={styles.exampleBox}>
              <Text style={styles.exampleJapanese}>{current.example_sentence}</Text>
              {!!current.example_translation && (
                <Text style={styles.exampleIndonesian}>{current.example_translation}</Text>
              )}
            </View>
          )}
          <TouchableOpacity
            style={styles.audioPill}
            activeOpacity={0.85}
            onPress={(e) => {
              e.stopPropagation();
              playAudio(current.example_sentence || current.word);
            }}
          >
            <Feather name="volume-2" size={17} color={colors.blue} />
            <Text style={styles.audioPillText}>Putar Contoh</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.centerContent}>
          <Text style={styles.frontWord} numberOfLines={2} adjustsFontSizeToFit>{current.word}</Text>
          {!!current.reading && (
            <Text style={styles.frontReading} numberOfLines={2} adjustsFontSizeToFit>[{current.reading}]</Text>
          )}
          <TouchableOpacity
            style={styles.audioPill}
            activeOpacity={0.85}
            onPress={(e) => { e.stopPropagation(); playAudio(current.word); }}
          >
            <Feather name="volume-2" size={17} color={colors.blue} />
            <Text style={styles.audioPillText}>Dengarkan Audio</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.cardBottomRow}>
        <View style={[styles.masteryBadge, { backgroundColor: mConfig.bg }]}>
          <View style={[styles.masteryDot, { backgroundColor: mConfig.color }]} />
          <Text style={[styles.masteryBadgeText, { color: mConfig.color }]} numberOfLines={1}>{mConfig.label}</Text>
        </View>
        <View style={styles.flipHintPill}>
          <Feather name="refresh-ccw" size={13} color={colors.muted} />
          <Text style={styles.flipHint} numberOfLines={1}>
            {isBack ? 'Ketuk untuk kembali' : 'Ketuk untuk arti & contoh'}
          </Text>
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
          <Text style={styles.headerTitle} numberOfLines={1}>{bab} · {title}</Text>
          <Text style={styles.counterText}>{currentIndex + 1} / {cards.length}</Text>
        </View>

        <ProgressBar percent={progressPercent} color={colors.blue} height={8} />

        <Pressable style={styles.cardContainer} onPress={flip} accessibilityLabel="Balik kartu">
          <Animated.View style={[styles.card, { opacity: cardOpacity, display: flipped ? 'none' : 'flex' }]}>
            {cardFace(false)}
          </Animated.View>
          <Animated.View style={[styles.card, { opacity: cardOpacity, display: flipped ? 'flex' : 'none' }]}>
            {cardFace(true)}
          </Animated.View>
        </Pressable>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.wrongBtn} onPress={() => handleVote(false)} activeOpacity={0.85}>
            <Feather name="x" size={19} color={colors.rose} />
            <Text style={styles.wrongBtnText} numberOfLines={1} adjustsFontSizeToFit>Belum Ingat</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.correctBtn} onPress={() => handleVote(true)} activeOpacity={0.85}>
            <Feather name="check" size={19} color={colors.greenDark} />
            <Text style={styles.correctBtnText} numberOfLines={1} adjustsFontSizeToFit>Sudah Paham</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loadingText: { marginTop: 14, fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  headerTitle: { flex: 1, minWidth: 0, textAlign: 'center', fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  counterText: { minWidth: 48, textAlign: 'right', fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },

  cardContainer: { flex: 1, marginVertical: 18 },
  card: { flex: 1, backgroundColor: colors.white, borderRadius: 32, padding: 22, overflow: 'hidden', ...shadow },
  decorCircleTop: { position: 'absolute', top: -70, right: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: colors.lightBlue, opacity: 0.65 },
  decorCircleBottom: { position: 'absolute', bottom: -80, left: -70, width: 180, height: 180, borderRadius: 90, backgroundColor: colors.lightBlue, opacity: 0.5 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, zIndex: 1 },
  chip: { backgroundColor: colors.lightBlue, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, maxWidth: '70%' },
  chipText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  audioBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },

  centerContent: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', zIndex: 1, paddingVertical: 12 },
  frontWord: { fontSize: 48, lineHeight: 60, fontWeight: '700', color: colors.ink, textAlign: 'center', includeFontPadding: false, maxWidth: '100%' },
  frontReading: { fontSize: 20, fontWeight: '700', color: colors.blue, textAlign: 'center', marginTop: 10, maxWidth: '100%' },
  audioPill: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.lightBlue, paddingVertical: 11, paddingHorizontal: 18, borderRadius: radius.pill, marginTop: 24 },
  audioPillText: { color: colors.blue, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', fontSize: 14 },

  backMeaning: { fontSize: 28, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, textAlign: 'center', maxWidth: '100%' },
  backSubWord: { fontSize: 16, fontWeight: '700', color: colors.blue, textAlign: 'center', marginTop: 8, maxWidth: '100%' },
  exampleBox: { backgroundColor: colors.lightBlue, borderRadius: 22, padding: 16, width: '100%', marginTop: 22 },
  exampleJapanese: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: colors.ink },
  exampleIndonesian: { fontSize: 13, lineHeight: 19, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 6 },

  cardBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, zIndex: 1 },
  masteryBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 8, paddingHorizontal: 13, borderRadius: radius.pill, flexShrink: 1, minWidth: 0 },
  masteryDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  masteryBadgeText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  flipHintPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bg, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.pill, flexShrink: 1, minWidth: 0 },
  flipHint: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },

  actionRow: { flexDirection: 'row', gap: 11 },
  wrongBtn: { flex: 1, minWidth: 0, height: 56, backgroundColor: colors.pink, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 10 },
  wrongBtnText: { color: colors.rose, fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  correctBtn: { flex: 1, minWidth: 0, height: 56, backgroundColor: colors.mint, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 10 },
  correctBtnText: { color: colors.greenDark, fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },

  resultContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28, paddingBottom: 40 },
  resultTitle: { fontSize: 26, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginTop: 16, marginBottom: 6, textAlign: 'center' },
  resultSubtitle: { fontSize: 14, lineHeight: 20, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, textAlign: 'center', marginBottom: 24 },
  scoreCard: { backgroundColor: colors.white, borderRadius: 30, padding: 22, alignItems: 'center', alignSelf: 'stretch', marginBottom: 26, ...shadow },
  scoreNumber: { fontSize: 40, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue, includeFontPadding: false },
  scoreAccuracy: { fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, marginTop: 6, marginBottom: 18 },
  doneStatsRow: { flexDirection: 'row', gap: 13, alignSelf: 'stretch' },
  doneStatBox: { flex: 1, minWidth: 0, borderRadius: 24, paddingVertical: 15, paddingHorizontal: 10, alignItems: 'center', gap: 3 },
  doneStatNum: { fontSize: 26, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', includeFontPadding: false },
  doneStatLabel: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, textAlign: 'center' },
  doneBtn: { alignSelf: 'stretch', marginBottom: 12 },
});
