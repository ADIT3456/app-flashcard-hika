// screens/LessonPathScreen.js
// Peta Jalur Belajar ala Duolingo: node zigzag per unit, maskot teman terpilih.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../components/theme';
import { ProgressBar } from '../components/ui';
import Mascot from '../components/Mascot';
import { getCompanion } from '../components/companions';
import { getProfileSummary, getLessonProgressMap } from '../db';
import { LESSON_UNITS, ALL_LESSONS, TOTAL_LESSONS, getActiveLesson } from '../data/lessons';

const OFFSETS = [0, 58, 92, 58, 0, -58, -92, -58];

function StatPill({ icon, value, color }) {
  return (
    <View style={styles.statPill}>
      <Feather name={icon} size={17} color={color} />
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function LessonNode({ lesson, state, offset, onPress }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (state !== 'active') return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.09, duration: 650, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [state, pulse]);

  const done = state === 'done';
  const active = state === 'active';
  const locked = state === 'locked';
  return (
    <View style={[styles.nodeWrap, { transform: [{ translateX: offset }] }]}>
      {active && (
        <View style={styles.startLabel}>
          <Text style={styles.startLabelText}>MULAI</Text>
        </View>
      )}
      <Animated.View style={{ transform: [{ scale: active ? pulse : 1 }] }}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onPress}
          accessibilityLabel={`${lesson.title}${locked ? ', terkunci' : done ? ', selesai' : ''}`}
          style={[
            styles.node,
            { backgroundColor: locked ? '#D7E2F5' : lesson.color },
            active && styles.nodeActive,
          ]}
        >
          <View style={styles.nodeInner}>
            <Feather
              name={done ? 'check' : locked ? 'lock' : lesson.icon}
              size={30}
              color={locked ? colors.faint : colors.white}
            />
          </View>
        </TouchableOpacity>
      </Animated.View>
      <Text style={[styles.nodeTitle, locked && { color: colors.faint }]} numberOfLines={2}>
        {lesson.title}
      </Text>
    </View>
  );
}

