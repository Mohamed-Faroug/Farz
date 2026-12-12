import { Colors } from "@/constants/designSystem";
import { localized } from "@/constants/language";
import { useAppState } from "@/context/AppStateContext";
import { useRouter } from "expo-router";
import { Share2, ThumbsUp, Trash2, Undo2, X } from "lucide-react-native";
import React from "react";
import * as Sharing from "expo-sharing";
import { cacheMedia } from "@/utils/cacheMedia";
import { androidMedia } from "@/utils/androidMedia";
import { Platform, Alert, StyleSheet, Text, View } from "react-native";
import ActionButton from "./ActionButton";

type ActionBarProps = {
  onKeep: () => void;
  onDelete: () => void;
  video?: boolean;
  currentPhotoId?: string;
  currentPhotoUri: string | null;
};

const ActionBar = ({ onKeep, onDelete, currentPhotoUri, currentPhotoId, video }: ActionBarProps) => {
  const router = useRouter();
  const { undoLastAction, trashCount } = useAppState();

  const handleShare = async () => {
    if (!currentPhotoUri) return;

    try {
      if (!currentPhotoId) return;
      if (Platform.OS === "android") {
        await androidMedia().share(currentPhotoId, Boolean(video), currentPhotoUri);
        return;
      }
      const file = await cacheMedia({id:currentPhotoId,uri:currentPhotoUri});
      await Sharing.shareAsync(file);
    } catch (error) {
      Alert.alert(localized("تعذّرت مشاركة الملف", "Could not share this file"), localized("تحقق من توفّر الملف ومن إذن الوصول إليه.", "Check that the item is still on this device and that Farz has permission to read it."));
    }
  };

  const handleUndo = () => {
    undoLastAction();
  };

  const handleTrashNavigation = () => {
    router.push("/(tabs)/trash");
  };

  return (
    <View style={styles.container}>
      {/* Trash button - leftmost */}
      <ActionButton label={localized("السلة","Trash")}
        icon={<View><Trash2 color="white" size={24}/>{trashCount>0 && <Text style={{position:"absolute",top:-12,end:-14,color:"white",backgroundColor:"#9C4234",borderRadius:9,paddingHorizontal:4,fontSize:11}}>{trashCount}</Text>}</View>}
        onPress={handleTrashNavigation}
        color={Colors.review.utility}
      />

      {/* Delete button - X */}
      <ActionButton label={localized("حذف","Delete")}
        icon={<X color="white" size={32} />}
        onPress={onDelete}
        color={Colors.review.discard}
      />

      {/* Share button */}
      <ActionButton label={localized("مشاركة","Share")}
        icon={<Share2 color="white" size={24} />}
        onPress={handleShare}
        color={Colors.review.share}
      />

      {/* Like/Keep button */}
      <ActionButton label={localized("احتفظ","Keep")}
        icon={<ThumbsUp color="white" size={24} />}
        onPress={onKeep}
        color={Colors.review.keep}
      />

      {/* Undo button - rightmost */}
      <ActionButton label={localized("تراجع","Undo")}
        icon={<Undo2 color="white" size={24} />}
        onPress={handleUndo}
        color={Colors.review.utility}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",

    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    justifyContent: "space-evenly",
    width: "100%",
  },
});

export default ActionBar;