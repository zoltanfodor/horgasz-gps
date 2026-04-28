import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const RINGS = [0.33, 0.66, 1.0];

export default function RadarView({ distance, bearing, heading, spotColor, maxDist = 15, size = 220 }) {
  const radius = size / 2;
  const dotSize = size < 150 ? 8 : 12;
  const userDotSize = size < 150 ? 8 : 12;

  const relBearingRad = ((bearing - heading + 360) % 360) * (Math.PI / 180);
  const scale = Math.min(distance / maxDist, 1);
  const dotX = Math.sin(relBearingRad) * scale * (radius - dotSize - 4);
  const dotY = -Math.cos(relBearingRad) * scale * (radius - dotSize - 4);

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: radius }]}>
      {/* Range rings */}
      {RINGS.map((r, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            width: size * r,
            height: size * r,
            borderRadius: (size * r) / 2,
            borderWidth: 1,
            borderColor: 'rgba(46,125,94,0.35)',
            top: radius - (size * r) / 2,
            left: radius - (size * r) / 2,
          }}
        />
      ))}

      {/* Cross lines */}
      <View style={[styles.line, styles.lineH, { width: size * 0.85 }]} />
      <View style={[styles.line, styles.lineV, { height: size * 0.85 }]} />

      {/* Range label */}
      {size >= 150 && (
        <Text style={[styles.rangeLabel, { top: radius - (size * 0.33) / 2 - 14, left: radius + 4 }]}>
          {Math.round(maxDist * 0.33)}m
        </Text>
      )}

      {/* Target dot */}
      <View
        style={[
          styles.targetDot,
          {
            width: dotSize,
            height: dotSize,
            borderRadius: dotSize / 2,
            backgroundColor: spotColor || '#e53e3e',
            left: radius + dotX - dotSize / 2,
            top: radius + dotY - dotSize / 2,
          },
        ]}
      />

      {/* User dot (center, triangle pointing up = phone direction) */}
      <View style={[styles.userDot, {
        width: userDotSize,
        height: userDotSize,
        borderRadius: userDotSize / 2,
        left: radius - userDotSize / 2,
        top: radius - userDotSize / 2,
      }]} />

      {/* North label */}
      {size >= 150 && <Text style={styles.northLabel}>↑ előre</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(10,20,30,0.85)',
    borderWidth: 2,
    borderColor: 'rgba(46,125,94,0.6)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    position: 'absolute',
    backgroundColor: 'rgba(46,125,94,0.2)',
  },
  lineH: { height: 1 },
  lineV: { width: 1 },
  targetDot: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#fff',
    elevation: 4,
  },
  userDot: {
    position: 'absolute',
    backgroundColor: '#3182ce',
    borderWidth: 2,
    borderColor: '#fff',
    elevation: 5,
  },
  rangeLabel: {
    position: 'absolute',
    color: 'rgba(46,125,94,0.7)',
    fontSize: 9,
    fontWeight: '600',
  },
  northLabel: {
    position: 'absolute',
    top: 6,
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10,
    fontWeight: '600',
  },
});
