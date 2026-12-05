import { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, Image, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { getRecent } from '../recent';
import { hasSeenOnboarding, markOnboardingSeen } from '../onboardingStorage';
import Onboarding from '../Onboarding';
import { colors, fonts } from '../theme';

export default function Home({ navigation }) {
  const [q, setQ] = useState('');
  const [recent, setRecent] = useState([]);
  const [showHelp, setShowHelp] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getRecent().then(setRecent);
    }, [])
  );

  useEffect(() => {
    hasSeenOnboarding().then((seen) => {
      if (!seen) setShowHelp(true);
    });
  }, []);

  const closeHelp = () => {
    setShowHelp(false);
    markOnboardingSeen();
  };

  const search = () => navigation.navigate('Search', { q });
  const press = (base) => ({ pressed }) => [base, pressed && s.pressed];

  return (
    <SafeAreaView style={s.screen}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Pressable style={press(s.help)} onPress={() => setShowHelp(true)} hitSlop={12} accessibilityRole="button" accessibilityLabel="How to use GraveFinder">
          <Text style={s.helpLink}>How to use ⓘ</Text>
        </Pressable>

        <View style={s.header}>
          <View style={s.brandRow}>
            <Image source={require('../../assets/logo.png')} style={s.logo} accessibilityLabel="Park seal" />
            <View style={s.brandText}>
              <Text style={s.official}>OFFICIAL GRAVE LOCATOR</Text>
              <Text style={s.park}>Hardin ng Alaala</Text>
              <Text style={s.parkSub}>MEMORIAL PARK</Text>
            </View>
          </View>
          <Text style={s.title}>Find a loved one</Text>
          <Text style={s.sub}>Konting lapit, sa mga taong 'di malilimutan.</Text>
        </View>

        <View style={s.searchPanel}>
          <Text style={s.searchLabel}>SEARCH THE BURIAL REGISTER</Text>
          <TextInput
            style={s.input}
            placeholder="Enter a first or last name"
            placeholderTextColor={colors.muted}
            value={q}
            onChangeText={setQ}
            onSubmitEditing={search}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Search by first or last name"
          />
          <Pressable style={press(s.primary)} onPress={search} accessibilityRole="button">
            <Text style={s.primaryText}>Search records</Text>
          </Pressable>
          <Pressable style={press(s.mapLink)} onPress={() => navigation.navigate('Map')} accessibilityRole="button">
            <Text style={s.mapLinkText}>Explore the cemetery map  ›</Text>
          </Pressable>
        </View>

        <View style={s.recent}>
          <View style={s.sectionHeading}>
            <Text style={s.heading}>Recently viewed</Text>
            <View style={s.headingRule} />
          </View>
          {recent.length === 0 ? (
            <Text style={s.hint}>Search for a name to get started. Burials you open will appear here so you can find them again quickly.</Text>
          ) : (
            recent.map((r) => {
              const place = r.grave_number ? `Section ${r.section}, grave ${r.grave_number}` : 'No grave assigned';
              return (
                <Pressable
                  key={r.id}
                  style={press(s.card)}
                  onPress={() => navigation.navigate('Record', { id: r.id })}
                  accessibilityRole="button"
                  accessibilityLabel={`${r.full_name}. ${place}`}
                >
                  <Text style={s.name}>{r.full_name}</Text>
                  <Text style={s.meta}>{place}</Text>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>
      <Onboarding visible={showHelp} onClose={closeHelp} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 32 },
  help: { alignSelf: 'flex-end', paddingVertical: 6 },
  helpLink: { color: colors.moss, fontSize: 14, fontFamily: fonts.medium },
  header: { backgroundColor: colors.moss, borderRadius: 24, padding: 20, marginTop: 6, marginBottom: 18 },
  brandRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 22 },
  logo: { width: 48, height: 48, resizeMode: 'contain', marginRight: 12, backgroundColor: '#FFFFFF', borderRadius: 24, padding: 4 },
  brandText: { flex: 1 },
  official: { color: colors.gold, fontSize: 10, letterSpacing: 1.4, fontFamily: fonts.bold },
  park: { color: '#FFFFFF', fontFamily: fonts.semi, fontSize: 16, marginTop: 2 },
  parkSub: { color: '#D7E4DB', fontFamily: fonts.medium, fontSize: 10, letterSpacing: 1.4, marginTop: 1 },
  title: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 38, color: '#FFFFFF' },
  sub: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: '#E1EBE4', marginTop: 5 },
  searchPanel: { backgroundColor: colors.card, borderRadius: 20, borderWidth: 1, borderColor: colors.line, padding: 16 },
  searchLabel: { color: colors.muted, fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.1, marginBottom: 8 },
  input: {
    backgroundColor: colors.paper, borderRadius: 12, minHeight: 52, paddingVertical: 12, paddingHorizontal: 16,
    fontSize: 16, fontFamily: fonts.medium, color: colors.ink, borderWidth: 1, borderColor: colors.line,
  },
  primary: { backgroundColor: colors.moss, borderRadius: 12, minHeight: 52, paddingVertical: 12, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontFamily: fonts.semi },
  mapLink: { alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 8, marginTop: 2 },
  mapLinkText: { color: colors.moss, fontSize: 14, fontFamily: fonts.semi },
  recent: { marginTop: 26 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  heading: { fontFamily: fonts.serif, fontSize: 21, color: colors.ink, marginRight: 12 },
  headingRule: { height: 1, backgroundColor: colors.line, flex: 1 },
  hint: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.muted },
  card: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.line, borderLeftWidth: 4, borderLeftColor: colors.gold, paddingVertical: 12, paddingHorizontal: 14, minHeight: 64, marginBottom: 10, justifyContent: 'center' },
  name: { fontFamily: fonts.semi, fontSize: 16, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, marginTop: 2 },
  pressed: { opacity: 0.7 },
});