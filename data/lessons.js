// data/lessons.js
// Definisi Jalur Belajar (ala Duolingo) dari data asli aplikasi:
// kana (gojuonMap + katakana), kosakata Minna (db/seeds/minnaSeed),
// dan kotoba tematik 1000 kata (data/kotoba). Tidak ada kosakata karangan.
//
// Setiap pelajaran berisi 10 soal campuran yang dibangkitkan deterministik
// dari seed lesson_id, jadi soal pelajaran yang sama selalu sama.

import gojuonMap from './gojuonMap';
import katakana from './katakana';
import { ALL_KOTOBA } from './kotoba';
import { MINNA_CHAPTERS } from '../db/seeds/minnaSeed';

// ---------- Normalisasi item ----------

function kanaItems(chars, romajiList, prefix) {
  return chars.map((char, i) => ({
    id: `${prefix}_${i}`,
    jp: char,
    reading: char,
    romaji: romajiList[i],
    meaning: romajiList[i],
    audioText: char,
  }));
}

const hiraganaItems = kanaItems(
  gojuonMap.map((e) => e.char),
  gojuonMap.map((e) => e.romaji),
  'hira'
);
const katakanaItems = kanaItems(
  katakana.map((e) => e.char),
  katakana.map((e) => e.romaji),
  'kata'
);

function kotobaItems(category, offset = 0, count = 12) {
  return ALL_KOTOBA.filter((w) => w.category === category)
    .slice(offset, offset + count)
    .map((w) => ({
      id: w.id,
      jp: w.word,
      reading: w.reading,
      romaji: w.romaji,
      meaning: w.meaning_id,
      exampleJp: w.example_jp,
      exampleId: w.example_id,
      audioText: w.word,
      category: w.category,
      level: w.level,
    }));
}

function minnaItems(chapterIndex) {
  const ch = MINNA_CHAPTERS[chapterIndex];
  if (!ch) return [];
  return ch.words.map((w, i) => ({
    id: `minna${chapterIndex + 1}_${i}`,
    jp: w.word,
    reading: w.word,
    romaji: w.reading,
    meaning: w.meaning_id,
    exampleJp: w.sentence,
    exampleId: w.translation,
    audioText: w.word,
  }));
}

function chunk(items, size, index) {
  return items.slice(index * size, index * size + size);
}

// ---------- Definisi unit & pelajaran ----------

