import { expireCachedMedia } from "@/utils/cacheMedia";
import { restoreAppearance, useAppearance } from "@/constants/appearance";
import { Colors } from "@/constants/Colors";
import { AppStateProvider } from "@/context/AppStateContext";
import { restoreLanguage, useLanguage } from "@/constants/language";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useState, useEffect } from "react";
import { Platform, View } from "react-native";
import "react-native-reanimated";

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary
} from "expo-router";

export const unstable_settings = {
  initialRouteName: "index",
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [ready,setReady] = useState(false);
  const [loaded, error] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
    "FiraCode-Regular": require("../assets/fonts/FiraCode-Regular.ttf"),
    "SF-Pro-Rounded-Bold": require("../assets/fonts/SF-Pro-Rounded-Bold.otf"),
    "Goldman-Bold": require("../assets/fonts/Goldman-Bold.ttf"),
    "Goldman-Regular": require("../assets/fonts/Goldman-Regular.ttf"),
    "Thmanyah-Sans": require("../assets/fonts/thmanyahsans-Regular.otf"),
    "Thmanyah-Regular": require("../assets/fonts/thmanyahserifdisplay-Regular.otf"),
    "Thmanyah-Medium": require("../assets/fonts/thmanyahserifdisplay-Medium.otf"),
    "Thmanyah-Bold": require("../assets/fonts/thmanyahserifdisplay-Bold.otf"),
    "Thmanyah-Black": require("../assets/fonts/thmanyahserifdisplay-Black.otf"),
    "Thmanyah-Light": require("../assets/fonts/thmanyahserifdisplay-Light.otf"),
    ...FontAwesome.font,
  });

  useEffect(() => {
    void expireCachedMedia().catch(() => {});
    Promise.allSettled([restoreLanguage(),restoreAppearance()]).then(()=>setReady(true));
  }, []);

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded && ready) {
      SplashScreen.hideAsync();
    }
  }, [loaded,ready]);

  if (!loaded || !ready) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const {palette,isLight} = useAppearance();
  const locale = useLanguage();
  const direction = locale === "ar" ? "rtl" : "ltr";
  useEffect(()=>{
    if (Platform.OS === "web") {
      document.documentElement.lang=locale;
      document.documentElement.dir=direction;
    }
  },[direction,locale]);
  return (
    <AppStateProvider>
      <View key={locale} style={{ flex: 1, direction, backgroundColor: palette.background }}>
        <StatusBar style={isLight ? "dark" : "light"} />
        <Stack screenOptions={{headerShown:false, animation:"fade",contentStyle:{backgroundColor:palette.background}}}>
          <Stack.Screen name="index" options={{ headerShown: false, orientation: 'portrait' }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, orientation: 'portrait' }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false, orientation: 'portrait' }} />
        </Stack>
      </View>
    </AppStateProvider>
  );
}
