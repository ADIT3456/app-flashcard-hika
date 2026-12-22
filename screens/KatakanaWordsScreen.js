// screens/KatakanaWordsScreen.js
// Latihan Katakana dengan Kata-kata Familiar Serapan (word_examples)

import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../components/theme';
import { ScreenHeader, SectionHeader } from '../components/ui';
import Mascot from '../components/Mascot';
import { speakJapanese, stopSpeaking } from '../utils/speech';
import { getKatakanaWithExamples } from '../db';

export default function KatakanaWordsScreen({ navigation }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const items = await getKatakanaWithExamples();
        if (active) {
          setData(items);
          setLoading(false);
        }
      } catch (err) {
        console.warn('Error loading katakana words:', err);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const playSound = (text) => {
    stopSpeaking();
    speakJapanese(text);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.blue} />
          <Text style={styles.loadingText}>Memuat kata-kata Katakana...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerWrap}>
        <ScreenHeader title="Katakana Serapan" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Intro Card */}
        <View style={styles.introCard}>
          <View style={styles.introCircle} />
          <View style={{ flex: 1, minWidth: 0, zIndex: 1 }}>
            <Text style={styles.introKicker}>GAIRAIGO</Text>
            <Text style={styles.introTitle}>Katakana Serapan</Text>
            <Text style={styles.introDesc}>
              Huruf Katakana paling mudah dihafal lewat kata-kata serapan yang sudah kamu kenal dalam bahasa sehari-hari.
            </Text>
          </View>
          <Mascot size={84} />
        </View>

        <SectionHeader
          title="Huruf & Contoh Kata"
          subtitle={`${data.length} huruf · ketuk tombol suara untuk mendengar pengucapan aslinya.`}
        />

        <View style={styles.list}>
          {data.map((item) => (
            <View key={item.key} style={styles.card}>
              {/* Left Column: Big Katakana Char */}
              <TouchableOpacity
                style={styles.charBox}
                onPress={() => playSound(item.char)}
                activeOpacity={0.7}
                accessibilityLabel={`Dengarkan huruf ${item.romaji}`}
              >
                <Text style={styles.charText}>{item.char}</Text>
                <Text style={styles.charRomaji}>{item.romaji}</Text>
                <View style={styles.soundMini}>
                  <Feather name="volume-2" size={12} color={colors.blue} />
                </View>
              </TouchableOpacity>

              {/* Right Column: Word Examples */}
              <View style={styles.examplesCol}>
                {item.examples && item.examples.length > 0 ? (
                  item.examples.map((ex, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={styles.exampleRow}
                      onPress={() => playSound(ex.word)}
                      activeOpacity={0.75}
                      accessibilityLabel={`Dengarkan kata ${ex.romaji}`}
                    >
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={styles.wordTitleRow}>
                          <Text style={styles.exampleWord}>{ex.word}</Text>
                          <Text style={styles.exampleRomaji}>({ex.romaji})</Text>
                        </View>
                        <Text style={styles.exampleMeaning}>{ex.meaning}</Text>
                      </View>
                      <View style={styles.audioPill}>
                        <Feather name="volume-2" size={17} color={colors.blue} />
                      </View>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.noExample}>Contoh belum tersedia</Text>
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  headerWrap: { paddingHorizontal: 20, paddingTop: 14 },
  body: { paddingHorizontal: 20, paddingBottom: TAB_BAR_CLEARANCE },

  introCard: {
    backgroundColor: colors.blue,
    borderRadius: 32,
    padding: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 26,
    overflow: 'hidden',
    ...shadow,
  },
  introCircle: {
    position: 'absolute', right: -50, top: -70, width: 190, height: 190,
    borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.14)',
  },
  introKicker: {
    fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.yellow, letterSpacing: 1.2, marginBottom: 7,
  },
  introTitle: {
    fontSize: 23, lineHeight: 29, fontWeight: '800',
    fontFamily: 'Figtree_800ExtraBold', color: colors.white,
  },
  introDesc: {
    fontSize: 13, lineHeight: 19, fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold', color: '#D6E4FF', marginTop: 8,
  },

  list: { gap: 12 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    ...shadowSmall,
  },
  charBox: {
    width: 72,
    height: 84,
    backgroundColor: colors.lightBlue,
    borderRadius: radius.cardSmall,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  charText: {
    fontSize: 36,
    fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.blue,
    includeFontPadding: false,
  },
  charRomaji: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  soundMini: {
    position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center',
  },

  examplesCol: { flex: 1, minWidth: 0, gap: 8 },
  exampleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
  },
  wordTitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 2 },
  exampleWord: { fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  exampleRomaji: { fontSize: 12, color: colors.blue, fontWeight: '600', fontFamily: 'Figtree_600SemiBold' },
  exampleMeaning: {
    fontSize: 12, lineHeight: 17, color: colors.muted,
    fontWeight: '500', fontFamily: 'Figtree_500Medium',
  },
  audioPill: {
    backgroundColor: colors.lightBlue,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  noExample: { fontSize: 12, color: colors.faint, fontStyle: 'italic' },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loadingText: {
    marginTop: 14, fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold',
    color: colors.muted, textAlign: 'center',
  },
});