const UNIT_DEFS = [
  {
    id: 'unit1', title: 'Kana Dasar', subtitle: 'Hiragana dari あ sampai ん',
    color: '#2563EB', soft: '#E1EEFF', icon: 'edit-3',
    lessons: [
      { title: 'Vokal & Baris Ka', icon: 'type', kind: 'kana', items: chunk(hiraganaItems, 12, 0) },
      { title: 'Baris Sa & Ta', icon: 'type', kind: 'kana', items: chunk(hiraganaItems, 12, 1) },
      { title: 'Baris Na & Ha', icon: 'type', kind: 'kana', items: chunk(hiraganaItems, 12, 2) },
      { title: 'Baris Ma sampai N', icon: 'flag', kind: 'kana', items: chunk(hiraganaItems, 12, 3) },
    ],
  },
  {
    id: 'unit2', title: 'Katakana Seru', subtitle: 'Untuk kata serapan asing',
    color: '#E8930C', soft: '#FFF5D6', icon: 'zap',
    lessons: [
      { title: 'Katakana Awal', icon: 'type', kind: 'kana', items: chunk(katakanaItems, 12, 0) },
      { title: 'Katakana Tengah', icon: 'type', kind: 'kana', items: chunk(katakanaItems, 12, 1) },
      { title: 'Katakana Lanjut', icon: 'type', kind: 'kana', items: chunk(katakanaItems, 12, 2) },
      { title: 'Katakana Akhir', icon: 'flag', kind: 'kana', items: chunk(katakanaItems, 12, 3) },
    ],
  },
  {
    id: 'unit3', title: 'Sapaan & Perkenalan', subtitle: 'Minna Bab 1–2 dan keluarga',
    color: '#12936B', soft: '#DDF7E9', icon: 'message-circle',
    lessons: [
      { title: 'Perkenalan Diri', icon: 'user', kind: 'vocab', items: minnaItems(0) },
      { title: 'Benda di Sekitar', icon: 'box', kind: 'vocab', items: minnaItems(1) },
      { title: 'Keluargaku', icon: 'users', kind: 'vocab', items: kotobaItems('family', 0) },
      { title: 'Hari-hariku', icon: 'sun', kind: 'vocab', items: kotobaItems('daily_life', 0) },
    ],
  },
  {
    id: 'unit4', title: 'Tempat & Waktu', subtitle: 'Minna Bab 3–4, arah dan jam',
    color: '#7C5CD6', soft: '#EFE9FF', icon: 'map-pin',
    lessons: [
      { title: 'Di Mana?', icon: 'map-pin', kind: 'vocab', items: minnaItems(2) },
      { title: 'Jam Berapa?', icon: 'clock', kind: 'vocab', items: minnaItems(3) },
      { title: 'Tempat & Arah', icon: 'compass', kind: 'vocab', items: kotobaItems('places', 0) },
      { title: 'Waktu & Tanggal', icon: 'calendar', kind: 'vocab', items: kotobaItems('time_date', 0) },
    ],
  },
  {
    id: 'unit5', title: 'Makan, Belanja & Pergi', subtitle: 'Minna Bab 5–6 dan makanan',
    color: '#D6336C', soft: '#FFE3EE', icon: 'shopping-bag',
    lessons: [
      { title: 'Pergi & Pulang', icon: 'navigation', kind: 'vocab', items: minnaItems(4) },
      { title: 'Makan & Minum', icon: 'coffee', kind: 'vocab', items: minnaItems(5) },
      { title: 'Di Meja Makan', icon: 'coffee', kind: 'vocab', items: kotobaItems('food_drink', 0) },
      { title: 'Belanja & Uang', icon: 'shopping-cart', kind: 'vocab', items: kotobaItems('shopping', 0) },
    ],
  },
  {
    id: 'unit6', title: 'Sekolah, Rumah & Jalan', subtitle: 'Belajar, tinggal, dan bepergian',
    color: '#2563EB', soft: '#E1EEFF', icon: 'book-open',
    lessons: [
      { title: 'Sekolah & Belajar', icon: 'book-open', kind: 'vocab', items: kotobaItems('school', 0) },
      { title: 'Rumah & Kamar', icon: 'home', kind: 'vocab', items: kotobaItems('house', 0) },
      { title: 'Transportasi', icon: 'truck', kind: 'vocab', items: kotobaItems('transportation', 0) },
      { title: 'Angka & Jumlah', icon: 'hash', kind: 'vocab', items: kotobaItems('numbers_quantity', 0) },
    ],
  },
  {
    id: 'unit7', title: 'Orang & Perasaan', subtitle: 'Tubuh, emosi, pekerjaan, hobi',
    color: '#E8930C', soft: '#FFF5D6', icon: 'heart',
    lessons: [
      { title: 'Bagian Tubuh', icon: 'user', kind: 'vocab', items: kotobaItems('body', 0) },
      { title: 'Perasaan', icon: 'smile', kind: 'vocab', items: kotobaItems('feelings', 0) },
      { title: 'Pekerjaan', icon: 'briefcase', kind: 'vocab', items: kotobaItems('jobs', 0) },
      { title: 'Hobi & Hiburan', icon: 'music', kind: 'vocab', items: kotobaItems('hobbies', 0) },
    ],
  },
  {
    id: 'unit8', title: 'Alam & Aktivitas', subtitle: 'Cuaca, alam, dan kata kerja inti',
    color: '#12936B', soft: '#DDF7E9', icon: 'cloud',
    lessons: [
      { title: 'Cuaca & Musim', icon: 'cloud', kind: 'vocab', items: kotobaItems('weather_seasons', 0) },
      { title: 'Alam & Hewan', icon: 'feather', kind: 'vocab', items: kotobaItems('nature', 0) },
      { title: 'Aktivitas Harian', icon: 'activity', kind: 'vocab', items: kotobaItems('daily_activities', 0) },
      { title: 'Kata Kerja Inti', icon: 'zap', kind: 'vocab', items: kotobaItems('verbs', 0) },
    ],
  },
];

export const LESSON_UNITS = UNIT_DEFS.map((unit, ui) => ({
  ...unit,
  number: ui + 1,
  lessons: unit.lessons.map((lesson, li) => ({
    ...lesson,
    id: `${unit.id}-l${li + 1}`,
    unitId: unit.id,
    unitTitle: unit.title,
    unitNumber: ui + 1,
    number: li + 1,
    color: unit.color,
    soft: unit.soft,
  })),
}));

export const ALL_LESSONS = LESSON_UNITS.flatMap((u) => u.lessons);
export const TOTAL_LESSONS = ALL_LESSONS.length;

export function getLesson(lessonId) {
  return ALL_LESSONS.find((l) => l.id === lessonId) || ALL_LESSONS[0];
}

export function getNextLesson(lessonId) {
  const idx = ALL_LESSONS.findIndex((l) => l.id === lessonId);
  return idx >= 0 && idx < ALL_LESSONS.length - 1 ? ALL_LESSONS[idx + 1] : null;
}