export default function LessonPathScreen({ navigation }) {
  const [profile, setProfile] = useState({ streak: 0, totalXp: 0, companionId: 'hika' });
  const [progressMap, setProgressMap] = useState({});

  const load = useCallback(() => {
    getProfileSummary().then(setProfile).catch(console.warn);
    getLessonProgressMap().then(setProgressMap).catch(console.warn);
  }, []);
  useFocusEffect(load);

  const activeLesson = getActiveLesson(progressMap);
  const completedCount = ALL_LESSONS.filter((l) => progressMap[l.id]).length;
  const companion = getCompanion(profile.companionId);
  let nodeIndex = 0;

  const openLesson = (lesson, state) => {
    if (state === 'locked') {
      Alert.alert('Masih terkunci', 'Selesaikan pelajaran sebelumnya dulu untuk membuka pelajaran ini.');
      return;
    }
    navigation.navigate('Lesson', { lessonId: lesson.id });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Header statistik */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} activeOpacity={0.85} onPress={() => navigation.goBack()} accessibilityLabel="Kembali">
            <Feather name="arrow-left" size={22} color={colors.ink} />
          </TouchableOpacity>
          <View style={styles.statsRow}>
            <StatPill icon="droplet" value={profile.streak || 0} color={colors.orange} />
            <StatPill icon="zap" value={(profile.totalXp || 0).toLocaleString('id-ID')} color="#C98A00" />
            <StatPill icon="heart" value={5} color={colors.rose} />
          </View>
        </View>

        <Text style={styles.title}>Jalur Belajar</Text>
        <Text style={styles.subtitle}>
          {activeLesson
            ? `${completedCount} dari ${TOTAL_LESSONS} pelajaran selesai · lanjutkan perjalananmu`
            : 'Semua pelajaran selesai. Luar biasa!'}
        </Text>
        <View style={{ marginBottom: 22 }}>
          <ProgressBar percent={(completedCount / TOTAL_LESSONS) * 100} color={colors.green} height={10} />
        </View>

        {LESSON_UNITS.map((unit) => {
          const unitDone = unit.lessons.filter((l) => progressMap[l.id]).length;
          return (
            <View key={unit.id} style={styles.unitBlock}>
              <View style={[styles.unitCard, { backgroundColor: unit.color }]}>
                <View style={styles.unitCircle} />
                <View style={{ flex: 1, minWidth: 0, zIndex: 1 }}>
                  <Text style={styles.unitKicker}>UNIT {unit.number} · {unitDone}/{unit.lessons.length} SELESAI</Text>
                  <Text style={styles.unitTitle}>{unit.title}</Text>
                  <Text style={styles.unitSub}>{unit.subtitle}</Text>
                </View>
                <View style={styles.unitIcon}>
                  <Feather name={unit.icon} size={26} color={colors.white} />
                </View>
              </View>

              <View style={styles.pathArea}>
                {unit.lessons.map((lesson) => {
                  const offset = OFFSETS[nodeIndex % OFFSETS.length];
                  nodeIndex += 1;
                  const state = progressMap[lesson.id]
                    ? 'done'
                    : activeLesson && lesson.id === activeLesson.id
                      ? 'active'
                      : 'locked';
                  return (
                    <View key={lesson.id} style={styles.nodeRow}>
                      {state === 'active' && (
                        <View style={[styles.mascotSide, offset >= 0 ? styles.mascotLeft : styles.mascotRight]}>
                          <Mascot size={92} variant={companion.id} />
                          <View style={styles.bubble}>
                            <Text style={styles.bubbleText}>Ayo, satu pelajaran lagi!</Text>
                          </View>
                        </View>
                      )}
                      <LessonNode
                        lesson={lesson}
                        state={state}
                        offset={offset}
                        onPress={() => openLesson(lesson, state)}
                      />
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}

        <View style={styles.finishCard}>
          <Mascot size={96} variant={companion.id} />
          <Text style={styles.finishTitle}>
            {activeLesson ? 'Terus melangkah, sedikit demi sedikit' : 'Jalur selesai, kamu hebat!'}
          </Text>
          <Text style={styles.finishDesc}>
            Selesaikan pelajaran untuk membuka node berikutnya, menjaga streak, dan mengumpulkan XP.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: TAB_BAR_CLEARANCE },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  statsRow: { flexDirection: 'row', gap: 9 },
  statPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill, ...shadowSmall },
  statValue: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  title: { fontSize: 30, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  subtitle: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 4, marginBottom: 14, lineHeight: 19 },
  unitBlock: { marginBottom: 30 },
  unitCard: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 28, padding: 20, overflow: 'hidden', ...shadow },
  unitCircle: { position: 'absolute', right: -40, top: -60, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.15)' },
  unitKicker: { fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: 'rgba(255,255,255,0.85)', letterSpacing: 0.8 },
  unitTitle: { fontSize: 22, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white, marginTop: 3 },
  unitSub: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: 'rgba(255,255,255,0.92)', marginTop: 2 },
  unitIcon: { width: 56, height: 56, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  pathArea: { paddingTop: 26 },
  nodeRow: { alignItems: 'center', marginBottom: 22, minHeight: 118, justifyContent: 'center' },
  nodeWrap: { alignItems: 'center', width: 150 },
  startLabel: { backgroundColor: colors.white, borderWidth: 2, borderColor: colors.line, paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill, marginBottom: 8, ...shadowSmall },
  startLabelText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue, letterSpacing: 0.8 },
  node: { width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 7, borderBottomColor: 'rgba(15,27,61,0.22)', ...shadowSmall },
  nodeActive: { borderWidth: 4, borderColor: colors.yellow, borderBottomWidth: 7 },
  nodeInner: { alignItems: 'center', justifyContent: 'center' },
  nodeTitle: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, textAlign: 'center', marginTop: 9, lineHeight: 17 },
  mascotSide: { position: 'absolute', top: 6, alignItems: 'center', width: 118 },
  mascotLeft: { left: -6 },
  mascotRight: { right: -6 },
  bubble: { backgroundColor: colors.white, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 7, marginTop: 2, ...shadowSmall },
  bubbleText: { fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, textAlign: 'center' },
  finishCard: { backgroundColor: colors.white, borderRadius: 30, padding: 22, alignItems: 'center', ...shadow },
  finishTitle: { fontSize: 18, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, textAlign: 'center', marginTop: 10 },
  finishDesc: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, textAlign: 'center', lineHeight: 19, marginTop: 5 },
});
