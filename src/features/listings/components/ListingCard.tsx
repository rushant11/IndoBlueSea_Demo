import React, { useMemo } from 'react';
import {
  StyleSheet,
  Text,
  useColorScheme,
  View,
  type ViewStyle,
} from 'react-native';
import type { Listing } from '../types';

type Props = {
  listing: Listing;
  style?: ViewStyle;
};

function formatPostedDate(date: Date): string {
  try {
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export function ListingCard({ listing, style }: Props) {
  const scheme = useColorScheme();
  const palette = useMemo(
    () =>
      scheme === 'dark'
        ? {
            card: '#1c1c1e',
            border: '#38383a',
            title: '#f2f2f7',
            meta: '#98989d',
            chipBg: '#2c2c2e',
            chipText: '#e5e5ea',
          }
        : {
            card: '#ffffff',
            border: '#e5e5ea',
            title: '#1c1c1e',
            meta: '#636366',
            chipBg: '#f2f2f7',
            chipText: '#3a3a3c',
          },
    [scheme],
  );

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.card,
          borderColor: palette.border,
        },
        style,
      ]}>
      <Text style={[styles.title, { color: palette.title }]} numberOfLines={2}>
        {listing.title}
      </Text>
      <View style={styles.row}>
        <View style={[styles.chip, { backgroundColor: palette.chipBg }]}>
          <Text style={[styles.chipText, { color: palette.chipText }]}>
            {listing.category}
          </Text>
        </View>
        <View style={[styles.chip, { backgroundColor: palette.chipBg }]}>
          <Text style={[styles.chipText, { color: palette.chipText }]}>
            {listing.area}
          </Text>
        </View>
      </View>
      <Text style={[styles.date, { color: palette.meta }]}>
        Posted {formatPostedDate(listing.postedDate)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    marginBottom: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  date: {
    fontSize: 13,
  },
});
