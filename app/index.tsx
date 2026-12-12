import SplashScreen from "@/components/common/SplashScreen";
import { isOnboardingComplete } from "@/storage/onboardingStorage";
import { localized } from "@/constants/language";
import EmptyState from "@/components/common/EmptyState";
import { RefreshCw } from "lucide-react-native";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";

export default function Index() {
  const [isReady, setIsReady] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(false);

  const [failed,setFailed] = useState(false);
  const [attempt,setAttempt] = useState(0);
  useEffect(() => {
    isOnboardingComplete().then((done) => {
      setOnboardingDone(done);
      setIsReady(true);
    }).catch(() => setFailed(true));
  }, [attempt]);

  if (failed) return <EmptyState icon={RefreshCw} title={localized("تعذّر فتح فرز","Could not start Farz")} message={localized("تعذّرت قراءة الإعدادات.","Settings could not be read.")} actionLabel={localized("إعادة المحاولة","Retry")} onAction={() => {setFailed(false);setAttempt(n => n + 1);}}/>;

  if (!isReady) {
    return <SplashScreen />;
  }

  if (!onboardingDone) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)/home" />;
}
