import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

const TILE_BG = '#111827';
const BORDER = 'rgba(255, 255, 255, 0.08)';
const GOLD = '#FFB800';
const NAVY = '#0A0F2C';
const MUTED = '#8A97B5';
const WHITE = '#FFFFFF';
const SKELETON_BG = 'rgba(255, 255, 255, 0.06)';

const ICON_BY_KEY = {
  payments: 'receipt-outline',
  spent: 'trending-down-outline',
  runway: 'time-outline',
};

/**
 * Three separate rounded tiles in a row: Payments, Spent, Runway.
 * Each tile has a gold icon badge (Ionicons), an uppercase label, a bold
 * value that never wraps, and a caption below it.
 *
 * Props:
 *   columns: array of { key, label, value, caption?, loading?, valueFontSize? }
 *     - key: stable key for the .map() child
 *     - loading: pulsing skeleton bars in place of the value/caption
 *     - valueFontSize: override the default value font size for this tile
 */
export default function StatsCard({ columns }) {
  return (
    <View style={styles.row}>
      {columns.map((col) => (
        <View key={col.key} style={styles.tile}>
          <View style={styles.iconBadge}>
            <Ionicons
              name={ICON_BY_KEY[col.key] || 'help-circle-outline'}
              size={20}
              color={NAVY}
            />
          </View>
          {col.loading ? (
            <>
              <Text style={styles.label}>{col.label}</Text>
              <View style={styles.skeleton} />
              <View style={styles.skeletonWide} />
            </>
          ) : (
            <>
              <Text style={styles.label}>{col.label}</Text>
              <Text
                style={[
                  styles.value,
                  col.valueFontSize && { fontSize: col.valueFontSize },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {col.value == null ? '--' : col.value}
              </Text>
              {col.caption ? <Text style={styles.caption}>{col.caption}</Text> : null}
            </>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  tile: {
    flex: 1,
    backgroundColor: TILE_BG,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    padding: 14,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  label: {
    fontSize: 11,
    letterSpacing: 1.2,
    color: MUTED,
    textTransform: 'uppercase',
    marginBottom: 6,
    textAlign: 'center',
  },
  value: {
    fontSize: 22,
    fontWeight: '700',
    color: WHITE,
    textAlign: 'center',
    marginBottom: 4,
  },
  caption: {
    fontSize: 12,
    color: MUTED,
    textAlign: 'center',
  },
  skeleton: {
    height: 20,
    width: '55%',
    backgroundColor: SKELETON_BG,
    borderRadius: 4,
    marginBottom: 6,
    alignSelf: 'center',
  },
  skeletonWide: {
    height: 12,
    width: '80%',
    backgroundColor: SKELETON_BG,
    borderRadius: 4,
    alignSelf: 'center',
  },
});
