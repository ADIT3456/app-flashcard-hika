// screens/Kotoba/KotobaListScreen.js
// Pusat Kosakata: Kurikulum 50 Bab Minna no Nihongo (SQLite) & 1000 Kosakata Tematik

import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  FlatList, StyleSheet, Modal, ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { ALL_KOTOBA, filterKotoba, getKotobaCategories } from '../../data/kotoba';
import {
  getNamespaceData,
  getFavoritesList,
  toggleFavorite,
  calculateMastery,
  MASTERY_CONFIG,
} from '../../utils/mastery';
import { getContentUnits, getVocabProgressSummary } from '../../db';
import { speakJapanese, stopSpeaking } from '../../utils/speech';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../../components/theme';
import { ProgressBar, Segmented } from '../../components/ui';

export default function KotobaListScreen({ navigation }) {
  const isFocused = useIsFocused();
  const [activeTab, setActiveTab] = useState('minna'); // 'minna' | 'thematic'

  // Minna 50 Chapters States
  const [minnaUnits, setMinnaUnits] = useState([]);
  const [minnaLoading, setMinnaLoading] = useState(true);
  const [minnaLevel, setMinnaLevel] = useState('all'); // 'all' | 'n5' | 'n4'
  const [minnaStats, setMinnaStats] = useState({ mastered: 0, total: 0, percentage: 0 });

  // Thematic States
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedLevel, setSelectedLevel] = useState('all'); // 'all' | 'N5' | 'N4'
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [masteryFilter, setMasteryFilter] = useState('all');
  const [masteryData, setMasteryData] = useState({});
  const [favoritesMap, setFavoritesMap] = useState({});
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  const categories = useMemo(() => getKotobaCategories(), []);

  // Kata Hari Ini: dipilih deterministik dari data asli berdasarkan tanggal.
  const wordOfDay = useMemo(() => {
    if (!ALL_KOTOBA.length) return null;
    const now = new Date();
    const dayIndex = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    return ALL_KOTOBA[dayIndex % ALL_KOTOBA.length];
  }, []);

  const refreshAll = async () => {
    try {
      // 1. Minna Units from SQLite
      const units = await getContentUnits('vocab');
      setMinnaUnits(units);
      const vStats = await getVocabProgressSummary();
      setMinnaStats(vStats);
      setMinnaLoading(false);

      // 2. Thematic Data
      const mData = await getNamespaceData('kotoba');
      const fData = await getFavoritesList();
      setMasteryData(mData || {});
      setFavoritesMap(fData || {});
    } catch (err) {
      console.warn('Error refreshing kotoba:', err);
    }
  };

  useEffect(() => {
    if (isFocused) {
      refreshAll();
    }
  }, [isFocused]);

  // Filtered Minna Units
  const filteredMinnaUnits = useMemo(() => {
    return minnaUnits.filter((u) => {
      const matchSearch =
        u.title.toLowerCase().includes(search.toLowerCase()) ||
        u.level_or_bab.toLowerCase().includes(search.toLowerCase());

      const babNum = parseInt(u.level_or_bab.replace(/\D/g, ''), 10) || 0;
      let matchLevel = true;
      if (minnaLevel === 'n5') matchLevel = babNum <= 25;
      if (minnaLevel === 'n4') matchLevel = babNum > 25;

      return matchSearch && matchLevel;
    });
  }, [minnaUnits, search, minnaLevel]);

  // Filtered Thematic Words
  const filteredWords = useMemo(() => {
    return filterKotoba({
      category: selectedCategory,
      level: selectedLevel,
      search,
      isFavorite: onlyFavorites,
      favoritesMap,
      masteryMap: masteryData,
      masteryFilter,
    });
  }, [selectedCategory, selectedLevel, search, onlyFavorites, favoritesMap, masteryData, masteryFilter]);

  // Thematic stats
  const thematicStats = useMemo(() => {
    let mastered = 0;
    ALL_KOTOBA.forEach((w) => {
      if (calculateMastery(masteryData[w.id]) === 'mastered') mastered++;
    });
    const total = ALL_KOTOBA.length;
    const percent = Math.round((mastered / total) * 100);
    return { mastered, total, percent };
  }, [masteryData]);

  const handleToggleFav = async (wordId) => {
    const isFav = await toggleFavorite(wordId);
    setFavoritesMap((prev) => {
      const next = { ...prev };
      if (isFav) next[wordId] = true;
      else delete next[wordId];
      return next;
    });
  };

  const renderMinnaUnit = ({ item }) => (
    <View style={styles.minnaCard}>
      <View style={styles.minnaCardHeader}>
        <View style={styles.minnaBabBadge}>
          <Text style={styles.minnaBabText}>{item.level_or_bab}</Text>
        </View>
        <Text style={styles.minnaWordCount}>
          {item.sort_order <= 25 ? 'Level N5' : 'Level N4'} · {item.word_count || 5} kosakata
        </Text>
      </View>

      <Text style={styles.minnaTitle}>{item.title}</Text>

      <View style={styles.minnaBtnRow}>
        <TouchableOpacity
          style={styles.minnaDetailBtn}
          onPress={() => navigation.navigate('MinnaChapterDetail', {
            unitId: item.id,
            bab: item.level_or_bab,
            title: item.title,
          })}
          activeOpacity={0.8}
        >
          <Feather name="book-open" size={16} color={colors.blue} /><Text style={styles.minnaDetailBtnText}>Materi</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.minnaFlashcardBtn}
          onPress={() => navigation.navigate('MinnaFlashcard', {
            unitId: item.id,
            bab: item.level_or_bab,
            title: item.title,
            mode: 'sequential',
          })}
          activeOpacity={0.8}
        >
          <Feather name="layers" size={16} color={colors.ink} /><Text style={styles.minnaFlashcardBtnText}>Kartu</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.minnaQuizBtn}
          onPress={() => navigation.navigate('MinnaQuiz', {
            unitId: item.id,
            bab: item.level_or_bab,
            title: item.title,
          })}
          activeOpacity={0.8}
        >
          <Feather name="edit-3" size={16} color={colors.rose} /><Text style={styles.minnaQuizBtnText}>Tes</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderThematicWord = ({ item }) => {
    const itemMastery = calculateMastery(masteryData[item.id]);
    const config = MASTERY_CONFIG[itemMastery];
    const isFav = !!favoritesMap[item.id];

    return (
      <TouchableOpacity
        style={styles.wordCard}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('KotobaDetail', { wordId: item.id })}
      >
        <View style={styles.wordMain}>
          <View style={styles.wordTopRow}>
            <Text style={styles.wordKanji}>{item.word}</Text>
            <View style={styles.badgeGroup}>
              <View style={styles.levelBadge}>
                <Text style={styles.levelBadgeText}>{item.level}</Text>
              </View>
              <View style={[styles.masteryPill, { backgroundColor: config.bg }]}>
                <Text style={[styles.masteryPillText, { color: config.color }]}>
                  {config.label}
                </Text>
              </View>
            </View>
          </View>
          <Text style={styles.wordReading}>{item.reading} • <Text style={styles.wordRomaji}>{item.romaji}</Text></Text>
          <Text style={styles.wordMeaning} numberOfLines={1}>{item.meaning_id}</Text>
        </View>

        <TouchableOpacity
          style={styles.favBtn}
          onPress={() => handleToggleFav(item.id)}
          hitSlop={8}
        >
          <Feather name="bookmark" size={21} color={isFav ? colors.amber : colors.faint} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const listHeader = (
    <View>
      {activeTab === 'minna' ? (
        <>
          <View style={styles.progressCard}>
            <View style={styles.progressTop}>
              <Text style={styles.progressHeading}>Kurikulum Minna no Nihongo</Text>
              <Text style={styles.progressPercent}>{minnaStats.percentage}% mahir</Text>
            </View>
            <ProgressBar percent={minnaStats.percentage} />
            <Text style={styles.progressSubtext}>
              Mencakup Bab 1–25 (N5 Dasar) & Bab 26–50 (N4 Pra-Menengah)
            </Text>
          </View>

          {!!wordOfDay && (
            <View style={styles.wordDayCard}>
              <View style={styles.wordDayCircle} />
              <Text style={styles.wordDayKicker}>KATA HARI INI</Text>
              <View style={styles.wordDayRow}>
                <Text style={styles.wordDayKanji}>{wordOfDay.word}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.wordDayReading}>{wordOfDay.reading} · {wordOfDay.romaji}</Text>
                  <Text style={styles.wordDayMeaning}>{wordOfDay.meaning_id}</Text>
                  {!!wordOfDay.example_jp && (
                    <Text style={styles.wordDayExample} numberOfLines={2}>
                      {wordOfDay.example_jp}{wordOfDay.example_id ? ` · ${wordOfDay.example_id}` : ''}
                    </Text>
                  )}
                </View>
                <View style={styles.wordDayActions}>
                  <TouchableOpacity
                    style={styles.wordDayAudio}
                    activeOpacity={0.8}
                    onPress={() => { stopSpeaking(); speakJapanese(wordOfDay.reading || wordOfDay.word); }}
                  >
                    <Feather name="volume-2" size={20} color="#C98A00" />
                  </TouchableOpacity>
                  <TouchableOpacity activeOpacity={0.8} onPress={() => handleToggleFav(wordOfDay.id)} hitSlop={8}>
                    <Feather name="bookmark" size={23} color={favoritesMap[wordOfDay.id] ? colors.amber : '#D9A62E'} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          <View style={styles.grandQuizCard}>
            <View style={styles.grandQuizCircle} />
            <Text style={styles.grandQuizKicker}>TES HAFALAN</Text>
            <Text style={styles.grandQuizTitle}>Tes Hafalan Bab 1–50</Text>
            <Text style={styles.grandQuizDesc}>Uji hafalan kosakata dengan pilihan ganda acak.</Text>
            <View style={styles.grandQuizBtnRow}>
              <TouchableOpacity style={styles.grandQuizBtnSub} activeOpacity={0.85} onPress={() => navigation.navigate('MinnaQuiz', { scope: 'n5' })}>
                <Text style={styles.grandQuizBtnSubText}>N5 · 1–25</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.grandQuizBtnSub, styles.grandQuizBtnGhost]} activeOpacity={0.85} onPress={() => navigation.navigate('MinnaQuiz', { scope: 'n4' })}>
                <Text style={[styles.grandQuizBtnSubText, { color: colors.white }]}>N4 · 26–50</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.grandQuizBtnAll} activeOpacity={0.85} onPress={() => navigation.navigate('MinnaQuiz', { scope: 'all_50' })}>
                <Text style={styles.grandQuizBtnAllText}>Semua</Text>
                <Feather name="arrow-right" size={17} color={colors.ink} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.countRow}>
            <Text style={styles.countTitle}>Daftar Bab</Text>
            <Text style={styles.countText}>{filteredMinnaUnits.length} bab · N5–N4</Text>
          </View>
        </>
      ) : (
        <>
          <View style={styles.progressCard}>
            <View style={styles.progressTop}>
              <Text style={styles.progressHeading}>1000 Kosakata Tematik</Text>
              <Text style={styles.progressPercent}>{thematicStats.percent}% mahir</Text>
            </View>
            <ProgressBar percent={thematicStats.percent} />
            <Text style={styles.progressSubtext}>
              {thematicStats.mastered}/{thematicStats.total} kata · 30 kategori tematik N5 & N4
            </Text>
          </View>
          <View style={styles.countRow}>
            <Text style={styles.countTitle}>Daftar Kata</Text>
            <Text style={styles.countText}>{filteredWords.length} kata</Text>
          </View>
        </>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Kotoba</Text>
          <Text style={styles.headerSub}>Kamus & materi kosakata</Text>
        </View>
        <TouchableOpacity
          style={styles.bookmarkBtn}
          activeOpacity={0.8}
          onPress={() => { setActiveTab('thematic'); setOnlyFavorites((v) => !v); }}
        >
          <Feather name="bookmark" size={22} color={onlyFavorites ? colors.amber : colors.ink} />
        </TouchableOpacity>
      </View>

      <View style={styles.segmentedWrap}>
        <Segmented
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { id: 'minna', label: '50 Bab Minna' },
            { id: 'thematic', label: '1000 Tematik' },
          ]}
        />
      </View>

      <View style={styles.searchContainer}>
        <Feather name="search" size={18} color={colors.faint} />
        <TextInput
          style={styles.searchInput}
          placeholder={activeTab === 'minna' ? 'Cari judul bab atau topik...' : 'Cari kanji, reading, romaji, arti...'}
          placeholderTextColor={colors.faint}
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
        />
      </View>

      {activeTab === 'minna' ? (
        <View style={styles.filterBar}>
          {[
            { id: 'all', label: 'Semua (50 Bab)' },
            { id: 'n5', label: 'N5 (Bab 1-25)' },
            { id: 'n4', label: 'N4 (Bab 26-50)' },
          ].map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.filterChip, minnaLevel === item.id && styles.filterChipActive]}
              onPress={() => setMinnaLevel(item.id)}
            >
              <Text style={[styles.filterChipText, minnaLevel === item.id && styles.filterChipTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={styles.filterBar}>
          <TouchableOpacity
            style={[styles.filterChip, selectedCategory !== 'all' && styles.filterChipActive]}
            onPress={() => setShowCategoryModal(true)}
          >
            <Text style={[styles.filterChipText, selectedCategory !== 'all' && styles.filterChipTextActive]}>
              {selectedCategory === 'all' ? 'Semua Kategori' : categories.find((c) => c.id === selectedCategory)?.labelID || 'Kategori'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChipSmall, selectedLevel === 'N5' && styles.filterChipActive]}
            onPress={() => setSelectedLevel(selectedLevel === 'N5' ? 'all' : 'N5')}
          >
            <Text style={[styles.filterChipText, selectedLevel === 'N5' && styles.filterChipTextActive]}>N5</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChipSmall, selectedLevel === 'N4' && styles.filterChipActive]}
            onPress={() => setSelectedLevel(selectedLevel === 'N4' ? 'all' : 'N4')}
          >
            <Text style={[styles.filterChipText, selectedLevel === 'N4' && styles.filterChipTextActive]}>N4</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChipSmall, onlyFavorites && styles.filterChipActive]}
            onPress={() => setOnlyFavorites(!onlyFavorites)}
          >
            <Feather name="bookmark" size={15} color={onlyFavorites ? colors.blue : colors.muted} />
          </TouchableOpacity>
        </View>
      )}

      {activeTab === 'minna' ? (
        minnaLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.blue} />
          </View>
        ) : (
          <FlatList
            data={filteredMinnaUnits}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderMinnaUnit}
            ListHeaderComponent={listHeader}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )
      ) : (
        <FlatList
          data={filteredWords}
          keyExtractor={(item) => item.id}
          renderItem={renderThematicWord}
          ListHeaderComponent={listHeader}
          contentContainerStyle={styles.listContent}
          initialNumToRender={20}
          maxToRenderPerBatch={25}
          windowSize={10}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Category Modal for Thematic */}
      <Modal visible={showCategoryModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Kategori (30 Tema)</Text>
              <TouchableOpacity onPress={() => setShowCategoryModal(false)}>
                <Text style={styles.modalCloseText}>Tutup ✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 400 }}>
              <TouchableOpacity
                style={[styles.catOption, selectedCategory === 'all' && styles.catOptionActive]}
                onPress={() => {
                  setSelectedCategory('all');
                  setShowCategoryModal(false);
                }}
              >
                <Text style={[styles.catOptionText, selectedCategory === 'all' && styles.catOptionTextActive]}>
                  📁 Semua Kategori
                </Text>
              </TouchableOpacity>
              {categories.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.catOption, selectedCategory === c.id && styles.catOptionActive]}
                  onPress={() => {
                    setSelectedCategory(c.id);
                    setShowCategoryModal(false);
                  }}
                >
                  <Text style={[styles.catOptionText, selectedCategory === c.id && styles.catOptionTextActive]}>
                    {c.icon} {c.labelID} ({c.labelJP})
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16,
    flexDirection: 'row', alignItems: 'center',
  },
  headerTitle: { fontSize: 30, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  headerSub: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 2 },
  bookmarkBtn: {
    width: 50, height: 50, borderRadius: 25, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center', ...shadowSmall,
  },
  segmentedWrap: { marginHorizontal: 20, marginBottom: 12 },

  progressCard: {
    backgroundColor: colors.white, borderRadius: radius.card, padding: 20,
    marginBottom: 14, ...shadow,
  },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10 },
  progressHeading: { fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, flex: 1 },
  progressPercent: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  progressSubtext: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 10 },

  wordDayCard: {
    backgroundColor: colors.cream, borderRadius: radius.card, padding: 20,
    marginBottom: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#FFE9A8',
  },
  wordDayCircle: {
    position: 'absolute', right: -46, top: -56, width: 160, height: 160,
    borderRadius: 80, backgroundColor: '#FFE29A', opacity: 0.65,
  },
  wordDayKicker: { fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', letterSpacing: 1.2, color: '#B97A08', marginBottom: 12 },
  wordDayRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  wordDayKanji: { fontSize: 54, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, includeFontPadding: false },
  wordDayReading: { fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.blue, marginBottom: 2 },
  wordDayMeaning: { fontSize: 19, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 4 },
  wordDayExample: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, lineHeight: 17 },
  wordDayActions: { alignItems: 'center', gap: 14 },
  wordDayAudio: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center', ...shadowSmall,
  },

  grandQuizCard: {
    backgroundColor: colors.blue, borderRadius: 32, padding: 22,
    marginBottom: 22, overflow: 'hidden', ...shadow,
  },
  grandQuizCircle: {
    position: 'absolute', right: -40, top: -50, width: 150, height: 150,
    borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.16)',
  },
  grandQuizKicker: { fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', letterSpacing: 1.2, color: colors.yellow, marginBottom: 7 },
  grandQuizTitle: { fontSize: 21, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white, marginBottom: 5 },
  grandQuizDesc: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: 'rgba(255,255,255,0.88)', marginBottom: 17 },
  grandQuizBtnRow: { flexDirection: 'row', gap: 9 },
  grandQuizBtnSub: {
    flex: 1, backgroundColor: colors.white, paddingVertical: 13,
    borderRadius: radius.pill, alignItems: 'center',
  },
  grandQuizBtnGhost: { backgroundColor: 'rgba(255,255,255,0.28)' },
  grandQuizBtnSubText: { color: colors.blue, fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  grandQuizBtnAll: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: colors.yellow, paddingVertical: 13, borderRadius: radius.pill,
  },
  grandQuizBtnAllText: { color: colors.ink, fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },

  searchContainer: {
    marginHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 9,
    backgroundColor: colors.white, borderRadius: radius.pill,
    paddingHorizontal: 17, paddingVertical: 4, ...shadowSmall,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 14, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.ink },

  filterBar: { flexDirection: 'row', marginHorizontal: 20, marginTop: 12, marginBottom: 6, gap: 8, flexWrap: 'wrap' },
  filterChip: {
    paddingHorizontal: 15, paddingVertical: 9, borderRadius: radius.pill,
    backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.line,
  },
  filterChipSmall: {
    paddingHorizontal: 15, paddingVertical: 9, borderRadius: radius.pill,
    backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.line,
    alignItems: 'center', justifyContent: 'center',
  },
  filterChipActive: { backgroundColor: colors.lightBlue, borderColor: colors.blue },
  filterChipText: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  filterChipTextActive: { color: colors.blue, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },

  countRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline',
    marginBottom: 14,
  },
  countTitle: { fontSize: 20, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  countText: { fontSize: 12, color: colors.muted, fontWeight: '700', fontFamily: 'Figtree_700Bold' },

  listContent: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: TAB_BAR_CLEARANCE, gap: 12 },

  minnaCard: {
    backgroundColor: colors.white, borderRadius: radius.card, padding: 19, ...shadowSmall,
  },
  minnaCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  minnaBabBadge: { backgroundColor: colors.lightBlue, paddingHorizontal: 13, paddingVertical: 6, borderRadius: radius.pill },
  minnaBabText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  minnaWordCount: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted },
  minnaTitle: { fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 15, lineHeight: 23 },
  minnaBtnRow: { flexDirection: 'row', gap: 9 },
  minnaDetailBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: colors.lightBlue, paddingVertical: 12, borderRadius: radius.pill,
  },
  minnaDetailBtnText: { color: colors.blue, fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  minnaFlashcardBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: colors.yellow, paddingVertical: 12, borderRadius: radius.pill,
  },
  minnaFlashcardBtnText: { color: colors.ink, fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  minnaQuizBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: colors.pink, paddingVertical: 12, borderRadius: radius.pill,
  },
  minnaQuizBtnText: { color: colors.rose, fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },

  wordCard: {
    backgroundColor: colors.white, borderRadius: 24, padding: 17,
    flexDirection: 'row', alignItems: 'center', ...shadowSmall,
  },
  wordMain: { flex: 1 },
  wordTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  wordKanji: { fontSize: 19, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  badgeGroup: { flexDirection: 'row', gap: 6 },
  levelBadge: { backgroundColor: colors.lightBlue, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill },
  levelBadgeText: { fontSize: 10, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  masteryPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill },
  masteryPillText: { fontSize: 10, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  wordReading: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginBottom: 2 },
  wordRomaji: { color: colors.blue, fontWeight: '700', fontFamily: 'Figtree_700Bold' },
  wordMeaning: { fontSize: 13, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.ink },
  favBtn: { padding: 6, marginLeft: 8 },

  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,27,61,0.45)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 22, paddingBottom: 34 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  modalCloseText: { fontSize: 14, color: colors.blue, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  catOption: { paddingVertical: 13, paddingHorizontal: 12, borderRadius: 16 },
  catOptionActive: { backgroundColor: colors.lightBlue },
  catOptionText: { fontSize: 14, color: colors.ink, fontWeight: '600', fontFamily: 'Figtree_600SemiBold' },
  catOptionTextActive: { color: colors.blue, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
});
