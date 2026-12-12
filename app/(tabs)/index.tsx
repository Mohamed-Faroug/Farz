import { themedStyles, useAppearance } from "@/constants/appearance";
import { formatBytes } from "@/utils/formatBytes";
import { Colors } from "@/constants/designSystem";
import { localized, language } from "@/constants/language";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, ArrowRight } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Linking, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  FadeInUp,
  FadeOutDown
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import Cards from "@/components/cards/Cards";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import PermissionScreen from "@/components/common/PermissionScreen";
import SessionProgress from "@/components/common/SessionProgress";
import ActionBar from "@/components/tabbar/ActionBar";
import { BG_COLOR, TEXT_COLOR, Typography } from "@/constants/constants";
import { translations } from "@/constants/translations";
import { useAppState } from "@/context/AppStateContext";
import { MAX_TRASH_QUEUE_SIZE } from "@/types/appState";
import { useGalleryPhotos } from "@/hooks/useGalleryPhotos";

export default function TabOneScreen() {
  const styles = useStyles();
  const { palette } = useAppearance();
  const BackArrow = language() === "ar" ? ArrowRight : ArrowLeft;
  const router = useRouter();
  const { title, year, month, reviewedAtOpen, album, collection } = useLocalSearchParams<{title?:string; year?:string; month?:string; reviewedAtOpen?:string; album?:string; collection?:string}>();
  const validMonth = /^\d{4}$/.test(year ?? "") && /^(?:[0-9]|1[01])$/.test(month ?? "");
  const { selection: selected } = useAppState();
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);


  const { trashCount, lastAction, excludedPhotoIds, keepPhoto, trashPhoto } =
    useAppState();

  const {
    photos,
    retiredCount,
    totalCount,
    permission,
    isLoading,
    error,
    requestPermission,
    loadMore,
    refresh,
    isLoadingMore,
    hasMore,
  } = useGalleryPhotos(
    validMonth ? new Date(Number(year),Number(month),1).getTime()-1 : undefined,
    validMonth ? new Date(Number(year),Number(month)+1,1).getTime() : undefined,
    album,
    selected === null,
    collection,
  );

  const reviewablePhotos = useMemo(
    () => (selected ?? photos).filter((photo) => !excludedPhotoIds.has(photo.id)),
    [selected, photos, excludedPhotoIds]
  );

  useEffect(() => {
    if (!selected && permission?.granted && hasMore && !error && !isLoading && !isLoadingMore && reviewablePhotos.length <= 10) {
      void loadMore();
    }
  }, [selected, permission?.granted, hasMore, error, isLoading, isLoadingMore, photos.length, reviewablePhotos.length, loadMore]);

  const [initialDecisions] = useState(() => excludedPhotoIds);
  const hasMonthBaseline = validMonth && /^\d+$/.test(reviewedAtOpen ?? "");
  const reviewedInLoaded = (selected ?? photos).length - reviewablePhotos.length;
  const collectionReviewed = useMemo(() => {
    if (selected) return reviewedInLoaded;
    if (!hasMonthBaseline) return reviewedInLoaded + retiredCount;
    const previouslyReviewed = photos.reduce((n,p) => n + Number(initialDecisions.has(p.id)),0);
    return Math.max(0,Number(reviewedAtOpen) + reviewedInLoaded - previouslyReviewed);
  }, [selected, hasMonthBaseline, reviewedInLoaded, retiredCount, photos, initialDecisions, reviewedAtOpen]);

  const photoDate = reviewablePhotos[0]?.displayTime || reviewablePhotos[0]?.creationTime;
  const handleRequestPermission = async () => {
    setIsRequestingPermission(true);
    try {
      if (permission && !permission.canAskAgain) await Linking.openSettings();
      else await requestPermission();
    } catch {
      Alert.alert(localized("تعذّر فتح أذونات الصور","Could not open photo permissions"));
    } finally {
      setIsRequestingPermission(false);
    }
  };



  const showPermissionScreen = !permission?.granted;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push("/(tabs)/home");
    }
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView edges={["top", "bottom", "left", "right"]} style={styles.container}>
        <Animated.View
          entering={FadeInUp.springify()}
          exiting={FadeOutDown.springify()}
          style={styles.header}
        >
          <Pressable accessibilityRole="button" accessibilityLabel={localized("رجوع","Back")} onPress={handleBack} style={styles.backButton}>
            <BackArrow color={palette.text} size={24} />
          </Pressable>
          <View style={{flex:1,alignItems:"center"}}><Text style={[styles.appTitle,{flex:0,textAlign:"center"}]} numberOfLines={1} adjustsFontSizeToFit>{title || translations.appName}</Text>{photoDate ? <Text style={{color:"#BBC1BA",fontFamily:"Thmanyah-Sans"}}>{new Date(photoDate).toLocaleDateString(language(),{day:"numeric",month:"long",year:"numeric",calendar:"gregory"})}</Text>:null}{reviewablePhotos[0]?.fileSize !== undefined && <Text style={{color:palette.accent}}>{formatBytes(reviewablePhotos[0].fileSize)}</Text>}</View>
          {!showPermissionScreen && (
            <SessionProgress
              reviewedCount={collectionReviewed}
              totalCount={selected?.length ?? (hasMonthBaseline ? totalCount : photos.length + retiredCount)}
              loadedOnly={!selected && !hasMonthBaseline && hasMore}
            />
          )}
        </Animated.View>


        <View style={styles.cardsContainer}>
          <ErrorBoundary>
            {showPermissionScreen ? (
              <PermissionScreen
                onRequestPermission={handleRequestPermission}
                isLoading={isRequestingPermission || permission === null && !error}
                isDenied={
                  permission !== null &&
                  !permission.granted &&
                  !permission.canAskAgain
                }
              />
            ) : (
              trashCount >= MAX_TRASH_QUEUE_SIZE ? <Pressable accessibilityRole="button" style={{padding:24}} onPress={()=>router.push("/(tabs)/trash")}><Text style={{color:palette.accent,textAlign:"center"}}>{localized("قائمة الحذف ممتلئة. راجع الملفات لمتابعة الفرز.","Your deletion queue is full. Review it to continue.")}</Text></Pressable> : selected?.length === 0 ? <View style={{padding:28,alignItems:"center",gap:20}}><Text style={{color:palette.text,fontFamily:"Thmanyah-Bold",fontSize:23}}>{localized("لا توجد ملفات في هذه المجموعة", "This collection is empty")}</Text><Text onPress={handleBack} style={{color:palette.accent,fontFamily:"Thmanyah-Sans"}}>{localized("اختيار مجموعة أخرى", "Choose another collection")}</Text></View> : <Cards
                photos={reviewablePhotos}
                complete={Boolean((selected?.length ?? photos.length) && !reviewablePhotos.length && (selected || !hasMore))}
                isLoading={!selected && (isLoading || (hasMore && !error))}
                error={selected ? null : error}
                onRetry={refresh}
                onKeep={keepPhoto}
                onTrash={trashPhoto}
              />
            )}
          </ErrorBoundary>
        </View>

        {/* Action Bar - always visible */}
        {!showPermissionScreen && (reviewablePhotos.length > 0 || trashCount > 0 || lastAction) && (
          <ActionBar
            onKeep={() => trashCount < MAX_TRASH_QUEUE_SIZE && reviewablePhotos.length > 0 && keepPhoto(reviewablePhotos[0])}
            onDelete={() => trashCount < MAX_TRASH_QUEUE_SIZE && reviewablePhotos.length > 0 && trashPhoto(reviewablePhotos[0])}
            currentPhotoUri={reviewablePhotos[0]?.uri ?? null}
            video={reviewablePhotos[0]?.mediaType === "video" || Boolean(reviewablePhotos[0]?.duration)}
            currentPhotoId={reviewablePhotos[0]?.id}
          />
        )}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 24,
    backgroundColor: palette.background,
  },
  appTitle: {
    flex: 1,
    ...Typography.styles.h2,
    color: palette.text,
    textAlign:"auto",
  },
  header: {
    width: "100%",
    alignItems: "center",
    justifyContent: "space-between",
    flexDirection: "row",
    paddingHorizontal: 20,
    marginTop: 10,
  },
  backButton: {
    padding: 8,
  },
  cardsContainer: {
    width: "100%",
    flex: 1,
  },
}));
