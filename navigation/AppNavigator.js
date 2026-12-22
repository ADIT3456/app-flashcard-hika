import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../components/theme';
import { NavigationContainer, getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Kana Screens
import HomeScreen from '../screens/HomeScreen';
import SessionSetupScreen from '../screens/SessionSetupScreen';
import FlashcardScreen from '../screens/FlashcardScreen';
import QuizSetupScreen from '../screens/QuizSetupScreen';
import QuizScreen from '../screens/QuizScreen';
import ProgressScreen from '../screens/ProgressScreen';
import KanaPracticeScreen from '../screens/KanaPracticeScreen';
import KatakanaWordsScreen from '../screens/KatakanaWordsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CompanionScreen from '../screens/CompanionScreen';
import MissionsScreen from '../screens/MissionsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import LessonPathScreen from '../screens/LessonPathScreen';
import LessonScreen from '../screens/LessonScreen';

// Kotoba Screens
import KotobaListScreen from '../screens/Kotoba/KotobaListScreen';
import KotobaDetailScreen from '../screens/Kotoba/KotobaDetailScreen';
import KotobaFlashcardScreen from '../screens/Kotoba/KotobaFlashcardScreen';
import MinnaChapterDetailScreen from '../screens/Kotoba/MinnaChapterDetailScreen';
import MinnaFlashcardScreen from '../screens/Kotoba/MinnaFlashcardScreen';
import MinnaQuizScreen from '../screens/Kotoba/MinnaQuizScreen';

// JLPT Screens
import JLPTHomeScreen from '../screens/JLPT/JLPTHomeScreen';
import JLPTPracticeScreen from '../screens/JLPT/JLPTPracticeScreen';
import JLPTMockTestScreen from '../screens/JLPT/JLPTMockTestScreen';
import JLPTResultScreen from '../screens/JLPT/JLPTResultScreen';
import JLPTProgressScreen from '../screens/JLPT/JLPTProgressScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function KanaStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen name="SessionSetup" component={SessionSetupScreen} />
      <Stack.Screen name="Flashcard" component={FlashcardScreen} />
      <Stack.Screen name="KanaPractice" component={KanaPracticeScreen} />
      <Stack.Screen name="KatakanaWords" component={KatakanaWordsScreen} />
      <Stack.Screen name="QuizSetup" component={QuizSetupScreen} />
      <Stack.Screen name="QuizPlay" component={QuizScreen} />
      <Stack.Screen name="KotobaDetail" component={KotobaDetailScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="Companion" component={CompanionScreen} />
      <Stack.Screen name="Missions" component={MissionsScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="LessonPath" component={LessonPathScreen} />
      <Stack.Screen name="Lesson" component={LessonScreen} />
    </Stack.Navigator>
  );
}

function KotobaStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="KotobaList" component={KotobaListScreen} />
      <Stack.Screen name="KotobaDetail" component={KotobaDetailScreen} />
      <Stack.Screen name="KotobaFlashcard" component={KotobaFlashcardScreen} />
      <Stack.Screen name="MinnaChapterDetail" component={MinnaChapterDetailScreen} />
      <Stack.Screen name="MinnaFlashcard" component={MinnaFlashcardScreen} />
      <Stack.Screen name="MinnaQuiz" component={MinnaQuizScreen} />
    </Stack.Navigator>
  );
}

function JLPTStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="JLPTHome" component={JLPTHomeScreen} />
      <Stack.Screen name="JLPTPractice" component={JLPTPracticeScreen} />
      <Stack.Screen name="JLPTMockTest" component={JLPTMockTestScreen} />
      <Stack.Screen name="JLPTResult" component={JLPTResultScreen} />
      <Stack.Screen name="JLPTProgress" component={JLPTProgressScreen} />
      <Stack.Screen name="KotobaDetail" component={KotobaDetailScreen} />
    </Stack.Navigator>
  );
}

const TAB_META = {
  KanaTab: { label: 'Kana', icon: 'layers' },
  KotobaTab: { label: 'Kotoba', icon: 'book-open' },
  JLPTTab: { label: 'JLPT', icon: 'award' },
  ProgressTab: { label: 'Progres', icon: 'bar-chart-2' },
};

const HIDE_TAB_BAR_ON = ['SessionSetup', 'Flashcard', 'QuizPlay', 'KotobaFlashcard', 'MinnaFlashcard', 'MinnaQuiz', 'JLPTPractice', 'JLPTMockTest', 'JLPTResult', 'Lesson'];

function FloatingTabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  const focusedRoute = state.routes[state.index];
  const nestedRoute = getFocusedRouteNameFromRoute(focusedRoute);
  if (HIDE_TAB_BAR_ON.includes(nestedRoute)) return null;
  return (
    <View style={[styles.tabBarWrap, { bottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.tabBar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const meta = TAB_META[route.name] || { label: route.name, icon: 'circle' };
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
          };
          const onLongPress = () => navigation.emit({ type: 'tabLongPress', target: route.key });
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={meta.label}
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.8}
              style={[styles.tabItem, focused && styles.tabItemActive]}
            >
              <Feather name={meta.icon} size={23} color={focused ? colors.blue : colors.faint} />
              <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>{meta.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <FloatingTabBar {...props} />}
      >
        <Tab.Screen name="KanaTab" component={KanaStack} options={{ tabBarLabel: 'Kana' }} />
        <Tab.Screen name="KotobaTab" component={KotobaStack} options={{ tabBarLabel: 'Kotoba' }} />
        <Tab.Screen name="JLPTTab" component={JLPTStack} options={{ tabBarLabel: 'JLPT' }} />
        <Tab.Screen name="ProgressTab" component={ProgressScreen} options={{ tabBarLabel: 'Progres' }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBarWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 36,
    padding: 8,
    shadowColor: colors.blue,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: radius.pill,
    gap: 2,
  },
  tabItemActive: { backgroundColor: colors.lightBlue },
  tabLabel: { fontSize: 11, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.faint },
  tabLabelActive: { color: colors.blue, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
});
