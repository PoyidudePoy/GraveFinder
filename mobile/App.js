import { Pressable, StyleSheet, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import { Lora_700Bold } from '@expo-google-fonts/lora';
import Home from './src/screens/Home';
import Search from './src/screens/Search';
import Record from './src/screens/Record';
import CemeteryMap from './src/screens/CemeteryMap';
import { colors, fonts } from './src/theme';

const Stack = createNativeStackNavigator();

function BackPill({ navigation }) {
  return (
    <Pressable
      onPress={navigation.goBack}
      style={({ pressed }) => [s.back, pressed && s.pressed]}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Go back"
    >
      <Text style={s.arrow}>‹</Text>
    </Pressable>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Lora_700Bold,
  });
  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="dark" />
        <Stack.Navigator
          screenOptions={({ navigation }) => ({
            headerStyle: { backgroundColor: colors.paper },
            headerTintColor: colors.moss,
            headerTitleAlign: 'center',
            headerTitleStyle: { color: colors.moss, fontFamily: fonts.bold, fontSize: 18 },
            headerShadowVisible: false,
            headerBackVisible: false,
            headerLeft: () => <BackPill navigation={navigation} />,
            contentStyle: { backgroundColor: colors.paper },
          })}
        >
          <Stack.Screen name="Home" component={Home} options={{ headerShown: false }} />
          <Stack.Screen name="Search" component={Search} options={{ title: 'Find a burial' }} />
          <Stack.Screen name="Record" component={Record} options={{ title: 'Burial Records' }} />
          <Stack.Screen name="Map" component={CemeteryMap} options={{ title: 'Cemetery map' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  back: {
    backgroundColor: colors.card,
    borderRadius: 16,
    width: 60,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: { fontSize: 26, lineHeight: 28, color: colors.ink, marginTop: -2 },
  pressed: { opacity: 0.7 },
});