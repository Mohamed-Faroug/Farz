import {
  Colors,
  Shadows,
  Spacing,
  SPRING_CONFIG,
  SWIPE_THRESHOLD,
  SWIPE_VELOCITY_THRESHOLD,
  Typography,
} from "@/constants/constants";
import { translations } from "@/constants/translations";
import { SwipeAction } from "@/types/media";
import { triggerKeepHaptic, triggerTrashHaptic } from "@/utils/haptics";

import { useVideoPlayer, VideoView } from "expo-video";
import { Image } from "expo-image";
import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";



type Props = {
  index: number;
  uri: string;
  topCardDragX: SharedValue<number>;
  video?: boolean;
  onSwipe: (action: SwipeAction) => void;
};

function VideoPreview({uri}: {uri: string}) {
  const player = useVideoPlayer(uri);
  return <VideoView player={player} style={styles.image} nativeControls contentFit="contain"/>;
}
const CardItem = ({ index, uri, video, topCardDragX, onSwipe }: Props) => {
  const transformX = useSharedValue(0);
  const transformY = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = 1;
    transformX.value = 0;
    transformY.value = 0;
    if (index === 0) {
      topCardDragX.value = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const triggerHaptic = (action: SwipeAction) => {
    if (action === "keep") {
      triggerKeepHaptic();
    } else {
      triggerTrashHaptic();
    }
  };

  const finishSwipe = (action: SwipeAction) => {
    "worklet";
    scheduleOnRN(triggerHaptic, action);
    opacity.value = withSpring(0, SPRING_CONFIG);
    
    const direction = action === "keep" ? 1 : -1;
    transformX.value = withTiming(direction * 900, {duration:190}, finished => {
      if (finished) {
        topCardDragX.value = 0;
        scheduleOnRN(onSwipe, action);
      }
    });
  };

  const gesture = Gesture.Pan()
    .enabled(index === 0)
    .onUpdate((e) => {
      transformX.value = e.translationX;
      transformY.value = e.translationY * 0.25;
      topCardDragX.value = e.translationX;
    })
    .onEnd((e) => {
      const distance = transformX.value;
      const isTrashSwipe = distance < -SWIPE_THRESHOLD ||
        (distance < 0 && e.velocityX < -SWIPE_VELOCITY_THRESHOLD);
      const isKeepSwipe = distance > SWIPE_THRESHOLD ||
        (distance > 0 && e.velocityX > SWIPE_VELOCITY_THRESHOLD);

      if (isTrashSwipe) {
        finishSwipe("trash");
      } else if (isKeepSwipe) {
        finishSwipe("keep");
      } else {
        opacity.value = withSpring(1, SPRING_CONFIG);
        transformX.value = withSpring(0, SPRING_CONFIG);
        transformY.value = withSpring(0, SPRING_CONFIG);
        topCardDragX.value = withSpring(0, SPRING_CONFIG);
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    const stackRotation = index === 0 ? 0 : index % 2 ? 10 : -10;
    const dragRotation = index === 0 ? transformX.value / 20 : 0;

    let scale = 1;
    if (index > 0) {
      const dragProgress = Math.min(
        Math.abs(topCardDragX.value) / SWIPE_THRESHOLD,
        1
      );
      const baseScale = index === 1 ? 0.96 : 0.92;
      scale = baseScale + dragProgress * (1 - baseScale) * 0.5;
    }

    return {
      opacity: opacity.value,
      zIndex: -index,
      transform: [
        { translateX: transformX.value },
        { translateY: transformY.value },
        { scale },
        { rotate: `${stackRotation + dragRotation}deg` },
      ],
    };
  });

  const keepOverlayStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(
        transformX.value,
        [0, SWIPE_THRESHOLD],
        [0, 1],
        Extrapolation.CLAMP
      ),
    };
  });

  const deleteOverlayStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(
        -transformX.value,
        [0, SWIPE_THRESHOLD],
        [0, 1],
        Extrapolation.CLAMP
      ),
    };
  });

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.container, animatedStyle]}>
        {video && index === 0 ? <VideoPreview uri={uri}/> : <Image
          source={{ uri: uri }}
          style={styles.image}
          contentFit="contain"
          cachePolicy="memory-disk"
          recyclingKey={uri || "placeholder"}
          priority={index === 0 ? "high" : "normal"}
        />}

        <Animated.View
          style={[styles.overlay, styles.keepOverlay, keepOverlayStyle]}
          pointerEvents="none"
        >
          <Text style={styles.overlayLabel}>{translations.keep}</Text>
        </Animated.View>

        <Animated.View
          style={[styles.overlay, styles.deleteOverlay, deleteOverlayStyle]}
          pointerEvents="none"
        >
          <Text style={styles.deleteOverlayLabel}>{translations.delete}</Text>
        </Animated.View>


      </Animated.View>
    </GestureDetector>
  );
};

export default CardItem;

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: "100%",
    position: "absolute",
    borderRadius: Spacing.radius.xxl,
    borderWidth: 3,
    borderColor: Colors.dark.border,
    backgroundColor: Colors.dark.background,
    ...Shadows.components.card,
  },
  image: { 
    width: "100%", 
    height: "100%", 
    borderRadius: Spacing.radius.xl 
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: Spacing.radius.xl,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  keepOverlay: {
    backgroundColor: Colors.accent.keep,
  },
  deleteOverlay: {
    backgroundColor: Colors.accent.trash,
  },
  overlayLabel: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: Spacing.fontSize.xxxl,
    color: Colors.neutral.black,
    letterSpacing: 2,
  },
  deleteOverlayLabel: {
    fontFamily: Typography.fontFamily.bold,
    fontSize: Spacing.fontSize.xxxl,
    color: Colors.neutral.white,
    letterSpacing: 2,
  },
});
