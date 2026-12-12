import { themedStyles, useAppearance } from "@/constants/appearance";
import { language, localized } from "@/constants/language";
import { formatBytes } from "@/utils/formatBytes";
import { inspectAndroidQueue, type QueueIssue } from "@/utils/inspectAndroidQueue";
import { useIsFocused } from "@react-navigation/native";
import EmptyState from "@/components/common/EmptyState";
import {
  BG_COLOR,
  Colors,
  SPACING,
  Shadows,
  Spacing,
  TEXT_COLOR,
  Typography,
  useDynamicDimensions,
} from "@/constants/constants";
import { translations } from "@/constants/translations";
import { useAppState } from "@/context/AppStateContext";
import { GalleryPhoto } from "@/types/media";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Check, CheckCircle2, ArrowLeft, ArrowRight, Trash2, Undo2 } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Platform,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const GRID_GAP = 8;
const GRID_COLUMNS = 3;

export default function TrashScreen() {
  const styles = useStyles();
  const { palette } = useAppearance();
  const BackArrow = language() === "ar" ? ArrowRight : ArrowLeft;
  const router = useRouter();
  const { trashQueue, trashCount, undoTrash, deleteSelectedTrash, deletionUncertain } = useAppState();
  const [cleaned,setCleaned] = useState(0);
  const [cleanedBytes,setCleanedBytes] = useState(0);
  const [moved,setMoved] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selection,setSelection] = useState<Set<string>>(() => new Set());
  const focused = useIsFocused();
  const [revision, setRevision] = useState(0);
  const [inspection, setInspection] = useState<{
    queue: GalleryPhoto[]; revision: number; issues: Map<string,QueueIssue> | null;
  } | null>(null);
  const inspect = Platform.OS === "android" && trashCount > 0;
  useEffect(() => {
    if (!focused || !inspect || isDeleting) return;
    const subscription = AppState.addEventListener("change",status => {
      if (status === "active") setRevision(n => n + 1);
    });
    return () => subscription.remove();
  }, [focused,inspect,isDeleting]);
  useEffect(() => {
    if (!focused || !inspect || isDeleting) return;
    let active = true;
    inspectAndroidQueue(trashQueue).then(({issues}) => {
      if (active) setInspection({queue:trashQueue,revision,issues});
    }).catch(() => {
      if (active) setInspection({queue:trashQueue,revision,issues:null});
    });
    return () => { active = false; };
  }, [focused,inspect,isDeleting,trashQueue,revision]);
  const current = inspection?.queue === trashQueue && inspection.revision === revision ? inspection : null;
  const ready = !inspect || Boolean(current?.issues);
  const eligible = trashQueue.filter(photo => !current?.issues?.has(photo.id));
  const selectedIds = eligible.filter(photo => selection.has(photo.id)).map(photo => photo.id);
  const number = new Intl.NumberFormat(language());
  const blocked = isDeleting || !ready || !selectedIds.length;
  function toggle(id: string) {
    setSelection(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }
  const { width } = useDynamicDimensions();
  const tileSize = (width - SPACING * 2 - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS;

  const handleDeleteSelected = (recoverable = false) => {
    if (blocked) return;
    Alert.alert(
      recoverable ? localized("نقل الملفات المحددة إلى سلة الجهاز؟","Move selected files to device trash?") : localized("حذف الملفات المحددة؟","Delete selected files?"),
      recoverable ? localized(`عدد الملفات: ${selectedIds.length}. يمكنك استعادتها حتى يحذفها النظام.`,`Selected: ${number.format(selectedIds.length)}. Recovery is available until Android empties the trash.`) : localized(`عدد الملفات المحددة للحذف النهائي: ${number.format(selectedIds.length)}`, `Selected for permanent deletion: ${number.format(selectedIds.length)}`),
      [
        { text: translations.cancel, style: "cancel" },
        {
          text: recoverable ? localized("نقل","Move") : localized("حذف","Delete"),
          style: "destructive",
          onPress: async () => {
            setIsDeleting(true);
            const result = await deleteSelectedTrash(selectedIds,recoverable);
            setIsDeleting(false);

            if (result.success) {
              setSelection(new Set());
              setMoved(recoverable);
              setCleanedBytes(recoverable ? 0 : result.bytes);
              setCleaned(result.count);
            } else {
              setRevision(n => n + 1);
              Alert.alert(
                result.cancelled ? result.message : translations.deleteFailed,
                result.cancelled ? undefined : result.message ?? translations.somethingWentWrong
              );
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item,index }: { item: GalleryPhoto; index:number }) => (
    <View style={[styles.tileWrap, {width: tileSize, height: tileSize}]}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="checkbox"
        accessibilityLabel={localized(`اختيار الملف ${number.format(index+1)} للحذف`,`Select item ${number.format(index+1)} for deletion`)}
        accessibilityState={{checked:selection.has(item.id) && !current?.issues?.has(item.id), disabled:isDeleting || !ready || current?.issues?.has(item.id)}}
        disabled={isDeleting || !ready || current?.issues?.has(item.id)} onPress={()=>toggle(item.id)}>
      <Image
        source={{ uri: item.uri }}
        style={styles.tileImage}
        contentFit="cover"
        cachePolicy="memory-disk"
        recyclingKey={item.id}
      />
        <View style={[styles.checkbox, selection.has(item.id) && !current?.issues?.has(item.id) && styles.checked]}>
          {selection.has(item.id) && !current?.issues?.has(item.id) && <Check color="white" size={16}/>}
        </View>
      </Pressable>
      {current?.issues?.has(item.id) && <Text style={styles.issueBadge}>
        {current.issues.get(item.id) === "changed" ? localized("تتطلب إعادة المراجعة","Review again") : localized("غير متاح","Unavailable")}
      </Text>}
      <Pressable
        disabled={isDeleting}
        style={styles.undoButton}
        onPress={() => {
          setSelection(previous => { const next = new Set(previous); next.delete(item.id); return next; });
          undoTrash(item.id);
        }}
        accessibilityRole="button"
        accessibilityLabel={localized("إزالة من قائمة الحذف","Remove from pending deletion")}
      >
        <Undo2 color="white" size={16} />
      </Pressable>
    </View>
  );

  if (cleaned) return <SafeAreaView style={[styles.container,{justifyContent:"center",padding:24,gap:20}]}>
    <View style={{backgroundColor:Colors.review.summary,borderRadius:28,padding:30,alignItems:"center",gap:16}}>
      <CheckCircle2 color={palette.accent} size={52}/>
      <Text style={[styles.title,{width:"100%",textAlign:"center",lineHeight:42}]}>{localized("اكتمل التنظيف", "Cleanup complete")}</Text>
      <Text style={{fontFamily:"Thmanyah-Bold",fontSize:36,color:"white"}}>{cleaned}</Text>
      {cleanedBytes>0 && <Text style={{fontFamily:"Thmanyah-Sans",color:palette.accent}}>{localized("الحجم المعروف للملفات المحذوفة","Known size of deleted files")} · {formatBytes(cleanedBytes)}</Text>}
      <Text style={{fontFamily:"Thmanyah-Sans",color:"white",textAlign:"center",width:"100%",lineHeight:28}}>{moved ? localized("ملفات نُقلت إلى سلة الجهاز",cleaned === 1 ? "file moved to device trash" : "files moved to device trash") : localized("ملفات حُذفت من الجهاز", cleaned === 1 ? "file deleted from this device" : "files deleted from this device")}</Text>
    </View>
    <Pressable style={{padding:16,alignItems:"center",borderRadius:18,backgroundColor:Colors.sheet.action}} onPress={()=>{setCleaned(0); if (!trashCount) router.dismissTo("/(tabs)/home");}}><Text style={{color:"white",fontFamily:"Thmanyah-Bold"}}>{trashCount ? localized(`العودة إلى القائمة (${number.format(trashCount)})`,`Back to queue (${number.format(trashCount)})`) : localized("متابعة", "Continue")}</Text></Pressable>
  </SafeAreaView>;

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <BackArrow color={palette.text} size={24} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title}>{translations.trashTitle}</Text>
          <Text style={styles.subtitle}>
            {trashCount} {translations.pendingInTrash}
          </Text>
        </View>
      </View>

      {inspect && focused && !isDeleting && (
        !current ? <ActivityIndicator accessibilityLabel={localized("جارٍ التحقق من الملفات","Checking files")} color={palette.accent}/> :
        (!current.issues || current.issues.size > 0) ? <View style={styles.notice}>
          <Text accessibilityRole="alert" style={styles.subtitle}>{current.issues
            ? localized("يمكنك اختيار الملفات المتاحة. للملفات المعلّمة، استعد الوصول إليها ثم أعد التحقق.","Available files can be selected. For marked entries, restore photo access and check again.")
            : localized("تعذّر التحقق من الملفات. راجع إذن الوصول إلى الصور.", "Could not check the files. Review photo access.")}</Text>
          <Pressable accessibilityRole="button" style={styles.retry} onPress={()=>setRevision(n=>n+1)}>
            <Text style={styles.retryText}>{localized("إعادة التحقق","Check again")}</Text>
          </Pressable>
        </View> : null)}
      {deletionUncertain && <Text accessibilityRole="alert" style={[styles.subtitle,{paddingHorizontal:SPACING}]}>{localized("لم يتأكد فرز من نتيجة الحذف السابق. راجع القائمة وأزل أي عنصر غير متاح قبل المحاولة مجددًا.", "The previous deletion was not confirmed. Review the queue and remove unavailable items before retrying.")}</Text>}
      {trashCount === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={Trash2}
            title={translations.trashEmpty}
            message={translations.trashEmptyMessage}
          />
        </View>
      ) : (
        <>
          <View style={styles.selectionBar}>
            <Text style={styles.subtitle}>{localized(`المحدد: ${number.format(selectedIds.length)}`,`Selected: ${number.format(selectedIds.length)}`)}</Text>
            <Pressable accessibilityRole="button" disabled={!ready || isDeleting || !eligible.length} style={styles.retry}
              onPress={()=>setSelection(selectedIds.length === eligible.length ? new Set() : new Set(eligible.map(p=>p.id)))}>
              <Text style={styles.retryText}>{eligible.length && selectedIds.length === eligible.length ? localized("إلغاء التحديد","Clear selection") : localized("تحديد المتاح","Select available")}</Text>
            </Pressable>
          </View>
          <FlatList
            data={trashQueue}
            keyExtractor={(item) => item.id}
            numColumns={GRID_COLUMNS}
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.grid}
            renderItem={renderItem}
            removeClippedSubviews
            windowSize={5}
          />

          <View style={styles.footer}>
            {Platform.OS==="android" && Number(Platform.Version)>=30 && <Pressable accessibilityRole="button" disabled={blocked}
              onPress={()=>handleDeleteSelected(true)} style={[styles.deleteButton,{backgroundColor:Colors.collection.library,marginBottom:8},blocked&&styles.buttonDisabled]}>
              <Text style={styles.deleteButtonText}>{localized("نقل إلى سلة الجهاز","Move to device trash")}</Text>
            </Pressable>}
            <Pressable
              style={[styles.deleteButton, blocked && styles.buttonDisabled]}
              onPress={()=>handleDeleteSelected()}
              disabled={blocked}
            >
              {isDeleting ? (
                <ActivityIndicator color={palette.text} />
              ) : (
                <Text style={styles.deleteButtonText}>
                  {localized("حذف المحدد","Delete selected")} ({number.format(selectedIds.length)})
                </Text>
              )}
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.background,
  },
  header: {
    paddingHorizontal: SPACING,
    paddingTop: 10,
    paddingBottom: 16,
    gap: 6,
    flexDirection: "row",
    alignItems: "center",
  },
  backButton: {
    padding: 8,
    marginEnd: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    ...Typography.styles.h2,
    color: palette.text,
    textAlign:"auto",
  },
  subtitle: {
    ...Typography.styles.body2,
    color: palette.textSecondary,
    textAlign:"auto",
  },
  grid: {
    paddingHorizontal: SPACING,
    paddingBottom: Spacing.lg,
    gap: GRID_GAP,
  },
  row: {
    gap: GRID_GAP,
  },
  tileWrap: {

    borderRadius: Spacing.radius.md,
    overflow: "hidden",
    backgroundColor: Colors.neutral.white,
  },
  tileImage: {
    width: "100%",
    height: "100%",
  },
  selectionBar:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingHorizontal:SPACING},
  checkbox:{position:"absolute",top:8,start:8,width:24,height:24,borderRadius:12,borderWidth:2,borderColor:"white",backgroundColor:Colors.overlay.dark,alignItems:"center",justifyContent:"center"},
  checked:{backgroundColor:Colors.review.keep},
  issueBadge: {
    position:"absolute",bottom:0,start:0,end:0,padding:4,textAlign:"center",
    color:palette.text,backgroundColor:Colors.review.discard,fontFamily:Typography.fontFamily.bold,
  },
  notice:{backgroundColor:palette.surface,marginHorizontal:SPACING,marginBottom:Spacing.sm,
    padding:Spacing.md,borderRadius:Spacing.radius.md},
  retry:{minHeight:48,justifyContent:"center",alignSelf:"flex-start"},
  retryText:{color:palette.accent,fontFamily:Typography.fontFamily.bold},
  undoButton: {
    position: "absolute",
    top: Spacing.sm,
    end: Spacing.sm,
    width: 48,
    height: 48,
    borderRadius: Spacing.icon.lg / 2,
    backgroundColor: Colors.overlay.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    paddingVertical: Spacing.md,
    paddingHorizontal: SPACING,
  },
  deleteButton: {
    backgroundColor: Colors.accent.trash,
    paddingVertical: Spacing.lg,
    borderRadius: Spacing.radius.lg,
    alignItems: "center",
    ...Shadows.components.button,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  deleteButtonText: {
    ...Typography.styles.button,
    color: Colors.neutral.white,
  },
  emptyWrap: {
    flex: 1,
  },
}));
