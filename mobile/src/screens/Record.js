import { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { get } from '../api';
import { addRecent } from '../recent';
import { colors, fonts } from '../theme';

const fmt = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });

// Grave numbers look like A2-R1-03: the last part is the grave's position in its row.
const positionInRow = (num) => {
  const n = parseInt(String(num || '').split('-').pop(), 10);
  return Number.isFinite(n) ? n : null;
};

function Group({ title, rows }) {
  if (!rows.length) return null;
  return (
    <View style={s.group}>
      <Text style={s.groupTitle}>{title}</Text>
      <View style={s.card}>
        {rows.map(([k, v], i) => (
          <View key={k} style={[s.row, i === rows.length - 1 && s.rowLast]}>
            <Text style={s.key}>{k}</Text>
            <Text style={s.value}>{v}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function Record({ navigation, route }) {
  const [r, setR] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    get('/records/' + route.params.id)
      .then((rec) => {
        setR(rec);
        addRecent(rec);
      })
      .catch(() => setError(true));
  }, [route.params.id]);

  if (error) return <Text style={s.error}>This record could not be loaded.</Text>;
  if (!r) return null;

  // Rows without a value are left out instead of showing "Not recorded".
  const dates = [
    ['Date of birth', r.date_of_birth],
    ['Date of death', r.date_of_death],
    ['Burial date', r.burial_date],
  ].filter(([, v]) => v).map(([k, v]) => [k, fmt(v)]);

  const place = [
    ['Section', r.section],
    ['Block', r.block],
    ['Row', r.row],
    ['Grave number', r.grave_number],
  ].filter(([, v]) => v);

  const pos = positionInRow(r.grave_number);
  const directions = `Go to Section ${r.section}, Block ${r.block}. Look for Row ${r.row}${pos ? `, grave ${pos}` : ''}.`;

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.screen}>
      <View style={s.hero}>
        <Text style={s.eyebrow}>BURIAL RECORD</Text>
        <Text style={s.name}>{r.full_name}</Text>
        {r.grave_id ? (
          <Text style={s.line}>SECTION {r.section}  ·  GRAVE {r.grave_number}</Text>
        ) : (
          <Text style={s.note}>This person has not been assigned a grave location yet. Please ask the cemetery office.</Text>
        )}
      </View>
      {r.grave_id ? (
        <>
          <Pressable
            style={({ pressed }) => [s.button, pressed && s.pressed]}
            onPress={() => navigation.navigate('Map', { graveId: r.grave_id })}
            accessibilityRole="button"
          >
            <Text style={s.buttonText}>Locate grave on map</Text>
          </Pressable>
          <View style={s.guide}>
            <Text style={s.guideTitle}>How to find it</Text>
            <Text style={s.guideText}>{directions}</Text>
          </View>
        </>
      ) : null}
      <Group title="Dates" rows={dates} />
      <Group title="Location" rows={place} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.paper },
  screen: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 32 },
  hero: { backgroundColor: colors.moss, borderRadius: 22, padding: 20, marginBottom: 18 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.4, color: colors.gold, textAlign: 'center', marginBottom: 10 },
  name: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 36, color: '#FFFFFF', textAlign: 'center', marginBottom: 8 },
  line: { fontFamily: fonts.semi, fontSize: 12, letterSpacing: 0.8, color: '#E1EBE4', textAlign: 'center', marginTop: 2 },
  button: {
    alignSelf: 'stretch', backgroundColor: colors.gold, borderRadius: 12, minHeight: 50,
    paddingVertical: 10, paddingHorizontal: 24, justifyContent: 'center', alignItems: 'center', marginTop: 0,
  },
  buttonText: { fontFamily: fonts.semi, fontSize: 16, color: colors.ink },
  guide: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 16, marginTop: 14 },
  guideTitle: { fontFamily: fonts.semi, fontSize: 15, color: colors.moss, marginBottom: 4 },
  guideText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.ink },
  note: { fontFamily: fonts.regular, color: '#E1EBE4', textAlign: 'center', fontSize: 14, lineHeight: 21, marginTop: 4 },
  error: { fontFamily: fonts.regular, color: colors.muted, padding: 24, fontSize: 15, lineHeight: 22 },
  group: { marginTop: 24 },
  groupTitle: { fontFamily: fonts.semi, fontSize: 13, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.muted, marginBottom: 8, marginLeft: 6 },
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 4 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12,
    paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  rowLast: { borderBottomWidth: 0 },
  key: { fontFamily: fonts.semi, fontSize: 15, color: colors.moss },
  value: { fontFamily: fonts.regular, fontSize: 15, color: colors.ink, flexShrink: 1, textAlign: 'right' },
  pressed: { opacity: 0.7 },
});