/** Pelajaran aktif = pelajaran pertama yang belum selesai (jalur berurutan). */
export function getActiveLesson(progressMap = {}) {
  return ALL_LESSONS.find((l) => !progressMap[l.id]) || null;
}

// ---------- RNG deterministik ----------

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return function rand() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rand) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickDistractors(pool, correct, key, count, rand) {
  const seen = new Set([String(correct[key]).toLowerCase()]);
  const out = [];
  for (const item of shuffle(pool, rand)) {
    const v = String(item[key]);
    if (seen.has(v.toLowerCase())) continue;
    seen.add(v.toLowerCase());
    out.push(item);
    if (out.length >= count) break;
  }
  return out;
}

// ---------- Pembangkit soal ----------

function choiceQuestion(base, item, pool, rand, optionKey) {
  const distractors = pickDistractors(pool, item, optionKey, 3, rand);
  const options = shuffle([item, ...distractors], rand).map((o) => ({
    id: o.id,
    label: o[optionKey],
    sub: optionKey === 'meaning' ? null : o.romaji,
  }));
  return { ...base, item, options, answerId: item.id };
}

function matchQuestion(base, items, rand, leftKey, rightKey) {
  const pairs = items.map((item) => ({
    id: item.id,
    left: item[leftKey],
    right: item[rightKey],
  }));
  return {
    ...base,
    pairs,
    leftOrder: shuffle(pairs, rand),
    rightOrder: shuffle(pairs, rand),
    answerText: pairs.map((p) => `${p.left} = ${p.right}`).join(' · '),
  };
}

function arrangeQuestion(base, item, pool, rand) {
  // Minna: contoh kalimat ber-spasi -> susun kepingan kata.
  const sentenceTokens = item.exampleJp
    ? item.exampleJp.replace(/。$/, '').split(/\s+/).filter(Boolean)
    : [];
  if (sentenceTokens.length >= 3 && sentenceTokens.length <= 6) {
    return {
      ...base,
      item,
      prompt: 'Susun kalimat ini',
      sub: item.exampleId || item.meaning,
      tokens: sentenceTokens,
      tiles: shuffle(sentenceTokens.map((t, i) => ({ id: `${i}-${t}`, label: t })), rand),
      answerText: item.exampleJp,
      audioText: item.exampleJp,
    };
  }
  // Kotoba/kana: susun kepingan kana membentuk bacaan kata.
  const chars = [...String(item.reading || item.jp)];
  const extraPool = pool.flatMap((p) => [...String(p.reading || p.jp)]);
  const extras = shuffle([...new Set(extraPool)].filter((c) => !chars.includes(c)), rand).slice(0, 2);
  const tiles = shuffle(
    [...chars, ...extras].map((t, i) => ({ id: `${i}-${t}`, label: t })),
    rand
  );
  return {
    ...base,
    item,
    prompt: 'Susun kata ini',
    sub: `Artinya: ${item.meaning}`,
    tokens: chars,
    tiles,
    answerText: `${item.jp} (${item.romaji})`,
    audioText: item.audioText,
  };
}

/**
 * Bangun 10 soal campuran untuk satu pelajaran.
 * Tipe: meaning | listen | match | arrange | kana_reading
 */
