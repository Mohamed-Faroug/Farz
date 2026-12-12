import EmptyState from "@/components/common/EmptyState";
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  Colors,
  MAX_VISIBLE_STACK,
  PREFETCH_AHEAD_COUNT,
  SPACING,
  Spacing,
  TEXT_COLOR,
  Typography,
} from "@/constants/constants";
import { translations } from "@/constants/translations";
import { GalleryPhoto, SwipeAction } from "@/types/media";
import { prefetchPhotoUris } from "@/utils/imagePrefetch";
import { ImageIcon, PartyPopper, RefreshCw } from "lucide-react-native";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";

import CardItem from "./CardItem";

const LOAD_MORE_THRESHOLD = 10;

type Props = {
  photos: GalleryPhoto[];
  complete?: boolean;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onPhotosRemainingChange?: (count: number) => void;
  onNearEnd?: () => void;
  onKeep?: (photo: GalleryPhoto) => void;
  onTrash?: (photo: GalleryPhoto) => void;
};

const Cards = ({
  photos,
  complete = false,
  isLoading = false,
  error = null,
  onRetry,
  onPhotosRemainingChange,
  onNearEnd,
  onKeep,
  onTrash,
}: Props) => {
  const cards = photos;
  const visibleCards = cards.slice(0, MAX_VISIBLE_STACK);
  const topCardDragX = useSharedValue(0);

  useEffect(() => {
    if (onPhotosRemainingChange) {
      // Use requestAnimationFrame to defer the callback and avoid
      // state updates during the render phase
      const timeoutId = setTimeout(() => {
        onPhotosRemainingChange(cards.length);
      }, 0);
      return () => clearTimeout(timeoutId);
    }
    
    if (cards.length > 0 && cards.length <= LOAD_MORE_THRESHOLD) {
      onNearEnd?.();
    }
  }, [cards.length, onPhotosRemainingChange, onNearEnd]);

  useEffect(() => {
    prefetchPhotoUris(cards, PREFETCH_AHEAD_COUNT, 1);
  }, [cards]);

  const handleSwipe = useCallback(
    (action: SwipeAction) => {
      const photo = cards[0];
      if (photo) (action === "keep" ? onKeep : onTrash)?.(photo);
    },
    [cards,onKeep,onTrash]
  );

  if (isLoading && cards.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={TEXT_COLOR} />
          <Text style={styles.loadingText}>{translations.loadingGallery}</Text>
        </View>
      </View>
    );
  }

  if (error && cards.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyContainer}>
          <EmptyState
            icon={RefreshCw}
            title={translations.couldNotLoadPhotos}
            message={error}
            actionLabel={translations.tryAgain}
            onAction={onRetry}
          />
        </View>
      </View>
    );
  }

  if (!isLoading && cards.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyContainer}>
          {complete ? (
            <EmptyState
              icon={PartyPopper}
              title={translations.galleryClean}
              message={translations.reviewedAllPhotos}
            />
          ) : (
            <EmptyState
              icon={ImageIcon}
              title={translations.noPhotosFound}
              message={translations.galleryEmpty}
            />
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View
        style={{
          width: "100%",
          alignItems: "center",
          flex: 1,
        }}
      >
        <View
          style={{
            width: "100%",
            flex: 1,
            position: "relative",
          }}
        >
          {visibleCards.map((photo, index) => {
            return (
              <CardItem
                key={photo.id}
                index={index}
                uri={photo.uri}
                video={photo.mediaType === "video" || Boolean(photo.duration)}
                topCardDragX={topCardDragX}
                onSwipe={handleSwipe}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
};

export default Cards;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.lg,
    paddingHorizontal: SPACING,
  },
  loadingContainer: {
    width: "100%",
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
  },
  emptyContainer: {
    width: "100%",
    flex: 1,
  },
  loadingText: {
    fontFamily: Typography.fontFamily.regular,
    fontSize: Spacing.fontSize.md,
    color: Colors.neutral.gray500,
  },
});
