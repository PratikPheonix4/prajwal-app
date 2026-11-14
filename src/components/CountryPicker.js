import React, { useMemo, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Modal, ScrollView,
  StyleSheet, Platform, KeyboardAvoidingView,
} from 'react-native';
import { COUNTRIES, POPULAR_COUNTRIES } from '../constants/countries';

const NAVY = '#0A1630';
const NAVY_LIGHT = '#13244A';
const GOLD = '#D4AF37';
const MUTED = '#8A97B5';
const BORDER = '#243764';

function resolveValue(value) {
  if (!value) return null;
  if (typeof value === 'string') {
    const name = value === 'USA' ? 'United States' : value;
    return COUNTRIES.find((c) => c.name === name) || null;
  }
  return value;
}

export default function CountryPicker({ value, onChange, placeholder = 'Select your country' }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = resolveValue(value);

  const { popular, all } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return {
        popular: [],
        all: COUNTRIES.filter((c) => c.name.toLowerCase().includes(q)),
      };
    }
    return {
      popular: POPULAR_COUNTRIES
        .map((n) => COUNTRIES.find((c) => c.name === n))
        .filter(Boolean),
      all: COUNTRIES,
    };
  }, [query]);

  const close = () => { setOpen(false); setQuery(''); };
  const select = (c) => { onChange(c); close(); };

  const renderRow = (c, keyPrefix) => {
    const isSelected = selected?.code === c.code;
    return (
      <TouchableOpacity
        key={keyPrefix + c.code}
        style={styles.row}
        onPress={() => select(c)}
        activeOpacity={0.7}
      >
        <Text style={[styles.rowText, isSelected && styles.rowTextSelected]}>{c.name}</Text>
        {isSelected && <View style={styles.dot} />}
      </TouchableOpacity>
    );
  };

  return (
    <>
      <TouchableOpacity style={styles.field} onPress={() => setOpen(true)} activeOpacity={0.8}>
        <Text style={[styles.fieldText, !selected && styles.placeholder]} numberOfLines={1}>
          {selected ? selected.name : placeholder}
        </Text>
        <View style={styles.chevron} />
      </TouchableOpacity>

      <Modal visible={open} animationType="slide" transparent onRequestClose={close}>
        <View style={styles.backdrop}>
          <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={close} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.sheet}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Select country</Text>
              <TouchableOpacity onPress={close} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={styles.closeText}>Close</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.search}
              value={query}
              onChangeText={setQuery}
              placeholder="Search country"
              placeholderTextColor={MUTED}
              autoCorrect={false}
              autoCapitalize="none"
            />

            <ScrollView
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 24 }}
            >
              {popular.length > 0 && (
                <>
                  <Text style={styles.sectionLabel}>Popular</Text>
                  {popular.map((c) => renderRow(c, 'p-'))}
                  <Text style={styles.sectionLabel}>All countries</Text>
                </>
              )}
              {all.map((c) => renderRow(c, 'a-'))}
              {all.length === 0 && <Text style={styles.empty}>No country found</Text>}
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: NAVY_LIGHT,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 12,
  },
  fieldText: { color: '#FFFFFF', fontSize: 16, flex: 1, marginRight: 12 },
  placeholder: { color: MUTED },
  chevron: {
    width: 9,
    height: 9,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: MUTED,
    transform: [{ rotate: '45deg' }, { translateY: -2 }],
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  backdropTouch: { flex: 1 },
  sheet: {
    maxHeight: '80%',
    backgroundColor: NAVY,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 18,
    borderWidth: 1,
    borderColor: BORDER,
  },
  list: { flexGrow: 0 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sheetTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  closeText: { color: GOLD, fontSize: 15, fontWeight: '600' },
  search: {
    backgroundColor: NAVY_LIGHT,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontSize: 16,
    marginBottom: 8,
  },
  sectionLabel: {
    color: MUTED, fontSize: 12, fontWeight: '700', letterSpacing: 1,
    textTransform: 'uppercase', marginTop: 14, marginBottom: 4,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: BORDER,
  },
  rowText: { color: '#E6EBF7', fontSize: 16 },
  rowTextSelected: { color: GOLD, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: GOLD },
  empty: { color: MUTED, textAlign: 'center', marginTop: 32, fontSize: 15 },
});