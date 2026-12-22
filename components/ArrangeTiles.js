// components/ArrangeTiles.js
// Soal susun kepingan ala Duolingo: seret kepingan dari bank ke area
// jawaban bergaris, seret untuk mengubah urutan, seret ke bawah untuk
// mengeluarkan. Ketuk tetap berfungsi sebagai jalan pintas.
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Animated, PanResponder, LayoutAnimation, Platform, UIManager,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors } from './theme';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const GAP = 9;
// Gerak sekecil ini sudah memulai seretan (dulu 5): cukup untuk membedakan
// ketuk dari seret, tapi tidak terasa harus "menarik" dulu baru kepingan jalan.
const DRAG_THRESHOLD = 3;

function measure(view) {
  return new Promise((resolve) => {
    if (!view || !view.measureInWindow) { resolve(null); return; }
    view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

function haptic(kind) {
  try {
    if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch (e) { /* haptics tidak tersedia */ }
}

const Tile = React.memo(function Tile({
  tile, from, hole, picked, disabled, handlersRef, registerRef, onSize,
}) {
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const panResponder = useRef(
    PanResponder.create({
      // Capture: kepingan merebut sentuhan sejak jari turun dan sejak gerak
      // pertama, sebelum ScrollView induk sempat mengklaimnya sebagai scroll.
      onStartShouldSetPanResponderCapture: () => !disabledRef.current,
      onMoveShouldSetPanResponderCapture: (e, g) => !disabledRef.current
        && (Math.abs(g.dx) >= DRAG_THRESHOLD || Math.abs(g.dy) >= DRAG_THRESHOLD),
      onStartShouldSetPanResponder: () => !disabledRef.current,
      onMoveShouldSetPanResponder: () => !disabledRef.current,
      // Jangan biarkan komponen native (ScrollView) mengambil alih gestur.
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (e) => handlersRef.current.grant(tile, from, e.nativeEvent),
      onPanResponderMove: (e, g) => handlersRef.current.move(tile, from, e.nativeEvent, g),
      onPanResponderRelease: (e, g) => handlersRef.current.release(tile, from, e.nativeEvent, g),
      onPanResponderTerminate: (e, g) => handlersRef.current.release(tile, from, e.nativeEvent, g),
      onPanResponderTerminationRequest: () => false,
    })
  ).current;

  return (
    <View
      ref={(v) => registerRef(from, tile.id, v)}
      onLayout={(e) => onSize(tile.id, e.nativeEvent.layout)}
      accessible
      accessibilityRole="button"
      accessibilityLabel={hole ? undefined : `Kepingan ${tile.label}`}
      accessibilityHint={picked ? 'Ketuk untuk mengeluarkan, seret untuk mengubah urutan' : 'Ketuk untuk memasang, seret ke area jawaban'}
      {...panResponder.panHandlers}
      style={[
        styles.tile,
        picked && styles.tilePicked,
        hole && styles.tileHole,
      ]}
    >
      <Text style={[styles.tileText, hole && styles.tileTextHole]}>{tile.label}</Text>
    </View>
  );
});

export default function ArrangeTiles({
  tiles, pickedTiles, onChangePicked, maxPicked, disabled, onDragActiveChange,
}) {
  const [drag, setDrag] = useState(null); // { tile, from, width, height }
  const [insertIndex, setInsertIndex] = useState(null);
  const [overAnswer, setOverAnswer] = useState(false);

  const rootRef = useRef(null);
  const answerRef = useRef(null);
  const bankRef = useRef(null);
  const tileRefs = useRef({ bank: {}, answer: {} });
  const tileSizes = useRef({});
  // Rect terakhir root/area jawaban/bank dari onLayout. Dipakai sebagai
  // posisi awal seretan selagi measureInWindow di grant (async) belum
  // selesai, supaya kepingan melayang tidak loncat ke 0,0.
  const layoutRects = useRef({ root: null, answer: null, bank: null });
  const pickedRef = useRef(pickedTiles);
  pickedRef.current = pickedTiles;
  const dragRef = useRef(null);
  const pan = useRef(new Animated.ValueXY()).current;
  const lift = useRef(new Animated.Value(1)).current;
  const handlersRef = useRef({});

  const registerRef = (from, id, view) => {
    if (view) tileRefs.current[from][id] = view;
    else delete tileRefs.current[from][id];
  };
  const onSize = (id, layout) => {
    tileSizes.current[id] = { width: layout.width, height: layout.height };
  };
  const cacheRect = (key, view) => {
    measure(view).then((rect) => { if (rect) layoutRects.current[key] = rect; });
  };

  const clearDrag = () => {
    dragRef.current = null;
    setDrag(null);
    setInsertIndex(null);
    setOverAnswer(false);
    lift.setValue(1);
    if (onDragActiveChange) onDragActiveChange(false);
  };

  const computeInsert = (d, pageX, pageY) => {
    if (!d.answerRect) return { over: false, index: null };
    const r = d.answerRect;
    const over = pageX >= r.x - 12 && pageX <= r.x + r.width + 12
      && pageY >= r.y - 18 && pageY <= r.y + r.height + 18;
    if (!over) return { over: false, index: null };
    let index = 0;
    for (const rect of d.pickedRects) {
      const cy = rect.y + rect.height / 2;
      const cx = rect.x + rect.width / 2;
      const sameRow = Math.abs(pageY - cy) <= rect.height * 0.75;
      if (pageY > rect.y + rect.height - 6 || (sameRow && pageX > cx)) index += 1;
    }
    return { over: true, index };
  };

  handlersRef.current = {
    grant: async (tile, from, ev) => {
      if (disabled) return;
      // Kunci scroll layar sejak jari turun di kepingan (bukan menunggu
      // seretan aktif): kalau menunggu, ScrollView native keburu mengklaim
      // gerak pertama dan seretan tidak pernah mulai. Dilepas lagi di
      // release (ketuk) / clearDrag (seret).
      if (onDragActiveChange) onDragActiveChange(true);
      const size = tileSizes.current[tile.id] || { width: 64, height: 50 };
      const clampOffset = (v, max) => (typeof v === 'number' && Number.isFinite(v)
        ? Math.max(0, Math.min(v, max))
        : max / 2);
      const d = {
        tile, from, active: false, shown: false,
        startX: ev.pageX, startY: ev.pageY,
        lastX: ev.pageX, lastY: ev.pageY,
        width: size.width, height: size.height,
        offsetX: clampOffset(ev.locationX, size.width),
        offsetY: clampOffset(ev.locationY, size.height),
        // Fallback sinkron dari cache onLayout; diperbarui measure di bawah.
        rootRect: layoutRects.current.root,
        answerRect: layoutRects.current.answer,
        bankRect: layoutRects.current.bank,
        originRect: null, pickedRects: [],
      };
      dragRef.current = d;
      const [rootRect, answerRect, bankRect, originRect] = await Promise.all([
        measure(rootRef.current),
        measure(answerRef.current),
        measure(bankRef.current),
        measure(tileRefs.current[from][tile.id]),
      ]);
      if (dragRef.current !== d) return;
      if (rootRect) { d.rootRect = rootRect; layoutRects.current.root = rootRect; }
      if (answerRect) { d.answerRect = answerRect; layoutRects.current.answer = answerRect; }
      if (bankRect) { d.bankRect = bankRect; layoutRects.current.bank = bankRect; }
      d.originRect = originRect;
      // Seretan sudah jalan sebelum measure selesai: tampilkan kepingan
      // melayang sekarang, tepat di bawah jari (bukan di 0,0).
      if (d.active && !d.shown && d.rootRect) {
        pan.setValue({
          x: d.lastX - d.rootRect.x - d.offsetX,
          y: d.lastY - d.rootRect.y - d.offsetY,
        });
        d.shown = true;
        setDrag({ tile, from, width: d.width, height: d.height });
      }
      const others = pickedRef.current.filter((t) => t.id !== tile.id);
      const rects = await Promise.all(others.map((t) => measure(tileRefs.current.answer[t.id])));
      if (dragRef.current !== d) return;
      d.pickedRects = rects.filter(Boolean);
    },

    move: (tile, from, ev, gesture) => {
      const d = dragRef.current;
      if (!d || d.tile.id !== tile.id || disabled) return;
      d.lastX = ev.pageX;
      d.lastY = ev.pageY;
      if (!d.active) {
        if (Math.abs(gesture.dx) < DRAG_THRESHOLD && Math.abs(gesture.dy) < DRAG_THRESHOLD) return;
        d.active = true;
        if (d.rootRect) {
          // Posisi awal: asal kepingan bila measure grant sudah selesai,
          // kalau belum, titik jari saat ini dikurangi offset sentuh —
          // dua-duanya menaruh kepingan melayang di tempat yang benar,
          // tidak pernah di 0,0.
          pan.setValue(d.originRect
            ? { x: d.originRect.x - d.rootRect.x, y: d.originRect.y - d.rootRect.y }
            : { x: ev.pageX - d.rootRect.x - d.offsetX, y: ev.pageY - d.rootRect.y - d.offsetY });
          d.shown = true;
          setDrag({ tile, from, width: d.width, height: d.height });
        }
        // Tanpa rootRect sama sekali (cache & measure belum ada): tunda
        // menampilkan kepingan melayang; grant menampilkannya begitu
        // measure selesai, di posisi jari terakhir.
        if (onDragActiveChange) onDragActiveChange(true);
        haptic('light');
        Animated.spring(lift, { toValue: 1.08, useNativeDriver: true, friction: 6 }).start();
      }
      if (d.rootRect) {
        pan.setValue({
          x: ev.pageX - d.rootRect.x - d.offsetX,
          y: ev.pageY - d.rootRect.y - d.offsetY,
        });
      }
      const { over, index } = computeInsert(d, ev.pageX, ev.pageY);
      if (over !== overAnswerRef.current || index !== insertRef.current) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        overAnswerRef.current = over;
        insertRef.current = index;
        setOverAnswer(over);
        setInsertIndex(index);
      }
    },

    release: (tile, from, ev) => {
      const d = dragRef.current;
      if (!d || d.tile.id !== tile.id) return;
      const picked = pickedRef.current;

      // Ketuk (tanpa seret): perilaku lama.
      if (!d.active) {
        dragRef.current = null;
        // Lepas kunci scroll yang dipasang di grant.
        if (onDragActiveChange) onDragActiveChange(false);
        if (disabled) return;
        if (from === 'answer') {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          onChangePicked(picked.filter((t) => t.id !== tile.id));
          haptic('light');
        } else if (picked.length < maxPicked) {
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          onChangePicked([...picked, tile]);
          haptic('light');
        }
        return;
      }

      const { over, index } = computeInsert(d, ev.pageX, ev.pageY);
      const belowAnswer = d.answerRect && ev.pageY > d.answerRect.y + d.answerRect.height + 24;
      const overBank = d.bankRect
        && ev.pageX >= d.bankRect.x - 12 && ev.pageX <= d.bankRect.x + d.bankRect.width + 12
        && ev.pageY >= d.bankRect.y - 18 && ev.pageY <= d.bankRect.y + d.bankRect.height + 30;

      const snapBack = () => {
        if (d.rootRect && d.originRect) {
          Animated.timing(pan, {
            toValue: { x: d.originRect.x - d.rootRect.x, y: d.originRect.y - d.rootRect.y },
            duration: 170,
            useNativeDriver: true,
          }).start(clearDrag);
        } else clearDrag();
      };

      if (from === 'bank') {
        if (over && picked.length < maxPicked) {
          const at = Math.max(0, Math.min(index ?? picked.length, picked.length));
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
          onChangePicked([...picked.slice(0, at), tile, ...picked.slice(at)]);
          haptic('success');
          clearDrag();
        } else snapBack();
        return;
      }

      // Dari area jawaban.
      if (belowAnswer || overBank) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        onChangePicked(picked.filter((t) => t.id !== tile.id));
        haptic('light');
        clearDrag();
      } else if (over) {
        const rest = picked.filter((t) => t.id !== tile.id);
        const at = Math.max(0, Math.min(index ?? rest.length, rest.length));
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        onChangePicked([...rest.slice(0, at), tile, ...rest.slice(at)]);
        haptic('success');
        clearDrag();
      } else snapBack();
    },
  };

  const overAnswerRef = useRef(false);
  const insertRef = useRef(null);
  useEffect(() => {
    if (!drag) { overAnswerRef.current = false; insertRef.current = null; }
  }, [drag]);

  // Kepingan yang diseret dari area jawaban tetap terpasang sebagai lubang
  // (tidak di-unmount) supaya gestur seretnya tidak terputus di tengah jalan.
  const othersCount = drag && drag.from === 'answer'
    ? pickedTiles.length - 1
    : pickedTiles.length;
  const showGap = !!drag && overAnswer && insertIndex !== null
    && !(drag.from === 'bank' && pickedTiles.length >= maxPicked);
  const gapAt = showGap ? Math.max(0, Math.min(insertIndex, othersCount)) : -1;

  const answerChildren = [];
  let otherIndex = 0;
  pickedTiles.forEach((tile) => {
    const isDragged = drag && drag.from === 'answer' && drag.tile.id === tile.id;
    if (!isDragged && otherIndex === gapAt) {
      answerChildren.push(<View key="gap" style={[styles.gap, { width: drag.width }]} />);
    }
    if (!isDragged) otherIndex += 1;
    answerChildren.push(
      <Tile
        key={tile.id}
        tile={tile}
        from="answer"
        picked
        hole={!!isDragged}
        disabled={disabled}
        handlersRef={handlersRef}
        registerRef={registerRef}
        onSize={onSize}
      />
    );
  });
  if (gapAt === othersCount) {
    answerChildren.push(<View key="gap" style={[styles.gap, { width: drag.width }]} />);
  }

  return (
    <View ref={rootRef} style={styles.root} onLayout={() => cacheRect('root', rootRef.current)}>
      <View
        ref={answerRef}
        style={[styles.answerZone, overAnswer && styles.answerZoneActive]}
        onLayout={() => cacheRect('answer', answerRef.current)}
      >
        <View style={[styles.ruleLine, { top: 62 }]} />
        <View style={[styles.ruleLine, { top: 120 }]} />
        <View style={[styles.ruleLine, { top: 178 }]} />
        {pickedTiles.length === 0 && !showGap ? (
          <Text style={styles.placeholder}>Seret kepingan ke sini, atau ketuk untuk memasang</Text>
        ) : (
          <View style={styles.answerTiles}>{answerChildren}</View>
        )}
      </View>

      <View ref={bankRef} style={styles.tileBank} onLayout={() => cacheRect('bank', bankRef.current)}>
        {tiles.map((tile) => {
          const used = pickedTiles.some((t) => t.id === tile.id);
          const draggingThis = drag && drag.tile.id === tile.id;
          return (
            <Tile
              key={tile.id}
              tile={tile}
              from="bank"
              picked={false}
              hole={used || draggingThis}
              disabled={disabled || used}
              handlersRef={handlersRef}
              registerRef={registerRef}
              onSize={onSize}
            />
          );
        })}
      </View>
      <Text style={styles.hint}>Seret kepingan untuk menyusun · seret ke bawah untuk mengeluarkan</Text>

      {drag && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.floating,
            {
              width: drag.width,
              minHeight: drag.height,
              transform: [...pan.getTranslateTransform(), { scale: lift }],
            },
          ]}
        >
          <Text style={styles.tileText}>{drag.tile.label}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'relative' },
  answerZone: {
    minHeight: 124, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 12,
    justifyContent: 'flex-start', marginBottom: 20, overflow: 'hidden',
  },
  answerZoneActive: { backgroundColor: 'rgba(225,238,255,0.55)' },
  ruleLine: {
    position: 'absolute', left: 6, right: 6, height: 2,
    backgroundColor: colors.line, borderRadius: 1,
  },
  answerTiles: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, alignItems: 'center' },
  placeholder: {
    fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold',
    color: colors.faint, textAlign: 'center', paddingVertical: 18,
  },
  tileBank: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  tile: {
    backgroundColor: colors.white, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16,
    borderWidth: 2, borderColor: colors.line, borderBottomWidth: 5,
    alignItems: 'center', justifyContent: 'center',
  },
  tilePicked: { backgroundColor: colors.lightBlue, borderColor: colors.blue },
  tileHole: { backgroundColor: colors.track, borderColor: 'transparent', borderBottomColor: 'transparent' },
  tileText: { fontSize: 19, fontWeight: '700', color: colors.ink },
  tileTextHole: { color: 'transparent' },
  gap: {
    height: 50, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed',
    borderColor: colors.blue, backgroundColor: 'rgba(225,238,255,0.7)',
  },
  hint: {
    fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold',
    color: colors.faint, textAlign: 'center', marginTop: 16,
  },
  floating: {
    position: 'absolute', left: 0, top: 0, zIndex: 50, elevation: 12,
    backgroundColor: colors.lightBlue, borderRadius: 16,
    paddingVertical: 12, paddingHorizontal: 16,
    borderWidth: 2, borderColor: colors.blue, borderBottomWidth: 5,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.blue, shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28, shadowRadius: 14,
  },
});
