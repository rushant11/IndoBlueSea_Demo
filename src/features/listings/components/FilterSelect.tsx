import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import type { ListingFilterOption } from '../types';

type Props = {
  label: string;
  value: string | null;
  options: ListingFilterOption[];
  onChange: (value: string | null) => void;
  flex?: number;
};

export function FilterSelect({
  label,
  value,
  options,
  onChange,
  flex,
}: Props) {
  const [open, setOpen] = useState(false);
  const scheme = useColorScheme();
  const palette = useMemo(
    () =>
      scheme === 'dark'
        ? {
            surface: '#2c2c2e',
            text: '#f2f2f7',
            border: '#48484a',
            modalBg: '#1c1c1e',
            rowActive: '#3a3a3c',
            chevron: '#a1a1a6',
          }
        : {
            surface: '#f3f4f6',
            text: '#111827',
            border: '#e5e7eb',
            modalBg: '#ffffff',
            rowActive: '#eef2ff',
            chevron: '#6b7280',
          },
    [scheme],
  );

  const selectedLabel =
    options.find(o => o.value === value)?.label ?? 'All';

  return (
    <View style={[styles.wrap, flex != null ? { flex } : undefined]}>
      <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${selectedLabel}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.control,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
            opacity: pressed ? 0.92 : 1,
          },
        ]}>
        <Text
          style={[styles.controlText, { color: palette.text }]}
          numberOfLines={1}>
          {selectedLabel}
        </Text>
        <View style={styles.chevronWrap}>
          <Text style={[styles.chevron, { color: palette.chevron }]}>▾</Text>
        </View>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={[
              styles.sheet,
              { backgroundColor: palette.modalBg },
              Platform.OS === 'ios'
                ? {
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.2,
                    shadowRadius: 24,
                  }
                : { elevation: 8 },
            ]}
            onPress={e => e.stopPropagation()}>
            <Text style={[styles.sheetTitle, { color: palette.text }]}>
              {label}
            </Text>
            <FlatList
              data={options}
              keyExtractor={item =>
                item.value === null ? '__all__' : item.value
              }
              renderItem={({ item }) => {
                const active = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.optionRow,
                      {
                        backgroundColor: active
                          ? palette.rowActive
                          : pressed
                            ? palette.rowActive
                            : 'transparent',
                      },
                    ]}>
                    <Text
                      style={[
                        styles.optionText,
                        { color: palette.text },
                        active && styles.optionTextActive,
                      ]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    minWidth: 0,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginBottom: 8,
    opacity: 0.85,
  },
  control: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  controlText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  chevronWrap: {
    minWidth: 28,
    minHeight: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chevron: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '600',
    textAlign: 'center',
    includeFontPadding: false,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  sheet: {
    borderRadius: 16,
    maxHeight: '72%',
    paddingVertical: 4,
    overflow: 'hidden',
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  optionRow: {
    paddingHorizontal: 18,
    paddingVertical: 15,
  },
  optionText: {
    fontSize: 16,
  },
  optionTextActive: {
    fontWeight: '600',
  },
});
