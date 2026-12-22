// screens/JLPT/JLPTResultScreen.js
// Hasil simulasi JLPT + pembahasan — tampilan mengikuti flashcard Kana (preview 02)

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { getKotobaById } from '../../data/kotoba';
import { colors, radius, shadow, shadowSmall } from '../../components/theme';
import { ProgressBar, PillButton, SectionHeader } from '../../components/ui';
import Mascot from '../../components/Mascot';

export default function JLPTResultScreen({ route, navigation }) {
  const {
    level = 'N5',
    questions = [],
    userAnswers = {},
    correctCount = 0,
    totalCount = 10,
    timeSpent = 0,
  } = route?.params || {};

  const percent = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const isPassed = percent >= 60;
  const wrongCount = Math.max(totalCount - correctCount, 0);

  // Section breakdown
  const sectionStats = {};
  questions.forEach((q, idx) => {
    if (!sectionStats[q.section]) sectionStats[q.section] = { total: 0, correct: 0 };
    sectionStats[q.section].total++;
    if (userAnswers[idx] === q.answerIndex) sectionStats[q.section].correct++;
  });

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${s}s`;
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerWrap}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('JLPTHome')}
            accessibilityLabel="Selesai, kembali ke menu JLPT"
          >
            <Feather name="x" size={22} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>Hasil Simulasi {level}</Text>
          <View style={[styles.percentPill, { backgroundColor: isPassed ? colors.mint : colors.pink }]}>
            <Text style={[styles.percentPillText, { color: isPassed ? colors.greenDark : colors.rose }]}>
              {percent}%
            </Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Kartu lulus / belum lulus */}
        <View style={[styles.resultCard, { backgroundColor: isPassed ? colors.mint : colors.pink }]}>
          <View style={styles.decorCircle} />
          <Mascot size={118} />
          <View style={[styles.passBadge, { backgroundColor: isPassed ? colors.green : colors.rose }]}>
            <Feather name={isPassed ? 'award' : 'book-open'} size={15} color={colors.white} />
            <Text style={styles.passBadgeText}>{isPassed ? 'LULUS · 合格' : 'BELUM LULUS · 不合格'}</Text>
          </View>
          <Text style={styles.resultSub}>
            {isPassed
              ? 'Selamat! Skor kamu telah melampaui batas standar kelulusan.'
              : 'Jangan berkecil hati, pelajari kembali topik yang masih lemah.'}
          </Text>

          <View style={styles.scoreRow}>
            <View style={styles.scoreItem}>
              <Text style={[styles.scoreBig, { color: colors.blue }]}>{percent}%</Text>
              <Text style={styles.scoreLabel}>Akurasi</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.scoreItem}>
              <Text style={[styles.scoreBig, { color: colors.greenDark }]}>{correctCount}/{totalCount}</Text>
              <Text style={styles.scoreLabel}>Soal Benar</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.scoreItem}>
              <Text style={[styles.scoreBig, { color: colors.rose }]}>{wrongCount}</Text>
              <Text style={styles.scoreLabel}>Perlu Ulang</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.scoreItem}>
              <Text style={[styles.scoreBig, { color: '#B7791F' }]}>{formatTime(timeSpent)}</Text>
              <Text style={styles.scoreLabel}>Waktu</Text>
            </View>
          </View>
        </View>

        {/* Analisis per bagian */}
        <SectionHeader title="Analisis Per Bagian" />
        <View style={styles.breakdownCard}>
          {Object.entries(sectionStats).map(([sec, stat], i, arr) => {
            const secPercent = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
            return (
              <View key={sec} style={[styles.breakdownItem, i < arr.length - 1 && styles.breakdownItemGap]}>
                <View style={styles.breakdownTop}>
                  <Text style={styles.breakdownName}>{sec.replace('_', ' ').toUpperCase()}</Text>
                  <Text style={styles.breakdownScore}>{stat.correct}/{stat.total} ({secPercent}%)</Text>
                </View>
                <ProgressBar
                  percent={secPercent}
                  height={9}
                  color={secPercent >= 60 ? colors.green : colors.rose}
                />
              </View>
            );
          })}
        </View>

        {/* Review jawaban & pembahasan */}
        <SectionHeader title="Review & Pembahasan" subtitle={`${questions.length} soal`} />
        <View style={styles.reviewList}>
          {questions.map((q, idx) => {
            const userChoice = userAnswers[idx];
            const correctIdx = q.answerIndex !== undefined ? q.answerIndex : q.correct_index;
            const isCorrect = userChoice === correctIdx;
            const secName = (q.section || 'General').replace('_', ' ').toUpperCase();
            return (
              <View key={q.id || idx} style={styles.reviewCard}>
                <View style={styles.reviewCardHeader}>
                  <View style={styles.reviewNumChip}>
                    <Text style={styles.reviewNumText}>No. {idx + 1} · {secName}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: isCorrect ? colors.mint : colors.pink }]}>
                    <Feather
                      name={isCorrect ? 'check-circle' : 'x-circle'}
                      size={14}
                      color={isCorrect ? colors.greenDark : colors.rose}
                    />
                    <Text style={[styles.statusText, { color: isCorrect ? colors.greenDark : colors.rose }]}>
                      {isCorrect ? 'Benar' : 'Salah'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.reviewQuestion}>{q.question || q.questionText}</Text>

                <View style={styles.answerBox}>
                  <View style={styles.answerRow}>
                    <Text style={styles.answerLabel}>Jawabanmu</Text>
                    <Text style={[styles.answerValue, { color: isCorrect ? colors.greenDark : colors.rose }]}>
                      {userChoice !== undefined && q.options ? q.options[userChoice] : 'Tidak dijawab'}
                    </Text>
                  </View>
                  {!isCorrect && (
                    <View style={styles.answerRow}>
                      <Text style={styles.answerLabel}>Kunci Jawaban</Text>
                      <Text style={[styles.answerValue, { color: colors.greenDark }]}>
                        {q.options ? q.options[correctIdx] : '-'}
                      </Text>
                    </View>
                  )}
                </View>

                {!!q.explanation && (
                  <View style={styles.explanationBox}>
                    <View style={styles.explanationHeader}>
                      <Feather name="book-open" size={15} color={colors.blue} />
                      <Text style={styles.explanationTitle}>Pembahasan</Text>
                    </View>
                    <Text style={styles.explanationText}>{q.explanation}</Text>
                  </View>
                )}

                {/* Kosakata terkait */}
                {q.relatedVocabulary && q.relatedVocabulary.length > 0 && (
                  <View style={styles.relatedBox}>
                    <Text style={styles.relatedTitle}>Pelajari kosakata di Kotoba:</Text>
                    <View style={styles.relatedChips}>
                      {q.relatedVocabulary.map((wordId) => {
                        const w = getKotobaById(wordId);
                        if (!w) return null;
                        return (
                          <TouchableOpacity
                            key={wordId}
                            style={styles.relatedChip}
                            activeOpacity={0.85}
                            onPress={() => navigation.navigate('KotobaDetail', { wordId: w.id })}
                          >
                            <Text style={styles.relatedChipText}>
                              {w.word} ({w.meaning_id})
                            </Text>
                            <Feather name="arrow-up-right" size={14} color={colors.blue} />
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        <PillButton
          label="Kembali ke Menu JLPT"
          icon="home"
          style={styles.bottomBtn}
          onPress={() => navigation.navigate('JLPTHome')}
        />
        <PillButton
          label="Lihat Progres JLPT"
          icon="bar-chart-2"
          variant="white"
          style={styles.bottomBtn}
          onPress={() => navigation.navigate('JLPTProgress')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  headerWrap: { paddingHorizontal: 20, paddingTop: 14 },
  header: { flexDirection: 'row', alignItems: 'center' },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  headerTitle: { flex: 1, minWidth: 0, textAlign: 'center', fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, paddingHorizontal: 8 },
  percentPill: { paddingHorizontal: 14, paddingVertical: 11, borderRadius: radius.pill, flexShrink: 0 },
  percentPillText: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },

  body: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32 },

  resultCard: {
    borderRadius: 32, padding: 22, alignItems: 'center',
    marginBottom: 26, overflow: 'hidden', ...shadow,
  },
  decorCircle: { position: 'absolute', top: -80, right: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.45)' },
  passBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: radius.pill, marginTop: 12,
  },
  passBadgeText: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white },
  resultSub: {
    fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold',
    color: colors.muted, textAlign: 'center', lineHeight: 19, marginTop: 12, marginBottom: 18,
  },
  scoreRow: {
    flexDirection: 'row', alignSelf: 'stretch', alignItems: 'center',
    backgroundColor: colors.white, borderRadius: 24, paddingVertical: 16, paddingHorizontal: 6,
  },
  scoreItem: { flex: 1, minWidth: 0, alignItems: 'center' },
  scoreBig: { fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', marginBottom: 3 },
  scoreLabel: { fontSize: 11, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, textAlign: 'center' },
  divider: { width: 1, height: 32, backgroundColor: colors.line },

  breakdownCard: { backgroundColor: colors.white, borderRadius: 28, padding: 20, marginBottom: 26, ...shadowSmall },
  breakdownItemGap: { marginBottom: 18 },
  breakdownTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 9 },
  breakdownName: { flex: 1, minWidth: 0, fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  breakdownScore: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.muted },

  reviewList: { gap: 14, marginBottom: 22 },
  reviewCard: { backgroundColor: colors.white, borderRadius: 28, padding: 19, ...shadowSmall },
  reviewCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 },
  reviewNumChip: { flexShrink: 1, backgroundColor: colors.lightBlue, paddingHorizontal: 13, paddingVertical: 8, borderRadius: radius.pill },
  reviewNumText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, paddingVertical: 8, borderRadius: radius.pill, flexShrink: 0 },
  statusText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  reviewQuestion: { fontSize: 16, fontWeight: '700', color: colors.ink, lineHeight: 26, marginBottom: 14 },
  answerBox: { backgroundColor: colors.bg, borderRadius: 20, padding: 15, gap: 9, marginBottom: 12 },
  answerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  answerLabel: { width: 104, flexShrink: 0, fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, lineHeight: 20 },
  answerValue: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '700', lineHeight: 20 },
  explanationBox: { backgroundColor: colors.lightBlue, borderRadius: 20, padding: 15 },
  explanationHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 7 },
  explanationTitle: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.navy },
  explanationText: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: '#2E3D66', lineHeight: 20 },

  relatedBox: { marginTop: 14 },
  relatedTitle: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue, marginBottom: 9 },
  relatedChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  relatedChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: colors.lightBlue, paddingVertical: 9, paddingHorizontal: 13, borderRadius: radius.pill,
  },
  relatedChipText: { fontSize: 12, fontWeight: '700', color: colors.blue },

  bottomBtn: { marginBottom: 12 },
});
