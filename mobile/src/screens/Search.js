import { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, FlatList, Pressable, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { get } from '../api';
import { getRecent } from '../recent';
import { years } from '../geo';
import { colors, fonts } from '../theme';

export default function Search({ navigation, route }) {
  const [q, setQ] = useState(route.params?.q || '');
  const [rows, setRows] = useState([]);
  const [recent, setRecent] = useState([]);
  const [state, setState] = useState('idle');

  // Refresh the recently viewed list whenever the user comes back to this screen.
  useFocusEffect(
    useCallback(() => {
      getRecent().then(setRecent);
    }, [])
  );

  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setRows([]);
      setState('idle');
      return;
    }
    setState('loading');
    const t = setTimeout(() => {
      get('/records?q=' + encodeURIComponent(term))
        .then((r) => {
          setRows(r);
          setState('done');
        })
        .catch(() => setState('error'));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const message = {
    idle: 'Type a first name, last name, or full name. Partial names work.',
    error: 'Could not reach the cemetery records. Check that the server is running and your phone is on the same network.',
    done: rows.length ? '' : `No burial record matches “${q.trim()}”. Check the spelling or try fewer letters.`,
    loading: 'Searching…',
  }[state];

  const idle = state === 'idle';

  return (
    <View style={s.screen}>
      <View style={s.searchBox}>
        <Text style={s.searchLabel}>SEARCH THE BURIAL REGISTER</Text>
        <TextInput
          style={s.input}
          value={q}
          onChangeText={setQ}
          placeholder="Enter a first or last name"
          placeholderTextColor={colors.muted}
          autoFocus={!route.params?.q}
          autoCorrect={false}
          accessibilityLabel="Name of the deceased"
        />
      </View>
      {!!message && <Text style={s.message}>{message}</Text>}
      <FlatList
        style={s.list}
        contentContainerStyle={s.listContent}
        data={idle ? recent : rows}
        keyExtractor={(r) => String(r.id)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={idle && recent.length > 0 ? <Text style={s.heading}>Recently Viewed</Text> : null}
        renderItem={({ item: r }) => {
          const place = r.grave_number ? `Section ${r.section}, grave ${r.grave_number}` : 'No grave assigned yet';
          return (
            <Pressable
              style={({ pressed }) => [s.card, pressed && s.pressed]}
              onPress={() => navigation.navigate('Record', { id: r.id })}
              accessibilityRole="button"
              accessibilityLabel={idle ? `${r.full_name}. ${place}` : `${r.full_name}. ${years(r)}. ${place}`}
            >
              <Text style={s.name}>{r.full_name}</Text>
              {!idle && <Text style={s.years}>{years(r)}</Text>}
              <Text style={s.meta}>{place}</Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 22, paddingTop: 12, backgroundColor: colors.paper },
  searchBox: { backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 14 },
  searchLabel: { color: colors.muted, fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.1, marginBottom: 8 },
  input: {
    backgroundColor: colors.paper, borderRadius: 12, minHeight: 52, paddingVertical: 12, paddingHorizontal: 16,
    fontFamily: fonts.medium, fontSize: 16, color: colors.ink, borderWidth: 1, borderColor: colors.line,
  },
  message: { fontFamily: fonts.regular, color: colors.muted, marginTop: 16, fontSize: 15, lineHeight: 22, paddingHorizontal: 4 },
  list: { marginTop: 20 },
  listContent: { paddingBottom: 32 },
  heading: { fontFamily: fonts.serif, fontSize: 21, color: colors.ink, marginBottom: 12 },
  card: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.line, borderLeftWidth: 4, borderLeftColor: colors.gold, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 10, minHeight: 72, justifyContent: 'center' },
  name: { fontFamily: fonts.semi, fontSize: 16, color: colors.ink },
  years: { fontFamily: fonts.semi, fontSize: 14, color: colors.moss, marginTop: 4 },
  meta: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, marginTop: 2 },
  pressed: { opacity: 0.7 },
});