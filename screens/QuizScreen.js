import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall } from '../components/theme';
import { ProgressBar, PillButton } from '../components/ui';
import Mascot from '../components/Mascot';
import { getCharacters, updateBatchProgress, recordStudySession } from '../db';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Generate 4 multiple choice options: 1 correct + 3 unique distractors
 */
function generateOptions(targetCard, pool) {
  const correct = targetCard.romaji;
  const otherRomajis = [...new Set(pool.filter((c) => c.romaji !== correct).map((c) => c.romaji))];
  const shuffledOthers = shuffle(otherRomajis);
  const distractors = shuffledOthers.slice(0, 3);
  return shuffle([correct, ...distractors]);
}

export default function QuizScreen({ route, navigation }) {
  const category = route?.params?.category || 'hiragana';
  const questionCount = route?.params?.questionCount || 10;
  const sessionStartTime = useRef(new Date().toISOString());

  const [pool, setPool] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load characters from SQLite
  useEffect(() => {
    let active = true;
    getCharacters(category === 'all' ? 'all' : category).then((items) => {
      if (active) {
        setPool(items);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [category]);

  // Questions list
  const questions = useMemo(() => {
    if (!pool || pool.length === 0) return [];
    const shuffled = shuffle(pool);
    const count = questionCount === 'all' ? shuffled.length : Math.min(questionCount, shuffled.length);
    return shuffled.slice(0, count);
  }, [pool, questionCount]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [quizResults, setQuizResults] = useState([]); // [{ key, char, romaji, selected, isCorrect }]
  const [isDone, setIsDone] = useState(false);

  const currentCard = questions[currentIndex];

  // Options for current question
  const currentOptions = useMemo(() => {
    if (!currentCard || !pool.length) return [];
    return generateOptions(currentCard, pool);
  }, [currentIndex, currentCard, pool]);

  const progress = questions.length > 0 ? (currentIndex + 1) / questions.length : 0;
  const categoryLabel = category === 'hiragana' ? 'Hiragana' : category === 'katakana' ? 'Katakana' : 'Campuran';

  const handleSelectOption = (option) => {
    if (isAnswered || !currentCard) return;

    const isCorrect = option === currentCard.romaji;
    setSelectedOption(option);
    setIsAnswered(true);

    if (isCorrect) {
      setScore((s) => s + 1);
    }

    // Record result
    setQuizResults((prev) => [
      ...prev,
      {
        key: currentCard.key,
        char: currentCard.char,
        romaji: currentCard.romaji,
        selected: option,
        isCorrect,
      },
    ]);

    // Auto advance after 800ms
    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex((i) => i + 1);
        setSelectedOption(null);
        setIsAnswered(false);
      } else {
        setIsDone(true);
      }
    }, 850);
  };

  // Save progress & study session to SQLite when quiz finishes
  useEffect(() => {
    if (isDone && quizResults.length > 0) {
      (async () => {
        await updateBatchProgress(
          'kana',
          quizResults.map((r) => ({ itemId: r.key, isCorrect: r.isCorrect }))
        );
        await recordStudySession({
          mode: 'quiz',
          module: 'kana',
          score,
          total: questions.length,
          startedAt: sessionStartTime.current,
          finishedAt: new Date().toISOString(),
        });
      })();
    }
  }, [isDone, quizResults, score, questions.length]);

  if (loading || !currentCard) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.blue} />
          <Text style={styles.loadingText}>Memuat soal kuis...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isDone) {
    const percentage = Math.round((score / questions.length) * 100);
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.resultContainer} showsVerticalScrollIndicator={false}>
          <Mascot size={140} />
          <Text style={styles.resultTitle}>Kuis Selesai!</Text>
          <Text style={styles.resultSub}>
            {percentage >= 80 ? 'Luar biasa! Penguasaanmu meningkat pesat.' : 'Terus berlatih untuk meningkatkan level mahir!'}
          </Text>

          <View style={styles.scoreCard}>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreBig}>{score}</Text>
              <Text style={styles.scoreUnit}>/ {questions.length} Benar ({percentage}%)</Text>
            </View>
            <ProgressBar percent={percentage} color={colors.blue} height={8} />
          </View>

          <View style={styles.actionCol}>
            <PillButton
              label="Main Kuis Lagi"
              icon="rotate-ccw"
              onPress={() => navigation.navigate('QuizSetup', { category })}
              style={styles.actionBtn}
            />
            <PillButton
              label="Lihat Level Penguasaan"
              icon="bar-chart-2"
              variant="blue"
              onPress={() => navigation.navigate('ProgressTab')}
              style={styles.actionBtn}
            />
            <PillButton
              label="Kembali ke Home"
              icon="home"
              variant="white"
              onPress={() => navigation.navigate('HomeMain')}
              style={styles.actionBtn}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const answeredCorrectly = isAnswered && selectedOption === currentCard.romaji;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.body}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.exitBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.85}
            accessibilityLabel="Keluar kuis"
          >
            <Feather name="x" size={22} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>Kuis {categoryLabel}</Text>
          <Text style={styles.progressCounter}>{currentIndex + 1} / {questions.length}</Text>
        </View>

        <ProgressBar percent={progress * 100} color={colors.blue} height={8} />

        <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
          {/* Big Question Card (Visual Only - No Audio) */}
          <View style={styles.questionCard}>
            <View style={styles.decorCircleTop} />
            <View style={styles.decorCircleBottom} />
            <View style={styles.chip}>
              <Text style={styles.chipText}>{categoryLabel}</Text>
            </View>
            <Text style={styles.bigChar} numberOfLines={1} adjustsFontSizeToFit>{currentCard?.char}</Text>
            <Text style={styles.questionHint}>Pilih Romaji yang benar untuk karakter ini:</Text>
          </View>

          {/* 4 Multiple Choice Options */}
          <View style={styles.optionsGrid}>
            {currentOptions.map((opt, idx) => {
              const isSelected = selectedOption === opt;
              const isCorrectAnswer = opt === currentCard.romaji;
              const showOk = isAnswered && isCorrectAnswer;
              const showBad = isAnswered && isSelected && !isCorrectAnswer;

              return (
                <TouchableOpacity
                  key={idx}
                  style={[styles.optionBtn, showOk && styles.optionCorrect, showBad && styles.optionWrong]}
                  onPress={() => handleSelectOption(opt)}
                  disabled={isAnswered}
                  activeOpacity={0.85}
                >
                  <View style={[styles.optionLetter, showOk && styles.optionLetterOk, showBad && styles.optionLetterBad]}>
                    <Text style={[styles.optionLetterText, (showOk || showBad) && styles.optionLetterTextActive]}>
                      {String.fromCharCode(65 + idx)}
                    </Text>
                  </View>
                  <Text
                    style={[styles.optionText, showOk && styles.optionTextCorrect, showBad && styles.optionTextWrong]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {opt}
                  </Text>
                  {showOk ? (
                    <Feather name="check-circle" size={21} color={colors.greenDark} />
                  ) : showBad ? (
                    <Feather name="x-circle" size={21} color={colors.rose} />
                  ) : (
                    <View style={styles.optionIconSlot} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.feedbackArea}>
            {isAnswered && (
              <View style={[styles.feedbackPill, answeredCorrectly ? styles.feedbackOk : styles.feedbackBad]}>
                <Feather
                  name={answeredCorrectly ? 'check' : 'x'}
                  size={16}
                  color={answeredCorrectly ? colors.greenDark : colors.rose}
                />
                <Text style={[styles.feedbackText, { color: answeredCorrectly ? colors.greenDark : colors.rose }]}>
                  {answeredCorrectly
                    ? 'Benar! Lanjut ke soal berikutnya…'
                    : `Belum tepat, romajinya “${currentCard.romaji}”`}
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loadingText: {
    marginTop: 14, fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold',
    color: colors.muted, textAlign: 'center',
  },

  body: { flex: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  exitBtn: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0, ...shadowSmall,
  },
  headerTitle: {
    flex: 1, minWidth: 0, textAlign: 'center', fontSize: 17,
    fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink,
  },
  progressCounter: {
    minWidth: 48, flexShrink: 0, textAlign: 'right', fontSize: 14,
    fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted,
  },

  scrollBody: { flexGrow: 1, paddingTop: 18, paddingBottom: 8 },
  questionCard: {
    backgroundColor: colors.white,
    borderRadius: 32,
    minHeight: 220,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
    overflow: 'hidden',
    marginBottom: 18,
    ...shadow,
  },
  decorCircleTop: {
    position: 'absolute', top: -70, right: -60, width: 190, height: 190,
    borderRadius: 95, backgroundColor: colors.lightBlue, opacity: 0.65,
  },
  decorCircleBottom: {
    position: 'absolute', bottom: -80, left: -70, width: 180, height: 180,
    borderRadius: 90, backgroundColor: colors.lightBlue, opacity: 0.5,
  },
  chip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radius.pill,
    zIndex: 1,
  },
  chipText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  bigChar: {
    fontSize: 96,
    lineHeight: 116,
    fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.ink,
    textAlign: 'center',
    maxWidth: '100%',
    includeFontPadding: false,
    zIndex: 1,
  },
  questionHint: {
    fontSize: 13, lineHeight: 18, fontWeight: '700', fontFamily: 'Figtree_700Bold',
    color: colors.muted, textAlign: 'center', zIndex: 1,
  },

  optionsGrid: { gap: 11 },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: colors.white,
    borderRadius: 26,
    paddingVertical: 16,
    paddingHorizontal: 17,
    borderWidth: 2,
    borderColor: 'transparent',
    ...shadowSmall,
  },
  optionLetter: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: colors.lightBlue,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  optionLetterOk: { backgroundColor: colors.green },
  optionLetterBad: { backgroundColor: colors.red },
  optionLetterText: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  optionLetterTextActive: { color: colors.white },
  optionText: {
    flex: 1, minWidth: 0, textAlign: 'center',
    fontSize: 19, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink,
  },
  optionIconSlot: { width: 21, flexShrink: 0 },

  optionCorrect: { backgroundColor: colors.mint, borderColor: colors.green },
  optionTextCorrect: { color: colors.greenDark },
  optionWrong: { backgroundColor: colors.pink, borderColor: colors.red },
  optionTextWrong: { color: colors.rose },

  feedbackArea: { minHeight: 62, justifyContent: 'center', paddingTop: 16 },
  feedbackPill: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: radius.pill, paddingVertical: 13, paddingHorizontal: 18,
  },
  feedbackOk: { backgroundColor: colors.mint },
  feedbackBad: { backgroundColor: colors.pink },
  feedbackText: {
    flexShrink: 1, minWidth: 0, fontSize: 13, lineHeight: 18,
    fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', textAlign: 'center',
  },

  resultContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultTitle: {
    fontSize: 28, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.ink, marginTop: 16, marginBottom: 8, textAlign: 'center',
  },
  resultSub: {
    fontSize: 14, lineHeight: 20, fontWeight: '600', fontFamily: 'Figtree_600SemiBold',
    color: colors.muted, textAlign: 'center', marginBottom: 24, paddingHorizontal: 8,
  },
  scoreCard: {
    backgroundColor: colors.white, borderRadius: 30, padding: 22,
    alignSelf: 'stretch', marginBottom: 22, ...shadow,
  },
  scoreRow: {
    flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center',
    flexWrap: 'wrap', gap: 7, marginBottom: 18,
  },
  scoreBig: {
    fontSize: 42, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.blue, includeFontPadding: false,
  },
  scoreUnit: { fontSize: 16, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.ink },
  actionCol: { alignSelf: 'stretch', gap: 12 },
  actionBtn: { alignSelf: 'stretch' },
});
