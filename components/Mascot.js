// components/Mascot.js
// Maskot hamster Hika versi detail (SVG) mengikuti preview redesign.
// Prop lama tetap kompatibel: <Mascot size={118} />
// Varian teman: <Mascot variant="mochi" /> / companion="kumo" / palette={...}
import React from 'react';
import Svg, { Circle, Ellipse, Path, G } from 'react-native-svg';
import { getCompanion } from './companions';

export default function Mascot({ size = 110, variant, companion, palette }) {
  const pal = palette || getCompanion(companion || variant || 'hika').palette;
  const ink = '#0F1B3D';

  return (
    <Svg width={size} height={size * 0.94} viewBox="0 0 200 188" accessibilityLabel="Maskot Hika">
      {/* Telinga luar + dalam */}
      <Circle cx="46" cy="46" r="35" fill={pal.ear} />
      <Circle cx="154" cy="46" r="35" fill={pal.ear} />
      <Circle cx="46" cy="48" r="20" fill={pal.earInner} />
      <Circle cx="154" cy="48" r="20" fill={pal.earInner} />
      <Circle cx="40" cy="42" r="9" fill="#FFFFFF" opacity="0.35" />
      <Circle cx="148" cy="42" r="9" fill="#FFFFFF" opacity="0.35" />

      {/* Lengan samping */}
      <Ellipse cx="24" cy="128" rx="13" ry="22" fill={pal.ear} transform="rotate(18 24 128)" />
      <Ellipse cx="176" cy="128" rx="13" ry="22" fill={pal.ear} transform="rotate(-18 176 128)" />

      {/* Wajah / badan bulat */}
      <Ellipse cx="100" cy="108" rx="80" ry="74" fill={pal.face} />
      <Ellipse cx="72" cy="62" rx="34" ry="18" fill="#FFFFFF" opacity="0.22" transform="rotate(-14 72 62)" />
      {/* Jambul */}
      <Path d="M88 38 Q96 22 108 32 Q100 30 98 42 Q92 32 88 38 Z" fill={pal.ear} />

      {/* Perut / moncong krem */}
      <Ellipse cx="100" cy="142" rx="44" ry="37" fill={pal.belly} />
      <Ellipse cx="100" cy="132" rx="30" ry="20" fill="#FFFFFF" opacity="0.35" />

      {/* Pipi */}
      <Ellipse cx="42" cy="118" rx="13" ry="8" fill={pal.cheek} opacity="0.9" />
      <Ellipse cx="158" cy="118" rx="13" ry="8" fill={pal.cheek} opacity="0.9" />

      {/* Mata besar + highlight */}
      <G>
        <Ellipse cx="70" cy="100" rx="10" ry="14" fill={ink} />
        <Ellipse cx="130" cy="100" rx="10" ry="14" fill={ink} />
        <Circle cx="73" cy="94" r="4" fill="#FFFFFF" />
        <Circle cx="133" cy="94" r="4" fill="#FFFFFF" />
        <Circle cx="67" cy="106" r="2" fill="#FFFFFF" opacity="0.85" />
        <Circle cx="127" cy="106" r="2" fill="#FFFFFF" opacity="0.85" />
      </G>

      {/* Alis kecil */}
      <Path d="M58 80 Q70 74 82 80" stroke={ink} strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.55" />
      <Path d="M118 80 Q130 74 142 80" stroke={ink} strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.55" />

      {/* Hidung + mulut senyum */}
      <Path d="M94 118 Q100 113 106 118 Q103 124 100 124 Q97 124 94 118 Z" fill={ink} />
      <Path d="M100 124 Q100 134 88 134 M100 124 Q100 134 112 134" stroke={ink} strokeWidth="4" strokeLinecap="round" fill="none" />

      {/* Kaki + garis jari */}
      <G>
        <Ellipse cx="56" cy="178" rx="24" ry="11" fill={pal.foot} />
        <Ellipse cx="144" cy="178" rx="24" ry="11" fill={pal.foot} />
        <Path d="M48 172 L48 180 M60 171 L60 180" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
        <Path d="M136 171 L136 180 M148 172 L148 180" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
      </G>

      {/* Percik bintang */}
      <Path d="M178 84 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z" fill="#FFFFFF" opacity="0.9" />
      <Path d="M18 72 l2 4.8 4.8 2 -4.8 2 -2 4.8 -2 -4.8 -4.8 -2 4.8 -2 Z" fill="#FFFFFF" opacity="0.75" />
    </Svg>
  );
}
