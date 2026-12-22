// screens/JLPT/JLPTPracticeScreen.js
// Latihan Soal JLPT per Section (Moji-Goi, Bunpou, Dokkai, Choukai) dari SQLite Lokal
// Tampilan mengikuti flashcard Kana (preview 02)

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { speakJapanese, stopSpeaking } from '../../utils/speech';
import { Feather } from '@expo/vector-icons';
import { getJLPTQuestionsFromDB, updateItemProgress, recordStudySession } from '../../db';
import { colors, radius, shadow, shadowSmall } from '../../components/theme';
import { ProgressBar, PillButton } from '../../components/ui';
import Mascot from '../../components/Mascot';

const SECTION_LABELS = {
  moji_goi: 'Moji & Goi',
  bunpou: 'Bunpou',
  dokkai: 'Dokkai',
  choukai: 'Choukai',
};

export default function JLPTPracticeScreen({ route, navigation }) {
  const level = route?.params?.level || 'N5';
  const section = route?.params?.section || 'moji_goi';
  const sectionLabel = SECTION_LABELS[section] || section.toUpperCase();

  const [questions, setQuestions] = useState([]);
  const [initialCount, setInitialCount] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [stats, setStats] = useState({ correct: 0, wrong: 0 });
  const [isDone, setIsDone] = useState(false);
  const [loading, setLoading] = useState(true);

  const sessionStartTime = useRef(new Date().toISOString());

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const data = await getJLPTQuestionsFromDB(level, section);
        if (active) {
          setQuestions(data);
          setInitialCount(data.length);
          setLoading(false);
        }
      } catch (err) {
        console.warn('Error loading JLPT practice questions:', err);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [level, section]);

  const currentQ = questions[currentIndex];

  const playAudio = (text) => {
    stopSpeaking();
    speakJapanese(text);
  };

  const handleSelectOption = async (index) => {
    if (isAnswered || !currentQ) return;
    setSelectedOption(index);
    setIsAnswered(true);

    const isCorrect = index === currentQ.answerIndex;
    await updateItemProgress(`jlpt_${level.toLowerCase()}`, currentQ.id, isCorrect);

    setStats((prev) => ({
      correct: isCorrect ? prev.correct + 1 : prev.correct,
      wrong: !isCorrect ? prev.wrong + 1 : prev.wrong,
    }));
  };

  const handleNext = async () => {
    const isCorrect = selectedOption === currentQ.answerIndex;
    let nextQuestions = questions;
    if (!isCorrect) {
      // Re-queue soal yang salah agar dilatih terus sampai benar
      nextQuestions = [...questions, currentQ];
      setQuestions(nextQuestions);
    }

    if (currentIndex >= nextQuestions.length - 1) {
      await recordStudySession({
        mode: `practice_${section}`,
        module: 'jlpt',
        score: stats.correct,
        total: initialCount || questions.length,
        startedAt: sessionStartTime.current,
        finishedAt: new Date().toISOString(),
      });
      setIsDone(true);
    } else {
      setSelectedOption(null);
      setIsAnswered(false);
      setCurrentIndex((i) => i + 1);
    }
  };

  if (loading || !currentQ) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.blue} />
          <Text style={styles.loadingText}>Memuat soal latihan…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isDone) {
    const total = initialCount || questions.length;
    const percent = total > 0 ? Math.round((stats.correct / total) * 100) : 0;

    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.doneContainer} showsVerticalScrollIndicator={false}>
          <Mascot size={140} />
          <Text style={styles.doneTitle}>Latihan Selesai!</Text>
          <Text style={styles.doneSub}>JLPT {level} · {sectionLabel}</Text>

          <View style={styles.scoreCard}>
            <Text style={styles.scoreNum}>{percent}%</Text>
            <Text style={styles.scoreDetail}>Akurasi latihan</Text>
            <View style={styles.doneStatsRow}>
              <View style={[styles.doneStatBox, { backgroundColor: colors.mint }]}>
                <Feather name="check-circle" size={20} color={colors.greenDark} />
                <Text style={[styles.doneStatNum, { color: colors.greenDark }]}>{stats.correct}</Text>
                <Text style={styles.doneStatLabel}>Benar</Text>
              </View>
              <View style={[styles.doneStatBox, { backgroundColor: colors.pink }]}>
                <Feather name="x-circle" size={20} color={colors.rose} />
                <Text style={[styles.doneStatNum, { color: colors.rose }]}>{stats.wrong}</Text>
                <Text style={styles.doneStatLabel}>Salah</Text>
              </View>
              <View style={[styles.doneStatBox, { backgroundColor: colors.lightBlue }]}>
                <Feather name="layers" size={20} color={colors.blue} />
                <Text style={[styles.doneStatNum, { color: colors.blue }]}>{total}</Text>
                <Text style={styles.doneStatLabel}>Soal</Text>
              </View>
            </View>
          </View>

          <PillButton
            label="Ulangi Latihan"
            icon="rotate-ccw"
            style={styles.doneBtn}
            onPress={() => {
              setCurrentIndex(0);
              setSelectedOption(null);
              setIsAnswered(false);
              setStats({ correct: 0, wrong: 0 });
              setIsDone(false);
              setQuestions(questions.slice(0, initialCount));
            }}
          />
          <PillButton
            label="Kembali ke Menu JLPT"
            icon="arrow-left"
            variant="white"
            style={styles.doneBtn}
            onPress={() => navigation.goBack()}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const totalDisplay = initialCount || questions.length;
  const progressPercent = Math.min(((currentIndex + 1) / questions.length) * 100, 100);
  const isRepeat = currentIndex >= totalDisplay;
  const selectedCorrect = isAnswered && selectedOption === currentQ.answerIndex;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerWrap}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} activeOpacity={0.85} onPress={() => navigation.goBack()} accessibilityLabel="Keluar latihan">
            <Feather name="x" size={22} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>JLPT {level} · {sectionLabel}</Text>
          <Text style={styles.progressText}>{Math.min(currentIndex + 1, totalDisplay)} / {totalDisplay}</Text>
        </View>
        <ProgressBar percent={progressPercent} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Kartu soal */}
        <View style={styles.questionCard}>
          <View style={styles.decorCircleTop} />
          <View style={styles.decorCircleBottom} />
          <View style={styles.cardTopRow}>
            <View style={styles.chip}>
              <Text style={styles.chipText}>{level} · {(currentQ.section || section).replace('_', ' ').toUpperCase()}</Text>
            </View>
            {isRepeat && (
              <View style={styles.repeatBadge}>
                <Feather name="repeat" size={13} color="#B7791F" />
                <Text style={styles.repeatBadgeText}>Pengulangan</Text>
              </View>
            )}
            {section === 'choukai' && (
              <TouchableOpacity
                style={styles.audioBtn}
                activeOpacity={0.85}
                onPress={() => playAudio(currentQ.questionText)}
                accessibilityLabel="Putar audio soal"
              >
                <Feather name="volume-2" size={21} color={colors.blue} />
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.questionText}>{currentQ.questionText}</Text>
          {section === 'choukai' && (
            <TouchableOpacity style={styles.audioPill} activeOpacity={0.85} onPress={() => playAudio(currentQ.questionText)}>
              <Feather name="play" size={16} color={colors.rose} />
              <Text style={styles.audioPillText}>Putar Audio Soal (Dialog)</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Pilihan jawaban */}
        <View style={styles.optionsList}>
          {currentQ.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrect = idx === currentQ.answerIndex;
            const showCorrect = isAnswered && isCorrect;
            const showWrong = isAnswered && isSelected && !isCorrect;

            return (
              <TouchableOpacity
                key={idx}
                style={[
                  styles.optionCard,
                  showCorrect && styles.optionCorrect,
                  showWrong && styles.optionWrong,
                ]}
                onPress={() => handleSelectOption(idx)}
                disabled={isAnswered}
                activeOpacity={0.85}
              >
                <View style={[
                  styles.optionLetter,
                  showCorrect && styles.optionLetterCorrect,
                  showWrong && styles.optionLetterWrong,
                ]}>
                  <Text style={[
                    styles.optionLetterText,
                    (showCorrect || showWrong) && styles.optionLetterTextActive,
                  ]}>
                    {String.fromCharCode(65 + idx)}
                  </Text>
                </View>
                <Text style={[
                  styles.optionText,
                  showCorrect && styles.optionTextCorrect,
                  showWrong && styles.optionTextWrong,
                ]}>
                  {opt}
                </Text>
                {showCorrect && <Feather name="check-circle" size={22} color={colors.greenDark} />}
                {showWrong && <Feather name="x-circle" size={22} color={colors.rose} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Pembahasan */}
        {isAnswered && (
          <View style={styles.explanationCard}>
            <View style={styles.expHeader}>
              <Feather
                name={selectedCorrect ? 'check-circle' : 'x-circle'}
                size={19}
                color={selectedCorrect ? colors.greenDark : colors.rose}
              />
              <Text style={[styles.expTitle, { color: selectedCorrect ? colors.greenDark : colors.rose }]}>
                {selectedCorrect ? 'Benar! Kerja bagus' : 'Belum tepat, soal ini akan diulang'}
              </Text>
            </View>
            <View style={styles.expBox}>
              <View style={styles.expBoxHeader}>
                <Feather name="book-open" size={15} color={colors.blue} />
                <Text style={styles.expBoxTitle}>Pembahasan</Text>
              </View>
              <Text style={styles.expContent}>{currentQ.explanation}</Text>
            </View>
            <PillButton
              label={currentIndex === questions.length - 1 ? 'Lihat Hasil' : 'Soal Berikutnya'}
              icon={currentIndex === questions.length - 1 ? 'flag' : 'arrow-right'}
              onPress={handleNext}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loadingText: { marginTop: 14, fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },

  headerWrap: { paddingHorizontal: 20, paddingTop: 14 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  headerTitle: { flex: 1, minWidth: 0, textAlign: 'center', fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, paddingHorizontal: 8 },
  progressText: { minWidth: 48, textAlign: 'right', fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },

  body: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32 },

  questionCard: {
    backgroundColor: colors.white, borderRadius: 32, padding: 22,
    marginBottom: 16, overflow: 'hidden', ...shadow,
  },
  decorCircleTop: { position: 'absolute', top: -70, right: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: colors.lightBlue, opacity: 0.65 },
  decorCircleBottom: { position: 'absolute', bottom: -80, left: -70, width: 180, height: 180, borderRadius: 90, backgroundColor: colors.lightBlue, opacity: 0.5 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, zIndex: 1 },
  chip: { backgroundColor: colors.lightBlue, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill },
  chipText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  repeatBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.cream, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill },
  repeatBadgeText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: '#B7791F' },
  audioBtn: { marginLeft: 'auto', width: 48, height: 48, borderRadius: 24, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center' },
  questionText: { fontSize: 18, fontWeight: '700', color: colors.ink, lineHeight: 30, zIndex: 1 },
  audioPill: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8,
    backgroundColor: colors.pink, paddingHorizontal: 16, paddingVertical: 12,
    borderRadius: radius.pill, marginTop: 16, zIndex: 1,
  },
  audioPillText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.rose },

  optionsList: { gap: 11, marginBottom: 16 },
  optionCard: {
    backgroundColor: colors.white, borderRadius: 26, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 13,
    borderWidth: 2, borderColor: 'transparent', ...shadowSmall,
  },
  optionCorrect: { backgroundColor: colors.mint, borderColor: colors.green },
  optionWrong: { backgroundColor: colors.pink, borderColor: colors.rose },
  optionLetter: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  optionLetterCorrect: { backgroundColor: colors.green },
  optionLetterWrong: { backgroundColor: colors.rose },
  optionLetterText: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  optionLetterTextActive: { color: colors.white },
  optionText: { flex: 1, minWidth: 0, fontSize: 16, fontWeight: '700', color: colors.ink, lineHeight: 24 },
  optionTextCorrect: { color: colors.greenDark },
  optionTextWrong: { color: colors.rose },

  explanationCard: { backgroundColor: colors.white, borderRadius: 28, padding: 18, ...shadowSmall },
  expHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  expTitle: { flex: 1, minWidth: 0, fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  expBox: { backgroundColor: colors.lightBlue, borderRadius: 22, padding: 16, marginBottom: 16 },
  expBoxHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 },
  expBoxTitle: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.navy },
  expContent: { fontSize: 14, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: '#2E3D66', lineHeight: 21 },

  doneContainer: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32 },
  doneTitle: { fontSize: 27, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginTop: 16, textAlign: 'center' },
  doneSub: { fontSize: 14, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 5, marginBottom: 24, textAlign: 'center' },
  scoreCard: { alignSelf: 'stretch', backgroundColor: colors.white, borderRadius: 32, padding: 22, alignItems: 'center', marginBottom: 20, ...shadow },
  scoreNum: { fontSize: 52, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue, includeFontPadding: false },
  scoreDetail: { fontSize: 13, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, marginTop: 2, marginBottom: 18 },
  doneStatsRow: { flexDirection: 'row', gap: 11, alignSelf: 'stretch' },
  doneStatBox: { flex: 1, minWidth: 0, borderRadius: 22, paddingVertical: 14, alignItems: 'center', gap: 3 },
  doneStatNum: { fontSize: 20, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  doneStatLabel: { fontSize: 11, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  doneBtn: { alignSelf: 'stretch', marginBottom: 12 },
});
