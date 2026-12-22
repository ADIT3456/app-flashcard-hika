// screens/JLPT/JLPTMockTestScreen.js
// Simulasi ujian JLPT dengan timer — tampilan mengikuti flashcard Kana (preview 02)

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { speakJapanese, stopSpeaking } from '../../utils/speech';
import { Feather } from '@expo/vector-icons';
import { getJLPTMockExam, updateBatchProgress, recordStudySession } from '../../db';
import { colors, radius, shadow, shadowSmall } from '../../components/theme';
import { ProgressBar } from '../../components/ui';

export default function JLPTMockTestScreen({ route, navigation }) {
  const level = route?.params?.level || 'N5';
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [secondsRemaining, setSecondsRemaining] = useState(1200); // 20 menit simulasi
  const [loading, setLoading] = useState(true);
  const timerRef = useRef(null);
  const userAnswersRef = useRef({});
  const secondsRef = useRef(1200);
  const sessionStartTime = useRef(new Date().toISOString());

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const mockList = await getJLPTMockExam(level);
        if (active) {
          setQuestions(mockList);
          setLoading(false);

          timerRef.current = setInterval(() => {
            setSecondsRemaining((prev) => {
              if (prev <= 1) {
                clearInterval(timerRef.current);
                handleSubmit(mockList, userAnswersRef.current);
                return 0;
              }
              secondsRef.current = prev - 1;
              return prev - 1;
            });
          }, 1000);
        }
      } catch (err) {
        console.warn('Error loading mock exam:', err);
        setLoading(false);
      }
    })();

    return () => {
      active = false;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [level]);

  const handleSelect = (optionIndex) => {
    setUserAnswers((prev) => {
      const next = { ...prev, [currentIndex]: optionIndex };
      userAnswersRef.current = next;
      return next;
    });
  };

  const handleSubmit = async (testQuestions = questions, answers = userAnswers) => {
    if (timerRef.current) clearInterval(timerRef.current);

    let correctCount = 0;
    const records = [];

    testQuestions.forEach((q, idx) => {
      const isCorrect = answers[idx] === q.answerIndex;
      if (isCorrect) correctCount++;
      records.push({ itemId: q.id, isCorrect });
    });

    await updateBatchProgress(`jlpt_${level.toLowerCase()}`, records);
    await recordStudySession({
      mode: 'mock_exam',
      module: 'jlpt',
      score: correctCount,
      total: testQuestions.length,
      startedAt: sessionStartTime.current,
      finishedAt: new Date().toISOString(),
    });

    navigation.replace('JLPTResult', {
      level,
      questions: testQuestions,
      userAnswers: answers,
      correctCount,
      totalCount: testQuestions.length,
      timeSpent: 1200 - secondsRef.current,
    });
  };

  const confirmSubmit = () => {
    const answeredCount = Object.keys(userAnswers).length;
    Alert.alert(
      'Kumpulkan Jawaban?',
      `Kamu telah menjawab ${answeredCount} dari ${questions.length} soal. Apakah kamu yakin ingin menyelesaikan ujian?`,
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Kumpulkan', onPress: () => handleSubmit() },
      ]
    );
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading || questions.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.blue} />
          <Text style={styles.loadingText}>Menyiapkan simulasi ujian {level}…</Text>
        </View>
      </SafeAreaView>
    );
  }

  const currentQ = questions[currentIndex];
  const selectedOpt = userAnswers[currentIndex];
  const answeredCount = Object.keys(userAnswers).length;
  const timeAlmostUp = secondsRemaining <= 60;

  const playAudio = (text) => {
    stopSpeaking();
    speakJapanese(text);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerWrap}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} activeOpacity={0.85} onPress={() => navigation.goBack()} accessibilityLabel="Keluar simulasi">
            <Feather name="x" size={22} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>Simulasi JLPT {level}</Text>
          <View style={[styles.timerPill, timeAlmostUp && styles.timerPillDanger]}>
            <Feather name="clock" size={15} color={timeAlmostUp ? colors.rose : '#B7791F'} />
            <Text style={[styles.timerText, timeAlmostUp && styles.timerTextDanger]}>
              {formatTimer(secondsRemaining)}
            </Text>
          </View>
        </View>
        <ProgressBar percent={questions.length ? (answeredCount / questions.length) * 100 : 0} />
        <View style={styles.subHeaderRow}>
          <Text style={styles.countText}>
            Soal {currentIndex + 1} / {questions.length} · {answeredCount} terjawab
          </Text>
          <TouchableOpacity style={styles.submitPill} activeOpacity={0.85} onPress={confirmSubmit}>
            <Feather name="check" size={15} color={colors.white} />
            <Text style={styles.submitPillText}>Selesai</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Nomor soal */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.dotsBar}
        contentContainerStyle={styles.dotsContent}
      >
        {questions.map((_, idx) => {
          const isAnswered = userAnswers[idx] !== undefined;
          const isCurrent = idx === currentIndex;
          return (
            <TouchableOpacity
              key={idx}
              style={[
                styles.dot,
                isAnswered && styles.dotAnswered,
                isCurrent && styles.dotCurrent,
              ]}
              onPress={() => setCurrentIndex(idx)}
              activeOpacity={0.85}
            >
              <Text style={[
                styles.dotText,
                isAnswered && styles.dotTextAnswered,
                isCurrent && !isAnswered && styles.dotTextCurrent,
              ]}>
                {idx + 1}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Soal + pilihan */}
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.questionCard}>
          <View style={styles.decorCircleTop} />
          <View style={styles.decorCircleBottom} />
          <View style={styles.cardTopRow}>
            <View style={styles.chip}>
              <Text style={styles.chipText}>{level} · {(currentQ.section || '').replace('_', ' ').toUpperCase()}</Text>
            </View>
            {currentQ.section === 'choukai' && (
              <TouchableOpacity
                style={styles.audioBtn}
                activeOpacity={0.85}
                onPress={() => playAudio(currentQ.audioScript || currentQ.questionText || currentQ.question)}
                accessibilityLabel="Putar audio percakapan"
              >
                <Feather name="volume-2" size={21} color={colors.blue} />
              </TouchableOpacity>
            )}
          </View>

          {currentQ.section === 'choukai' && (
            <View style={styles.audioBox}>
              <Text style={styles.audioPrompt}>Dengarkan percakapan berikut:</Text>
              <TouchableOpacity
                style={styles.audioPill}
                activeOpacity={0.85}
                onPress={() => playAudio(currentQ.audioScript || currentQ.questionText || currentQ.question)}
              >
                <Feather name="play" size={16} color={colors.white} />
                <Text style={styles.audioPillText}>Putar Audio Percakapan</Text>
              </TouchableOpacity>
            </View>
          )}

          <Text style={styles.questionText}>
            {currentIndex + 1}. {currentQ.questionText || currentQ.question}
          </Text>
        </View>

        <View style={styles.optionsList}>
          {currentQ.options.map((opt, idx) => {
            const isSelected = selectedOpt === idx;
            return (
              <TouchableOpacity
                key={idx}
                style={[styles.optionCard, isSelected && styles.optionSelected]}
                onPress={() => handleSelect(idx)}
                activeOpacity={0.85}
              >
                <View style={[styles.optionLetter, isSelected && styles.optionLetterSelected]}>
                  <Text style={[styles.optionLetterText, isSelected && styles.optionLetterTextSelected]}>
                    {String.fromCharCode(65 + idx)}
                  </Text>
                </View>
                <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>{opt}</Text>
                {isSelected && <Feather name="check-circle" size={22} color={colors.blue} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Navigasi bawah */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.navBtnPrev, currentIndex === 0 && styles.navBtnDisabled]}
          onPress={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          disabled={currentIndex === 0}
          activeOpacity={0.85}
        >
          <Feather name="arrow-left" size={19} color={currentIndex === 0 ? colors.faint : colors.blue} />
          <Text style={[styles.navBtnPrevText, currentIndex === 0 && styles.navBtnPrevTextDisabled]}>Sebelumnya</Text>
        </TouchableOpacity>

        {currentIndex < questions.length - 1 ? (
          <TouchableOpacity
            style={styles.navBtnNext}
            onPress={() => setCurrentIndex((i) => i + 1)}
            activeOpacity={0.85}
          >
            <Text style={styles.navBtnNextText}>Berikutnya</Text>
            <Feather name="arrow-right" size={19} color={colors.ink} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.navBtnNext} onPress={confirmSubmit} activeOpacity={0.85}>
            <Feather name="check" size={19} color={colors.ink} />
            <Text style={styles.navBtnNextText}>Kumpulkan</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loadingText: { marginTop: 14, fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, textAlign: 'center' },

  headerWrap: { paddingHorizontal: 20, paddingTop: 14 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  headerTitle: { flex: 1, minWidth: 0, textAlign: 'center', fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, paddingHorizontal: 8 },
  timerPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.cream,
    paddingHorizontal: 14, paddingVertical: 11, borderRadius: radius.pill, flexShrink: 0,
  },
  timerPillDanger: { backgroundColor: colors.pink },
  timerText: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: '#B7791F' },
  timerTextDanger: { color: colors.rose },
  subHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 12 },
  countText: { flex: 1, minWidth: 0, fontSize: 13, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  submitPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.blue,
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.pill, flexShrink: 0, ...shadowSmall,
  },
  submitPillText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white },

  dotsBar: { flexGrow: 0, marginTop: 14 },
  dotsContent: { paddingHorizontal: 20, paddingVertical: 2, gap: 8 },
  dot: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.line,
  },
  dotAnswered: { backgroundColor: colors.blue, borderColor: colors.blue },
  dotCurrent: { borderColor: colors.yellow, borderWidth: 3 },
  dotText: { fontSize: 13, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  dotTextAnswered: { color: colors.white, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  dotTextCurrent: { color: colors.blue, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },

  body: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 },
  questionCard: {
    backgroundColor: colors.white, borderRadius: 32, padding: 22,
    marginBottom: 16, overflow: 'hidden', ...shadow,
  },
  decorCircleTop: { position: 'absolute', top: -70, right: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: colors.lightBlue, opacity: 0.65 },
  decorCircleBottom: { position: 'absolute', bottom: -80, left: -70, width: 180, height: 180, borderRadius: 90, backgroundColor: colors.lightBlue, opacity: 0.5 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, zIndex: 1 },
  chip: { backgroundColor: colors.lightBlue, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill },
  chipText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  audioBtn: { marginLeft: 'auto', width: 48, height: 48, borderRadius: 24, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center' },
  audioBox: { backgroundColor: colors.lightBlue, borderRadius: 22, padding: 16, alignItems: 'center', marginBottom: 16, zIndex: 1 },
  audioPrompt: { fontSize: 13, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.navy, marginBottom: 12, textAlign: 'center' },
  audioPill: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.blue,
    paddingHorizontal: 18, paddingVertical: 12, borderRadius: radius.pill, ...shadowSmall,
  },
  audioPillText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white },
  questionText: { fontSize: 18, fontWeight: '700', color: colors.ink, lineHeight: 30, zIndex: 1 },

  optionsList: { gap: 11 },
  optionCard: {
    backgroundColor: colors.white, borderRadius: 26, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 13,
    borderWidth: 2, borderColor: 'transparent', ...shadowSmall,
  },
  optionSelected: { backgroundColor: colors.lightBlue, borderColor: colors.blue },
  optionLetter: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  optionLetterSelected: { backgroundColor: colors.blue },
  optionLetterText: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  optionLetterTextSelected: { color: colors.white },
  optionText: { flex: 1, minWidth: 0, fontSize: 16, fontWeight: '700', color: colors.ink, lineHeight: 24 },
  optionTextSelected: { color: colors.blue },

  footer: { flexDirection: 'row', gap: 11, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24 },
  navBtnPrev: {
    flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.line,
    paddingVertical: 16, borderRadius: radius.pill, ...shadowSmall,
  },
  navBtnDisabled: { opacity: 0.45 },
  navBtnPrevText: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  navBtnPrevTextDisabled: { color: colors.faint },
  navBtnNext: {
    flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: colors.yellow, paddingVertical: 16, borderRadius: radius.pill, ...shadowSmall,
  },
  navBtnNextText: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
});