export function buildLessonQuestions(lessonId) {
  const lesson = getLesson(lessonId);
  const rand = mulberry32(hashSeed(lesson.id));
  const items = lesson.items;
  // Kolam pengecoh: item pelajaran ini + pelajaran lain dalam unit yang sama.
  const unit = LESSON_UNITS.find((u) => u.id === lesson.unitId);
  const pool = unit ? unit.lessons.flatMap((l) => l.items) : items;
  const order = shuffle(items, rand);
  const at = (i) => order[i % order.length];

  const questions = [];
  const push = (q) => questions.push({ uid: `${lesson.id}-q${questions.length + 1}`, ...q });

  if (lesson.kind === 'kana') {
    // Susun 3 kana berurutan sesuai romaji-nya (+2 kepingan pengecoh).
    // Trio dipilih memindai `order` mulai startIdx sambil melewati romaji/jp
    // yang sudah terpakai, jadi tokens selalu 3 kana berbeda dan pengecoh
    // tidak pernah sama dengan token — valid juga untuk pelajaran kana
    // terakhir yang itemnya < 12 (indeks at() berputar modulo).
    const kanaArrange = (startIdx) => {
      const trio = [];
      for (let k = 0; k < order.length && trio.length < 3; k++) {
        const item = order[(startIdx + k) % order.length];
        if (trio.some((t) => t.jp === item.jp || t.romaji === item.romaji)) continue;
        trio.push(item);
      }
      const extras = [];
      for (let k = 0; k < order.length && extras.length < 2; k++) {
        const item = order[(startIdx + 3 + k) % order.length];
        if (trio.some((t) => t.jp === item.jp) || extras.includes(item.jp)) continue;
        extras.push(item.jp);
      }
      return {
        type: 'arrange',
        prompt: 'Susun kana sesuai urutan bacaan ini',
        sub: trio.map((t) => t.romaji).join(' · '),
        item: trio[0],
        tokens: trio.map((t) => t.jp),
        tiles: shuffle(
          [...trio.map((t) => t.jp), ...extras].map((t, i) => ({ id: `${i}-${t}`, label: t })),
          rand
        ),
        answerText: trio.map((t) => `${t.jp} (${t.romaji})`).join(' '),
        audioText: trio[0].audioText,
      };
    };
    push(choiceQuestion(
      { type: 'kana_reading', prompt: 'Bagaimana bacaan karakter ini?' },
      at(0), pool, rand, 'romaji'
    ));
    push(choiceQuestion(
      { type: 'listen', prompt: 'Dengarkan, lalu pilih karakternya', audioText: at(1).audioText },
      at(1), pool, rand, 'jp'
    ));
    push(matchQuestion(
      { type: 'match', prompt: 'Pasangkan karakter dengan bacaannya' },
      order.slice(0, 5), rand, 'jp', 'romaji'
    ));
    push(choiceQuestion(
      { type: 'kana_reading', prompt: 'Bagaimana bacaan karakter ini?' },
      at(2), pool, rand, 'romaji'
    ));
    push(kanaArrange(3));
    push(choiceQuestion(
      { type: 'listen', prompt: 'Dengarkan, lalu pilih bacaannya', audioText: at(8).audioText },
      at(8), pool, rand, 'romaji'
    ));
    push(choiceQuestion(
      { type: 'kana_reading', prompt: 'Karakter mana yang dibaca seperti ini?', sub: at(9).romaji },
      at(9), pool, rand, 'jp'
    ));
    push(matchQuestion(
      { type: 'match', prompt: 'Pasangkan karakter dengan bacaannya' },
      order.slice(5, 10), rand, 'jp', 'romaji'
    ));
    // Arrange kedua (menggantikan kana_reading yang berulang) supaya
    // seret-susun kepingan lebih mudah ditemukan di pelajaran kana.
    push(kanaArrange(9));
    push(choiceQuestion(
      { type: 'listen', prompt: 'Dengarkan, lalu pilih karakternya', audioText: at(11).audioText },
      at(11), pool, rand, 'jp'
    ));
  } else {
    push(choiceQuestion(
      { type: 'meaning', prompt: 'Apa arti kata ini?' },
      at(0), pool, rand, 'meaning'
    ));
    push(choiceQuestion(
      { type: 'listen', prompt: 'Dengarkan, lalu pilih katanya', audioText: at(1).audioText },
      at(1), pool, rand, 'jp'
    ));
    push(matchQuestion(
      { type: 'match', prompt: 'Pasangkan kata dengan artinya' },
      order.slice(0, 5), rand, 'jp', 'meaning'
    ));
    push(arrangeQuestion({ type: 'arrange' }, at(2), pool, rand));
    push(choiceQuestion(
      { type: 'meaning', prompt: 'Kata mana yang artinya seperti ini?', sub: at(3).meaning },
      at(3), pool, rand, 'jp'
    ));
    push(choiceQuestion(
      { type: 'listen', prompt: 'Dengarkan, lalu pilih artinya', audioText: at(4).audioText },
      at(4), pool, rand, 'meaning'
    ));
    push(choiceQuestion(
      { type: 'meaning', prompt: 'Apa arti kata ini?' },
      at(5), pool, rand, 'meaning'
    ));
    push(matchQuestion(
      { type: 'match', prompt: 'Pasangkan kata dengan artinya' },
      order.slice(5, 10).length >= 4 ? order.slice(5, 10) : order.slice(0, 5),
      rand, 'jp', 'meaning'
    ));
    push(arrangeQuestion({ type: 'arrange' }, at(6), pool, rand));
    push(choiceQuestion(
      { type: 'meaning', prompt: 'Apa arti kata ini?' },
      at(7), pool, rand, 'meaning'
    ));
  }

  // Lengkapi label jawaban benar untuk panel umpan balik.
  return questions.map((q) => {
    if (q.answerText) return q;
    const item = q.item;
    const answerText = lesson.kind === 'kana'
      ? `${item.jp} dibaca "${item.romaji}"`
      : `${item.jp} (${item.romaji}) = ${item.meaning}`;
    return { ...q, answerText };
  });
}
