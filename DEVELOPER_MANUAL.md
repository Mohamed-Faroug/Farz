# Farz - Developer Manual

**Version:** 1.4.0  
**Last Updated:** 2026  
**Purpose:** Complete guide for developing, maintaining, and extending the Farz app

---

## Table of Contents

1. [App Overview](#app-overview)
2. [Project Structure](#project-structure)
3. [Navigation Architecture](#navigation-architecture)
4. [Screen Documentation](#screen-documentation)
5. [Component Documentation](#component-documentation)
6. [Feature Documentation](#feature-documentation)
7. [State Management](#state-management)
8. [Design System](#design-system)
9. [Hooks and Utilities](#hooks-and-utilities)
10. [Storage and Persistence](#storage-and-persistence)
11. [Feature Management](#feature-management)
12. [Version Increment System](#version-increment-system)
13. [Rollback Guide](#rollback-guide)
14. [Developer Maintenance Guide](#developer-maintenance-guide)

---

## App Overview

### App Name and Purpose

**Farz** is a mobile application designed to help users quickly clean up their photo galleries through an intuitive swipe-based interface. Users can review photos one by one and swipe left to trash or swipe right to keep them.

### Main Problem Solved

Managing large photo galleries can be overwhelming. Farz solves this by:
- Providing a Tinder-like card swiping experience for photo review
- Batch deleting unwanted photos to free up storage space
- Tracking cleanup progress with session statistics
- Allowing users to undo trashed photos before permanent deletion
- Offering smart photo organization (On This Day, Random Photos, Duplicates, Categories)

### Target Users

- **Primary:** Smartphone users with large photo galleries (1000+ photos)
- **Secondary:** Users who want to declutter their device storage
- **Demographics:** Ages 18-45, both iOS and Android users

### Technology Stack

| Category | Technology | Version | Purpose |
|----------|-----------|---------|---------|
| **Framework** | React Native | 0.81.5 | Cross-platform mobile development |
| **Platform** | Expo | ~54.0.12 | Development toolchain and build system |
| **Language** | TypeScript | ~5.9.2 | Type-safe development |
| **Navigation** | Expo Router | ~6.0.10 | File-based routing with Stack navigator |
| **State Management** | React Context + Hooks | Built-in | Global app state |
| **Animations** | React Native Reanimated | ~4.1.1 | Smooth gesture animations |
| **Gestures** | React Native Gesture Handler | ~2.28.0 | Touch gesture handling |
| **Media** | Expo Media Library | ~18.2.1 | Photo access and deletion |
| **Image Loading** | Expo Image | ~3.0.8 | Optimized image rendering |
| **Storage** | Async Storage | 2.2.0 | Persistent data storage |
| **Icons** | Lucide React Native | ^0.545.0 | Icon library |
| **Blur Effects** | Expo Blur | ~15.0.7 | Visual effects |

---

## Project Structure

```
Farz V1/
├── app/                          # Expo Router screens (Stack-based navigation)
│   ├── (tabs)/                   # Screen files (not actual tabs, but Stack screens)
│   │   ├── _layout.tsx          # Stack navigator configuration
│   │   ├── home.tsx             # Home screen (feature hub)
│   │   ├── index.tsx            # Swipe/Review screen (main feature)
│   │   ├── trash.tsx            # Trash management screen
│   │   ├── stats.tsx            # Session statistics screen
│   │   ├── settings.tsx         # Settings screen
│   │   ├── invite.tsx           # Invite friends screen
│   │   └── category.tsx         # Category/Month browser screen
│   ├── _layout.tsx              # Root layout with providers
│   ├── +html.tsx                # HTML entry point
│   ├── +not-found.tsx           # 404 screen
│   └── index.tsx                # App entry point
├── components/                   # Reusable UI components
│   ├── cards/
│   │   ├── Cards.tsx             # Card stack container
│   │   └── CardItem.tsx          # Individual swipeable card
│   ├── common/
│   │   ├── EmptyState.tsx        # Empty state placeholder
│   │   ├── PermissionScreen.tsx  # Permission request UI
│   │   └── SessionProgress.tsx   # Progress bar component
│   └── tabbar/
│       └── CustomTabBar.tsx      # Custom tab bar (if used)
├── context/                      # React Context providers
│   └── AppStateContext.tsx       # Global app state management
├── hooks/                        # Custom React hooks
│   ├── useAlbums.ts              # Album fetching and selection
│   ├── useGalleryPhotos.ts       # Photo fetching and permissions
│   ├── useHomePhotos.ts          # Home screen photo data
│   └── useRTL.ts                 # RTL layout support
├── storage/                      # Persistence layer
│   ├── appStateStorage.ts        # App state persistence (AsyncStorage)
│   ├── albumStorage.ts           # Album preferences
│   └── onboardingStorage.ts      # Onboarding state
├── types/                        # TypeScript definitions
│   ├── appState.ts               # App state types
│   └── media.ts                  # Media-related types
├── utils/                        # Utility functions
│   ├── formatBytes.ts            # Byte formatting
│   ├── haptics.ts                # Haptic feedback
│   └── imagePrefetch.ts          # Image preloading
├── constants/                    # App-wide constants
│   ├── constants.ts              # Main constants (re-exports design system)
│   ├── Colors.ts                 # Color definitions
│   ├── spacing.ts                # Spacing scale
│   ├── typography.ts             # Font families and styles
│   ├── shadows.ts                # Elevation and shadows
│   ├── designSystem.ts           # Central export file
│   └── translations.ts           # i18n translations
├── assets/                       # Static assets
│   ├── fonts/                    # Custom fonts (Goldman, Thmanyah)
│   └── images/                   # App icons, splash, etc.
├── app.json                      # Expo configuration
├── package.json                  # Dependencies
├── tsconfig.json                 # TypeScript config
├── eas.json                       # EAS build configuration
└── .gitignore                    # Git ignore rules
```

---

## Navigation Architecture

### Stack-Based Navigation

The app uses **Expo Router with Stack navigation** (not Tab navigation). Screens are defined in `app/(tabs)/_layout.tsx` using a Stack navigator.

**File:** `app/(tabs)/_layout.tsx`

```typescript
<Stack screenOptions={{ headerShown: false }}>
  <Stack.Screen name="home" />
  <Stack.Screen name="index" />      // Main swipe screen
  <Stack.Screen name="trash" />
  <Stack.Screen name="stats" />
  <Stack.Screen name="settings" />
  <Stack.Screen name="invite" />
  <Stack.Screen name="category" />
</Stack>
```

### Navigation Flow

```
App Launch
    ↓
Home Screen (feature hub)
    ↓
├─→ Swipe Screen (index) - Review photos
├─→ Trash Screen - Manage deleted photos
├─→ Stats Screen - View statistics
├─→ Settings Screen - App settings
├─→ Invite Screen - Referral system
└─→ Category Screen - Browse by month/category
```

### How to Navigate

```typescript
import { useRouter } from "expo-router";

const router = useRouter();

// Navigate to screen
router.push("/(tabs)/trash");

// Go back
router.back();

// Navigate with params
router.push({
  pathname: "./category",
  params: { photoIds: "1,2,3" }
});
```

---

## Screen Documentation

### Screen 1: Home Screen

**File:** `app/(tabs)/home.tsx`  
**Component:** `HomeScreen`  
**Purpose:** Feature hub showcasing different ways to review photos

#### Features

1. **On This Day** - Shows photos from this day in previous years
2. **Random Photos** - Displays random photos for quick review
3. **Duplicates** - Find and clean duplicate photos (coming soon)
4. **Browse by Month** - Review photos by month
5. **Categories** - Browse photos by category (Videos, Screenshots, etc.)

#### User Flow

1. User opens app → Home screen displays
2. User taps any card → Navigates to appropriate screen
3. "On This Day", "Random Photos", and Categories navigate to swipe screen
4. "Browse by Month" navigates to category screen
5. Settings and Invite icons in header navigate to respective screens

#### Key Components

- **Header:** Settings icon, Invite icon, Flame icon (gamification)
- **On This Day Card:** Shows 5 photos from this day in history
- **Random Photos Card:** Displays 3 random photos
- **Duplicates Card:** Placeholder for duplicate detection feature
- **Browse by Month:** Grid of month buttons
- **Categories Grid:** Photo categories with counts
- **Bottom Banner:** Promotional/offer banner

#### Code Sections

- **Header:** Lines 38-55
- **On This Day Card:** Lines 59-89
- **Random Photos Card:** Lines 92-119
- **Duplicates Card:** Lines 122-150
- **Browse by Month:** Lines 153-167
- **Categories Section:** Lines 170-206
- **Bottom Banner:** Lines 209-223

---

### Screen 2: Swipe/Review Screen (Main Feature)

**File:** `app/(tabs)/index.tsx`  
**Component:** `TabOneScreen`  
**Purpose:** Main photo review interface with swipe gestures

#### User Flow

1. User navigates to swipe screen
2. Permission check → If not granted, shows permission screen
3. Photos load in card stack
4. User swipes left (trash) or right (keep)
5. Progress bar shows completion
6. Action bar at bottom provides alternative controls

#### Key Components

- **Permission Screen:** Shown if gallery permission not granted
- **Session Progress:** Shows reviewed/total count
- **Cards Container:** Displays swipeable card stack
- **Action Bar:** Bottom buttons for keep/delete actions

#### Code Sections

- **Permission Handling:** Lines 64-71, 77
- **Photo Filtering:** Lines 52-55
- **Cards Rendering:** Lines 120-129
- **Action Bar:** Lines 133-139

---

### Screen 3: Trash Screen

**File:** `app/(tabs)/trash.tsx`  
**Component:** `TrashScreen`  
**Purpose:** Manage trashed photos before permanent deletion

#### User Flow

1. User navigates to Trash tab
2. Sees grid of trashed photos
3. Can tap undo button on individual photos
4. Can tap "Delete All" to permanently remove all photos
5. Confirmation dialog appears before deletion

#### Key Features

- **Photo Grid:** 3-column grid of trashed photos
- **Undo Button:** Overlay on each photo to restore
- **Delete All:** Permanent deletion with confirmation
- **Empty State:** Shows when trash is empty

#### Code Sections

- **Delete All Handler:** Lines 41-65
- **Photo Grid:** Lines 110-119
- **Undo Button:** Lines 76-83
- **Empty State:** Lines 100-107

---

### Screen 4: Stats Screen

**File:** `app/(tabs)/stats.tsx`  
**Component:** `StatsScreen`  
**Purpose:** Display session statistics and progress

#### Statistics Displayed

- **Reviewed:** Total photos reviewed
- **Kept:** Photos marked to keep
- **Trash:** Photos in trash queue
- **Deleted from Device:** Permanently deleted count
- **Space Freed:** Total bytes freed (formatted)
- **Pending in Trash:** Bytes in trash queue

#### User Flow

1. User navigates to Stats tab
2. Sees animated stat badges (reviewed/kept/trash)
3. Detailed stats list below
4. Can tap badges to cycle through views
5. Can reset session with confirmation

#### Code Sections

- **Stat Badges:** Lines 71-136
- **Stats List:** Lines 139-153
- **Reset Button:** Lines 159-169

---

### Screen 5: Settings Screen

**File:** `app/(tabs)/settings.tsx`  
**Component:** `SettingsScreen`  
**Purpose:** App settings and information

#### Sections

1. **Stats Card:** Shows items deleted and MB saved
2. **Appearance:** Theme selector (System/Light/Dark) - UI only, not functional
3. **Support:** Rate Us, Send Feedback (placeholders)
4. **Legal:** Terms of Service, Privacy Policy (placeholders)

#### User Flow

1. User navigates to Settings
2. Views stats summary
3. Can interact with theme selector (UI only)
4. Support and legal options are placeholders

#### Code Sections

- **Stats Card:** Lines 56-68
- **Theme Selector:** Lines 75-87
- **Support Section:** Lines 95-108
- **Legal Section:** Lines 116-129

---

### Screen 6: Invite Screen

**File:** `app/(tabs)/invite.tsx`  
**Component:** `InviteScreen`  
**Purpose:** Referral/invite friends system

#### Features

- **Referral Code:** Display and copy referral code
- **Rewards Tiers:** Show unlockable rewards
  - 500 swipes for 1 friend
  - 1,000 swipes for 3 friends
  - 30 photos PRO for 5 friends
- **Action Buttons:** Invite friends, Redeem code

#### User Flow

1. User navigates to Invite screen
2. Views referral code
3. Can copy code or share invite
4. Views reward tiers (locked/unlocked states)

#### Code Sections

- **Referral Code Card:** Lines 50-58
- **Rewards List:** Lines 63-102
- **Action Buttons:** Lines 106-115

**Note:** This screen is mostly UI placeholder. Copy, share, and redeem functions are not implemented.

---

### Screen 7: Category Screen

**File:** `app/(tabs)/category.tsx`  
**Component:** `CategoryScreen`  
**Purpose:** Browse photos by month or category

#### Features

- **Month Grid:** 12 months displayed as cards
- **Photo Count:** Each month shows photo count
- **Navigation:** Tapping month navigates to swipe screen with those photos

#### User Flow

1. User navigates from Home → Browse by Month or Category
2. Sees grid of months or categories
3. Taps month/category
4. Navigates to swipe screen with filtered photos

#### Code Sections

- **Month Grid:** Lines 79-95
- **Month Cards:** Lines 81-94
- **Navigation Handler:** Lines 37-43

**Note:** Currently uses placeholder data. Should be connected to real photo metadata.

---

## Component Documentation

### Cards Component

**File:** `components/cards/Cards.tsx`  
**Purpose:** Card stack container with state management

#### Props

```typescript
{
  photos: GalleryPhoto[];
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onPhotosRemainingChange?: (count: number) => void;
  onNearEnd?: () => void;
  onKeep?: (photo: GalleryPhoto) => void;
  onTrash?: (photo: GalleryPhoto) => void;
}
```

#### Key Features

- **Card Stack Management:** Maintains card stack state
- **Pagination:** Loads more photos when near end
- **Prefetching:** Prefetches images for smooth scrolling
- **Empty States:** Different states for loading, error, empty

#### Code Sections

- **Card State:** Lines 45-46
- **Photo Filtering:** Lines 53-72
- **Pagination Logic:** Lines 74-87
- **Swipe Handler:** Lines 93-110
- **Empty States:** Lines 112-159

---

### CardItem Component

**File:** `components/cards/CardItem.tsx`  
**Purpose:** Individual swipeable card with animations

#### Props

```typescript
{
  index: number;
  uri: string;
  topCardDragX: SharedValue<number>;
  onSwipe: (action: SwipeAction) => void;
}
```

#### Key Features

- **Gesture Handling:** Pan gesture for swipe detection
- **RTL Support:** Right-to-left layout awareness
- **Animations:** Spring animations for swipe and return
- **Overlays:** Keep/delete overlays with opacity transitions
- **Stack Effect:** Scale and rotation for stacked cards
- **Haptic Feedback:** Triggers on swipe completion

#### Swipe Logic

```typescript
// Trash: Swipe left (LTR) or right (RTL)
// Keep: Swipe right (LTR) or left (RTL)

// Thresholds
const SWIPE_THRESHOLD = 100; // pixels
const SWIPE_VELOCITY_THRESHOLD = 800; // pixels/second
```

#### Code Sections

- **Gesture Handler:** Lines 92-126
- **Swipe Detection:** Lines 99-125
- **Finish Swipe Animation:** Lines 64-90
- **Animated Styles:** Lines 128-184
- **Overlays:** Lines 198-217

---

### EmptyState Component

**File:** `components/common/EmptyState.tsx`  
**Purpose:** Reusable empty state placeholder

#### Props

```typescript
{
  icon: React.ComponentType;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}
```

#### Usage Examples

```typescript
// No photos
<EmptyState
  icon={ImageIcon}
  title={translations.noPhotosFound}
  message={translations.galleryEmpty}
/>

// Error state
<EmptyState
  icon={RefreshCw}
  title={translations.couldNotLoadPhotos}
  message={error}
  actionLabel={translations.tryAgain}
  onAction={onRetry}
/>

// Success state
<EmptyState
  icon={PartyPopper}
  title={translations.galleryClean}
  message={translations.reviewedAllPhotos}
/>
```

---

### PermissionScreen Component

**File:** `components/common/PermissionScreen.tsx`  
**Purpose:** Permission request UI

#### Features

- **Permission Request:** Button to request gallery access
- **Loading State:** Shows while requesting
- **Denied State:** Shows instructions if permission denied
- **Error Handling:** Displays error messages

#### Usage

```typescript
<PermissionScreen
  onRequestPermission={handleRequestPermission}
  isLoading={isRequestingPermission || permission === null}
  isDenied={permission !== null && !permission.granted && !permission.canAskAgain}
/>
```

---

### SessionProgress Component

**File:** `components/common/SessionProgress.tsx`  
**Purpose:** Progress bar showing review completion

#### Props

```typescript
{
  reviewedCount: number;
  totalCount: number;
}
```

#### Features

- **Progress Bar:** Visual progress indicator
- **Percentage:** Shows completion percentage
- **Count Display:** Shows reviewed/total count

---

## Feature Documentation

### Feature 1: Swipe Cards (Photo Review)

#### What It Does

Allows users to review photos one at a time by swiping left (trash) or right (keep). Provides visual feedback with animated overlays and haptic feedback.

#### User Flow

1. User navigates to swipe screen
2. Photos load in card stack (50 per page)
3. User swipes left → Photo moves to trash queue
4. User swipes right → Photo marked as kept
5. Progress bar updates in real-time
6. Next card becomes interactive

#### Important Files/Components

| File | Component | Purpose |
|------|-----------|---------|
| `app/(tabs)/index.tsx` | `TabOneScreen` | Main screen orchestrator |
| `components/cards/Cards.tsx` | `Cards` | Card stack container with state |
| `components/cards/CardItem.tsx` | `CardItem` | Individual swipeable card |
| `context/AppStateContext.tsx` | `keepPhoto()`, `trashPhoto()` | State updates |
| `hooks/useGalleryPhotos.ts` | `useGalleryPhotos` | Photo fetching and pagination |

#### How It Works Internally

1. **Photo Loading:**
   - `useGalleryPhotos` hook fetches photos from MediaLibrary in pages of 50
   - Photos are filtered to exclude already reviewed ones
   - Images are prefetched for smooth scrolling (3 ahead)

2. **Swipe Gesture:**
   - Uses `react-native-gesture-handler` for pan gestures
   - Only the top card (index 0) is interactive
   - Tracks translationX and translationY during drag
   - RTL-aware: swipe directions flip in RTL mode

3. **Swipe Decision:**
   - **Trash:** `translationX < -100px` OR `velocityX < -800` (LTR)
   - **Keep:** `translationX > 100px` OR `velocityX > 800` (LTR)
   - If neither threshold met, card springs back to center

4. **Animation Sequence:**
   - Card fades out (`opacity: 0`) with spring animation
   - Card slides off screen with decay animation
   - Haptic feedback triggers on completion
   - Next card becomes interactive

5. **State Management:**
   - `keepPhoto()` adds photo ID to `keptPhotoIds` array
   - `trashPhoto()` adds photo object to `trashQueue` array
   - State persists to AsyncStorage automatically

#### How to Edit/Customize

**Change Swipe Thresholds:**
```typescript
// constants/constants.ts
export const SWIPE_THRESHOLD = Spacing.icon.xxl; // Currently 32px
export const SWIPE_VELOCITY_THRESHOLD = 800; // Velocity threshold
```

**Change Card Appearance:**
```typescript
// components/cards/CardItem.tsx
const styles = StyleSheet.create({
  container: {
    borderRadius: Spacing.radius.xxl,  // Card corner radius (28px)
    borderWidth: Spacing.lg,            // White border width (16px)
    borderColor: Colors.neutral.white,  // Border color
  },
  image: { 
    borderRadius: Spacing.radius.xl,   // Image corner radius (20px)
  },
});
```

**Change Overlay Colors:**
```typescript
// components/cards/CardItem.tsx
const keepOverlayStyle = {
  backgroundColor: Colors.accent.keep,  // Green for keep
};

const deleteOverlayStyle = {
  backgroundColor: Colors.accent.trash, // Pink for delete
};
```

**Adjust Animation Speed:**
```typescript
// constants/constants.ts
export const SPRING_CONFIG = { 
  damping: 60,    // Higher = less bounce
  stiffness: 1000 // Higher = faster animation
};
```

#### Code Sections Controlling Feature

- **Gesture Logic:** `components/cards/CardItem.tsx` lines 92-126
- **Animation Styles:** `components/cards/CardItem.tsx` lines 64-90, 128-184
- **Card Stack Management:** `components/cards/Cards.tsx` lines 45-110
- **State Updates:** `context/AppStateContext.tsx` lines 66-92

#### Common Problems and Fixes

| Problem | Cause | Fix |
|---------|-------|-----|
| Cards not responding to swipes | Gesture handler not wrapped | Ensure `GestureHandlerRootView` wraps app in `app/(tabs)/index.tsx` |
| Photos loading slowly | No prefetching | Increase `PREFETCH_AHEAD_COUNT` in constants |
| Cards overlapping incorrectly | Wrong zIndex | Check `MAX_VISIBLE_STACK` constant |
| Animations choppy | Heavy computations in worklets | Move logic to worklet context |

---

### Feature 2: Album Filter

#### What It Does

Allows users to select specific photo albums to review instead of their entire gallery.

#### User Flow

1. App loads → Albums fetch in background
2. Album filter appears in swipe screen (if multiple albums exist)
3. User selects album → Photos reload for that album
4. "All Photos" option returns to full gallery view
5. Selection persists across app restarts

#### Important Files/Components

| File | Component | Purpose |
|------|-----------|---------|
| `hooks/useAlbums.ts` | `useAlbums` | Album fetching and selection logic |
| `storage/albumStorage.ts` | `loadSelectedAlbumId()`, `saveSelectedAlbumId()` | Persistence |
| `app/(tabs)/index.tsx` | `TabOneScreen` | Album state integration |

#### How It Works Internally

1. **Album Fetching:**
   - `MediaLibrary.getAlbumsAsync()` retrieves all albums
   - Smart albums (like "Favorites", "Selfies") included
   - Preferred albums (Camera, Screenshots) shown first

2. **Selection Persistence:**
   - Selected album ID saved to AsyncStorage
   - Restored on app restart
   - Triggers photo reload with new album filter

3. **Photo Filtering:**
   - `useGalleryPhotos` receives `albumId` parameter
   - Passed to `MediaLibrary.getAssetsAsync({ album: albumId })`
   - Only photos from selected album returned

#### How to Edit/Customize

**Change Preferred Albums:**
```typescript
// hooks/useAlbums.ts
const PREFERRED_ALBUM_TITLES = ["Camera", "Screenshots", "WhatsApp"];
```

**Change Max Albums Shown:**
```typescript
// hooks/useAlbums.ts
for (const album of albums.slice(0, 5)) { // Change 5 to desired number
```

#### Code Sections Controlling Feature

- **Album Fetching:** `hooks/useAlbums.ts` lines 68-101
- **Filter Options Builder:** `hooks/useAlbums.ts` lines 25-47
- **Storage:** `storage/albumStorage.ts`
- **Integration:** `app/(tabs)/index.tsx` lines 42-50

---

### Feature 3: Trash Management

#### What It Does

Temporarily stores trashed photos before permanent deletion, allowing users to undo mistakes.

#### User Flow

1. User swipes photo left → Photo enters trash queue
2. User can tap undo button → Photo returns to review queue
3. User navigates to Trash tab → Sees all trashed photos
4. User taps "Delete All" → Photos permanently deleted from device
5. User can undo individual photos before deleting all

#### Important Files/Components

| File | Component | Purpose |
|------|-----------|---------|
| `app/(tabs)/trash.tsx` | `TrashScreen` | Trash management UI |
| `context/AppStateContext.tsx` | `undoTrash()`, `deleteAllTrash()` | Trash state operations |
| `components/common/EmptyState.tsx` | `EmptyState` | Empty trash placeholder |

#### How It Works Internally

1. **Trash Queue:**
   - `trashQueue` array stores full `GalleryPhoto` objects
   - Separate from `keptPhotoIds` to preserve photo data
   - Persisted to AsyncStorage with app state

2. **Undo Functionality:**
   - `undoTrash(photoId)` removes photo from `trashQueue`
   - Photo becomes available for review again
   - No MediaLibrary operation needed (just state update)

3. **Permanent Deletion:**
   - `deleteAllTrash()` extracts photo IDs from queue
   - Requests write permissions if not granted
   - Calls `MediaLibrary.deleteAssetsAsync(ids)`
   - Clears trash queue and updates stats on success

4. **Permission Handling:**
   - Checks current permissions before deletion
   - Requests permissions if needed
   - Returns error message if denied

#### How to Edit/Customize

**Change Grid Layout:**
```typescript
// app/(tabs)/trash.tsx
const GRID_COLUMNS = 3;  // Change to 2 or 4
const GRID_GAP = 8;      // Adjust spacing
```

**Change Delete Button Color:**
```typescript
// app/(tabs)/trash.tsx
deleteButton: {
  backgroundColor: Colors.accent.trash, // Change color
}
```

#### Code Sections Controlling Feature

- **Trash Screen:** `app/(tabs)/trash.tsx` lines 36-140
- **Delete Logic:** `context/AppStateContext.tsx` lines 130-177
- **Undo Logic:** `context/AppStateContext.tsx` lines 94-102

#### Common Problems and Fixes

| Problem | Cause | Fix |
|---------|-------|-----|
| "Invalid token pending" error | No write permissions | Fixed in v1.4.0 - now requests permissions before delete |
| Photos not deleting | Permission denied | Check Android permissions in app.json |
| Undo not working | Photo ID mismatch | Ensure photo.id is consistent across operations |

---

### Feature 4: Session Statistics

#### What It Does

Tracks and displays user progress during photo review sessions, including photos reviewed, kept, trashed, and space freed.

#### User Flow

1. User reviews photos → Stats update in real-time
2. User navigates to Stats tab → Sees detailed breakdown
3. User can reset session → All stats cleared
4. Stats persist across app restarts

#### Statistics Tracked

- **reviewedCount:** Total photos reviewed (kept + trash + deleted)
- **keptCount:** Number of kept photo IDs
- **trashCount:** Number of photos in trash queue
- **deletedCount:** Permanently deleted photos
- **freedBytesTotal:** Cumulative bytes freed
- **pendingTrashBytes:** Bytes in trash queue

#### Important Files/Components

| File | Component | Purpose |
|------|-----------|---------|
| `app/(tabs)/stats.tsx` | `StatsScreen` | Statistics display |
| `components/common/SessionProgress.tsx` | `SessionProgress` | Progress bar component |
| `context/AppStateContext.tsx` | State variables | Stats calculation and storage |
| `utils/formatBytes.ts` | `formatBytes()` | Byte size formatting |

#### How It Works Internally

1. **Stats Tracking:**
   - All stats stored in `PersistedAppState` type
   - Updated via context methods
   - Persisted to AsyncStorage automatically

2. **Progress Calculation:**
   - `reviewedCount` = keptCount + trashCount + deletedCount
   - `SessionProgress` shows reviewed vs total count
   - Updates in real-time as photos are reviewed

3. **Persistence:**
   - All stats saved to AsyncStorage via `saveAppState()`
   - Loaded on app startup via `loadAppState()`
   - Survives app restarts and updates

#### How to Edit/Customize

**Add New Stat:**
```typescript
// 1. Add to types/appState.ts
export type PersistedAppState = {
  // ... existing fields
  newStat: number;
};

// 2. Update in context/AppStateContext.tsx
const [newStat, setNewStat] = useState(0);

// 3. Display in app/(tabs)/stats.tsx
<StatRow label="New Stat" value={String(newStat)} />
```

#### Code Sections Controlling Feature

- **Stats Screen:** `app/(tabs)/stats.tsx` lines 37-172
- **Progress Component:** `components/common/SessionProgress.tsx`
- **State Management:** `context/AppStateContext.tsx` lines 190-193

---

### Feature 5: Permission Management

#### What It Does

Handles photo library permissions, requests access when needed, and gracefully handles denied permissions.

#### User Flow

1. User opens app → Permission screen displays
2. User taps "Grant Permission" → System dialog appears
3. User grants permission → Photos load
4. If denied → Shows instructions to enable in settings
5. Permissions rechecked when app returns to foreground

#### Important Files/Components

| File | Component | Purpose |
|------|-----------|---------|
| `components/common/PermissionScreen.tsx` | `PermissionScreen` | Permission request UI |
| `hooks/useGalleryPhotos.ts` | `useGalleryPhotos` | Permission checking logic |
| `app.json` | Plugin config | Permission descriptions |

#### How It Works Internally

1. **Permission Check:**
   - `MediaLibrary.getPermissionsAsync()` checks current status
   - Uses granular permissions (Android 13+)
   - Returns `{ granted, canAskAgain, status }`

2. **Permission Request:**
   - `MediaLibrary.requestPermissionsAsync()` shows system dialog
   - Requests only `photo` permission
   - Handles "don't ask again" scenario

3. **Foreground Recheck:**
   - `AppState.addEventListener` listens for app activation
   - Rechecks permissions when app returns from background
   - Updates UI if permissions changed in settings

#### How to Edit/Customize

**Change Permission Messages:**
```json
// app.json
"plugins": [
  [
    "expo-media-library",
    {
      "photosPermission": "Your custom message here",
      "granularPermissions": ["photo"]
    }
  ]
]
```

#### Code Sections Controlling Feature

- **Permission Hook:** `hooks/useGalleryPhotos.ts` lines 82-109
- **Permission UI:** `components/common/PermissionScreen.tsx`
- **App Config:** `app.json` lines 46-56

---

### Feature 6: Home Screen Hub

#### What It Does

Provides a central hub for different ways to review and organize photos.

#### User Flow

1. User opens app → Home screen displays
2. User sees various photo collection cards
3. Taps card to navigate to specific review mode
4. Each card shows preview of photos

#### Card Types

1. **On This Day:** Photos from this day in previous years
2. **Random Photos:** Random selection for quick review
3. **Duplicates:** Find and clean duplicates (placeholder)
4. **Browse by Month:** Review photos by month
5. **Categories:** Browse by photo type (Videos, Screenshots, etc.)

#### Important Files/Components

| File | Component | Purpose |
|------|-----------|---------|
| `app/(tabs)/home.tsx` | `HomeScreen` | Home screen hub |
| `hooks/useHomePhotos.ts` | `useHomePhotos` | Home screen photo data |
| `constants/translations.ts` | Translation keys | i18n support |

#### How It Works Internally

1. **Photo Fetching:**
   - `useHomePhotos` hook fetches photos for each section
   - Filters and groups photos by date/category
   - Returns photo URIs for display

2. **Navigation:**
   - Each card has `onPress` handler
   - Navigates to appropriate screen with photo IDs
   - Uses router params to pass photo IDs

#### Code Sections

- **Header:** Lines 38-55
- **On This Day Card:** Lines 59-89
- **Random Photos Card:** Lines 92-119
- **Duplicates Card:** Lines 122-150
- **Browse by Month:** Lines 153-167
- **Categories Section:** Lines 170-206

---

### Feature 7: Category/Month Browser

#### What It Does

Allows users to browse photos by month or category.

#### User Flow

1. User taps "Browse by Month" or category from Home
2. Category screen displays grid of months/categories
3. User taps month/category
4. Navigates to swipe screen with filtered photos

#### Important Files/Components

| File | Component | Purpose |
|------|-----------|---------|
| `app/(tabs)/category.tsx` | `CategoryScreen` | Category/Month browser |
| `hooks/useHomePhotos.ts` | `useHomePhotos` | Photo data and grouping |

#### How It Works Internally

1. **Month Data:**
   - Currently uses placeholder data
   - Should be connected to real photo metadata
   - Groups photos by month with counts

2. **Navigation:**
   - Tapping month navigates to swipe screen
   - Passes photo IDs as params
   - Swipe screen filters to show only those photos

#### Code Sections

- **Month Grid:** Lines 79-95
- **Navigation Handler:** Lines 37-43

**Note:** This feature is partially implemented with placeholder data.

---

### Feature 8: Invite/Referral System

#### What It Does

Allows users to invite friends and earn rewards.

#### User Flow

1. User navigates to Invite screen
2. Views referral code
3. Can copy code or share invite
4. Views reward tiers

#### Important Files/Components

| File | Component | Purpose |
|------|-----------|---------|
| `app/(tabs)/invite.tsx` | `InviteScreen` | Invite/referral UI |
| `constants/translations.ts` | Translation keys | i18n support |

#### Current State

**Mostly UI placeholder.** Copy, share, and redeem functions are not implemented.

#### Code Sections

- **Referral Code Card:** Lines 50-58
- **Rewards List:** Lines 63-102
- **Action Buttons:** Lines 106-115

---

## State Management

### AppStateContext

**File:** `context/AppStateContext.tsx`  
**Purpose:** Global app state management with persistence

#### State Variables

```typescript
{
  isHydrated: boolean;              // State loaded from storage
  keptPhotoIds: string[];           // Photos user kept
  trashQueue: GalleryPhoto[];       // Photos in trash
  deletedCount: number;             // Permanently deleted count
  freedBytesTotal: number;          // Total bytes freed
  keptCount: number;                // Derived: keptPhotoIds.length
  trashCount: number;               // Derived: trashQueue.length
  reviewedCount: number;            // Derived: kept + trash + deleted
  pendingTrashBytes: number;        // Derived: sum of trash queue bytes
  excludedPhotoIds: Set<string>;    // Photos to exclude from review
  lastAction: { photo, action } | null; // For undo functionality
}
```

#### State Methods

```typescript
// Photo actions
keepPhoto: (photo: GalleryPhoto) => void;
trashPhoto: (photo: GalleryPhoto) => void;
undoTrash: (photoId: string) => void;
undoLastAction: () => void;

// Bulk actions
deleteAllTrash: () => Promise<{ success: boolean; message?: string }>;
resetSession: () => Promise<void>;
```

#### How to Use

```typescript
import { useAppState } from "@/context/AppStateContext";

function MyComponent() {
  const {
    keptPhotoIds,
    trashQueue,
    keepPhoto,
    trashPhoto,
    undoTrash,
    deleteAllTrash,
  } = useAppState();

  const handleKeep = (photo) => {
    keepPhoto(photo);
  };

  const handleTrash = (photo) => {
    trashPhoto(photo);
  };
}
```

#### Persistence

- State automatically saved to AsyncStorage on every change
- Loaded on app startup
- Version migration support (v1 → v2)

---

## Design System

### Overview

Farz uses a comprehensive design system for consistency across the app. The design system is located in the `constants/` directory.

### Using the Design System

**Import design system constants:**
```typescript
import { Colors, Spacing, Typography, Shadows } from "@/constants/constants";
```

### Colors

```typescript
// Theme colors
Colors.dark.background      // Dark theme background (#1a1a2e)
Colors.dark.surface         // Dark theme card/surface (#2a2a3e)
Colors.light.background     // Light theme background
Colors.light.surface        // Light theme card/surface

// Semantic colors
Colors.primary.main         // Primary brand color
Colors.accent.keep          // Success green (#bdf14d)
Colors.accent.trash         // Delete pink (#f14de1)
Colors.accent.warning       // Gold warning
Colors.accent.error         // Error red

// Neutral colors
Colors.neutral.white
Colors.neutral.black
Colors.neutral.gray500
```

### Spacing

```typescript
Spacing.xs                  // 4px
Spacing.sm                  // 8px
Spacing.md                  // 12px
Spacing.lg                  // 16px
Spacing.xl                  // 20px
Spacing.xxl                 // 24px
Spacing.xxxl                // 32px

// Border radius
Spacing.radius.sm           // 8px
Spacing.radius.md           // 12px
Spacing.radius.lg           // 16px
Spacing.radius.xl           // 20px
Spacing.radius.xxl          // 28px

// Icon sizes
Spacing.icon.sm             // 20px
Spacing.icon.md             // 24px
Spacing.icon.lg             // 26px
Spacing.icon.xxl            // 32px

// Font sizes
Spacing.fontSize.sm         // 12px
Spacing.fontSize.md         // 14px
Spacing.fontSize.lg         // 16px
Spacing.fontSize.xl         // 18px
Spacing.fontSize.xxl        // 20px
Spacing.fontSize.xxxl       // 24px
```

### Typography

```typescript
// Font families
Typography.fontFamily.regular    // 'Thmanyah-Regular'
Typography.fontFamily.bold       // 'Thmanyah-Bold'
Typography.fontFamily.black      // 'Thmanyah-Black'

// Pre-defined styles
Typography.styles.h1             // Hero text (32px)
Typography.styles.h2             // Title (24px)
Typography.styles.h3             // Subtitle (20px)
Typography.styles.body1          // Large body (16px)
Typography.styles.body2          // Medium body (14px)
Typography.styles.button         // Button text
Typography.styles.caption        // Small text
```

### Shadows

```typescript
// Elevation levels
Shadows.elevation.sm
Shadows.elevation.md
Shadows.elevation.lg

// Component shadows
Shadows.components.card
Shadows.components.button
Shadows.components.tabBar
Shadows.components.modal
```

### Example: Using Design System

```typescript
const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.dark.surface,
    borderRadius: Spacing.radius.xl,
    padding: Spacing.lg,
    ...Shadows.components.card,
  },
  title: {
    ...Typography.styles.h3,
    color: Colors.neutral.white,
  }
});
```

---

## Hooks and Utilities

### useGalleryPhotos

**File:** `hooks/useGalleryPhotos.ts`  
**Purpose:** Fetch photos from device gallery with pagination

#### Usage

```typescript
import { useGalleryPhotos } from "@/hooks/useGalleryPhotos";

function MyComponent() {
  const {
    photos,
    totalCount,
    permission,
    isLoading,
    error,
    requestPermission,
    loadMore,
    refresh,
  } = useGalleryPhotos(albumId);

  // photos: GalleryPhoto[] - Array of photos
  // totalCount: number - Total photos in gallery
  // permission: PermissionResponse - Current permission status
  // isLoading: boolean - Loading state
  // error: string | null - Error message
  // requestPermission: () => Promise<PermissionResponse>
  // loadMore: () => Promise<void> - Load next page
  // refresh: () => Promise<void> - Refresh photos
}
```

#### Key Features

- **Pagination:** Loads 50 photos per page
- **Permission Handling:** Checks and requests permissions
- **Album Filtering:** Supports album-specific fetching
- **Foreground Recheck:** Rechecks permissions on app activation
- **Error Handling:** Graceful error states

---

### useAlbums

**File:** `hooks/useAlbums.ts`  
**Purpose:** Fetch and manage album selection

#### Usage

```typescript
import { useAlbums } from "@/hooks/useAlbums";

function MyComponent() {
  const {
    filterOptions,
    selectedAlbumId,
    setSelectedAlbumId,
    isLoading,
  } = useAlbums(permissionGranted);

  // filterOptions: AlbumOption[] - Available albums
  // selectedAlbumId: string | null - Currently selected album
  // setSelectedAlbumId: (id: string | null) => void
  // isLoading: boolean
}
```

#### Key Features

- **Album Fetching:** Gets all albums including smart albums
- **Preferred Albums:** Shows Camera, Screenshots first
- **Persistence:** Saves selected album to AsyncStorage
- **Filter Options:** Builds filter dropdown options

---

### useHomePhotos

**File:** `hooks/useHomePhotos.ts`  
**Purpose:** Fetch and organize photos for home screen

#### Usage

```typescript
import { useHomePhotos } from "@/hooks/useHomePhotos";

function HomeScreen() {
  const {
    photos,
    loading,
    categories,
    monthGroups,
    getOnThisDayPhotos,
    getRandomPhotos,
  } = useHomePhotos();

  // photos: GalleryPhoto[] - All photos
  // categories: Category[] - Photo categories
  // monthGroups: MonthGroup[] - Photos grouped by month
  // getOnThisDayPhotos: () => GalleryPhoto[]
  // getRandomPhotos: (count: number) => GalleryPhoto[]
}
```

---

### useRTL

**File:** `hooks/useRTL.ts`  
**Purpose:** Right-to-left layout support

#### Usage

```typescript
import { useRTL } from "@/hooks/useRTL";

function MyComponent() {
  const { isRTL, direction } = useRTL();
  
  // isRTL: boolean - Is current layout RTL
  // direction: 'rtl' | 'ltr' - Text direction
}
```

---

### Utility Functions

#### formatBytes

**File:** `utils/formatBytes.ts`  
**Purpose:** Format bytes to human-readable string

```typescript
import { formatBytes } from "@/utils/formatBytes";

formatBytes(1024);        // "1 KB"
formatBytes(1048576);     // "1 MB"
formatBytes(1073741824);  // "1 GB"
```

#### triggerHaptics

**File:** `utils/haptics.ts`  
**Purpose:** Trigger haptic feedback

```typescript
import { triggerKeepHaptic, triggerTrashHaptic } from "@/utils/haptics";

triggerKeepHaptic();  // Light haptic for keep action
triggerTrashHaptic(); // Heavy haptic for trash action
```

#### prefetchPhotoUris

**File:** `utils/imagePrefetch.ts`  
**Purpose:** Prefetch images for smooth scrolling

```typescript
import { prefetchPhotoUris } from "@/utils/imagePrefetch";

prefetchPhotoUris(cards, prefetchAheadCount, startIndex);
```

---

## Storage and Persistence

### App State Storage

**File:** `storage/appStateStorage.ts`  
**Purpose:** Persist app state to AsyncStorage

#### Functions

```typescript
// Load app state
const state = await loadAppState();

// Save app state
await saveAppState(state);

// Clear app state
await clearAppState();
```

#### Features

- **Version Migration:** Automatically migrates from v1 to v2
- **Error Handling:** Returns default state on error
- **Legacy Support:** Reads from old storage key if needed

---

### Album Storage

**File:** `storage/albumStorage.ts`  
**Purpose:** Persist selected album preference

```typescript
import { loadSelectedAlbumId, saveSelectedAlbumId } from "@/storage/albumStorage";

// Save selected album
await saveSelectedAlbumId(albumId);

// Load selected album
const albumId = await loadSelectedAlbumId();
```

---

### Onboarding Storage

**File:** `storage/onboardingStorage.ts`  
**Purpose:** Persist onboarding completion status

```typescript
import { loadOnboardingCompleted, saveOnboardingCompleted } from "@/storage/onboardingStorage";

// Check if onboarding completed
const completed = await loadOnboardingCompleted();

// Mark onboarding as completed
await saveOnboardingCompleted(true);
```

---

## Feature Management

### How to Add a New Feature

#### Step-by-Step Process

**1. Plan the Feature**
- Define feature purpose
- Identify user flow
- List required components
- Determine state changes needed

**2. Create Feature Branch**
```bash
git checkout -b feature/your-feature-name
```

**3. Add State (if needed)**
```typescript
// context/AppStateContext.tsx
// Add to PersistedAppState type
export type PersistedAppState = {
  // ... existing fields
  newFeatureData: string;
};

// Add state variable
const [newFeatureData, setNewFeatureData] = useState('');

// Add to context value
const value = {
  // ... existing values
  newFeatureData,
  setNewFeatureData,
};
```

**4. Create Components**
```bash
# Create new component file
components/NewFeature.tsx

# Implement component
export default function NewFeature() {
  return <View>...</View>;
}
```

**5. Add Screen (if needed)**
```bash
# Create new screen
app/(tabs)/newfeature.tsx

# Add to navigation
app/(tabs)/_layout.tsx
<Stack.Screen name="newfeature" options={{ title: "New Feature" }} />
```

**6. Test Thoroughly**
```bash
# Run on iOS
npm run ios

# Run on Android
npm run android

# Test all edge cases
```

**7. Update Documentation**
```markdown
# Add to DEVELOPER_MANUAL.md
- Feature description
- Usage instructions
- Code sections
```

**8. Commit and Merge**
```bash
git add .
git commit -m "feat: add new feature"
git push origin feature/your-feature-name
# Create pull request
```

### How to Remove a Feature Safely

#### Step-by-Step Process

**1. Identify All Related Files**
```bash
# Search for feature references
grep -r "featureName" --include="*.tsx" --include="*.ts" .
```

**2. Create Backup Branch**
```bash
git checkout -b backup/before-feature-removal
git push origin backup/before-feature-removal
```

**3. Remove in Order:**
```
a. Remove UI components
b. Remove screen files
c. Remove navigation entries
d. Remove state from context
e. Remove hooks
f. Remove utility functions
g. Remove from storage
```

**4. Test Thoroughly**
```bash
# Ensure app still runs
npm run ios

# Check for console errors
# Verify other features still work
```

**5. Commit**
```bash
git add .
git commit -m "feat: remove feature"
```

### How to Temporarily Disable a Feature

#### Method 1: Feature Flag (Recommended)

**1. Add Feature Flag System:**
```typescript
// constants/constants.ts
export const FEATURE_FLAGS = {
  INVITE_FEATURE: true,
  CATEGORY_FEATURE: true,
  DUPLICATES_FEATURE: true,
} as const;
```

**2. Use in Components:**
```typescript
// app/(tabs)/_layout.tsx
import { FEATURE_FLAGS } from '@/constants/constants';

{FEATURE_FLAGS.INVITE_FEATURE && (
  <Stack.Screen name="invite" ... />
)}
```

**3. Toggle Feature:**
```typescript
// To disable:
export const FEATURE_FLAGS = {
  INVITE_FEATURE: false,  // Disabled
};

// To enable:
export const FEATURE_FLAGS = {
  INVITE_FEATURE: true,   // Enabled
};
```

#### Method 2: Comment Out Code

```typescript
// app/(tabs)/_layout.tsx
{/*
<Stack.Screen
  name="invite"
  options={{...}}
/>
*/}
```

**Note:** Method 1 is preferred for production apps.

### How to Test Changes Before Releasing

#### Testing Checklist

**1. Manual Testing:**

**iOS Simulator:**
```bash
npm run ios
# Test all features
# Check different screen sizes
# Test gestures
# Verify permissions
```

**Android Emulator:**
```bash
npm run android
# Test all features
# Check back button behavior
# Test permissions flow
```

**2. Test Scenarios:**
```markdown
- [ ] App launches without crashes
- [ ] Permissions requested correctly
- [ ] Photos load and display
- [ ] Swipe gestures work (left/right)
- [ ] Undo functionality works
- [ ] Trash screen displays correctly
- [ ] Delete all works
- [ ] Stats update correctly
- [ ] Reset session works
- [ ] Home screen cards work
- [ ] Category screen works
- [ ] App survives background/foreground
- [ ] State persists after app restart
```

**3. Create Test Build:**
```bash
# Expo build
eas build --profile development --platform ios
eas build --profile development --platform android

# Install on physical device for testing
```

**4. Beta Testing:**
```bash
# Upload to TestFlight (iOS)
eas submit --platform ios

# Upload to Internal Testing (Android)
eas submit --platform android
```

---

## Version Increment System

### Semantic Versioning

**Format:** `MAJOR.MINOR.PATCH` (e.g., 1.2.3)

#### Version Components

| Component | When to Increment | Example |
|-----------|------------------|---------|
| **MAJOR** | Breaking changes, major rewrites | 1.0.0 → 2.0.0 |
| **MINOR** | New features, backwards compatible | 1.0.0 → 1.1.0 |
| **PATCH** | Bug fixes, small improvements | 1.0.0 → 1.0.1 |

### Version History Example

```markdown
## Version 1.0.0 (Initial Release)
- Core swipe functionality
- Basic trash management
- Session statistics
- Permission handling

## Version 1.1.0 (New Features)
- Album filter added
- Undo functionality
- Improved animations

## Version 1.1.1 (Bug Fixes)
- Fixed "Invalid token pending" error
- Fixed photo loading issues
- Improved error messages

## Version 1.2.0 (Feature Update)
- Home screen hub
- Category browser
- Invite/referral system
- Batch delete optimization

## Version 2.0.0 (Major Update)
- Complete UI redesign
- New navigation system
- Breaking API changes
```

### How to Decide Version Bumps

#### Increment MAJOR (x.0.0) When:
- Complete UI/UX redesign
- Breaking changes to data structure
- Major architecture changes
- Removing core features
- Changing minimum OS requirements

**Example:**
```bash
# Before: 1.5.0
# After: 2.0.0
git tag -a v2.0.0 -m "Major release: Complete redesign"
```

#### Increment MINOR (x.y.0) When:
- Adding new features
- Adding new screens
- Significant feature enhancements
- New permission requirements
- Backwards-compatible API changes

**Example:**
```bash
# Before: 1.5.0
# After: 1.6.0
git tag -a v1.6.0 -m "feat: Add home screen hub and category browser"
```

#### Increment PATCH (x.y.z) When:
- Bug fixes
- Performance improvements
- Small UI tweaks
- Documentation updates
- Security patches

**Example:**
```bash
# Before: 1.5.0
# After: 1.5.1
git tag -a v1.5.1 -m "fix: Resolve permission error on delete"
```

### How to Create Checkpoints

#### Using Git Tags

**1. Create Tag:**
```bash
# Before making changes
git tag -a v1.4.0 -m "Release version 1.4.0"
git push origin v1.4.0
```

**2. View Tags:**
```bash
git tag -l
git show v1.4.0
```

**3. Compare Versions:**
```bash
# See changes between versions
git diff v1.3.0 v1.4.0

# See commit history
git log v1.3.0..v1.4.0
```

#### Using Git Branches

**1. Create Release Branch:**
```bash
git checkout -b release/v1.4.0
git push -u origin release/v1.4.0
```

**2. Hotfix Branch:**
```bash
git checkout -b hotfix/v1.4.1
# Make fixes
git commit -m "fix: critical bug fix"
git push origin hotfix/v1.4.1
```

### How to Return to Previous Stable Version

#### Method 1: Git Checkout

```bash
# List all versions
git tag -l

# Checkout specific version
git checkout v1.3.0

# Create branch from old version
git checkout -b restore/v1.3.0
```

#### Method 2: Git Revert

```bash
# Revert last commit
git revert HEAD

# Revert specific commit
git revert abc123

# Revert multiple commits
git revert abc123..def456
```

#### Method 3: Git Reset (Dangerous)

```bash
# Reset to last tag (DESTROYS uncommitted changes)
git reset --hard v1.3.0

# Force push (DANGEROUS - only for local branches)
git push --force origin v1.3.0
```

### How to Use Git Branches and Tags

#### Branch Strategy

```
main (production-ready code)
├── develop (integration branch)
│   ├── feature/home-screen
│   ├── feature/category-browser
│   └── bugfix/permission-error
├── release/v1.5.0
└── hotfix/v1.4.1
```

**Branch Purposes:**

| Branch | Purpose | Merges To |
|--------|---------|-----------|
| `main` | Production code | - |
| `develop` | Development integration | `main` |
| `feature/*` | New features | `develop` |
| `release/*` | Release preparation | `main` and `develop` |
| `hotfix/*` | Critical production fixes | `main` and `develop` |

#### Workflow Example

```bash
# 1. Start new feature
git checkout develop
git pull origin develop
git checkout -b feature/home-screen

# 2. Work on feature
git add .
git commit -m "feat: add home screen hub"
git push origin feature/home-screen

# 3. Create pull request
# (Merge via GitHub/GitLab UI)

# 4. After merge, create release
git checkout develop
git pull origin develop
git checkout -b release/v1.5.0

# 5. Tag release
git tag -a v1.5.0 -m "Release v1.5.0"
git push origin v1.5.0

# 6. Merge to main
git checkout main
git merge release/v1.5.0
git push origin main
```

### How to Create Backups Before Major Changes

#### Backup Strategy

**1. Create Backup Branch:**
```bash
# Before major changes
git checkout -b backup/pre-redesign-$(date +%Y%m%d)
git push origin backup/pre-redesign-$(date +%Y%m%d)

# Tag it
git tag -a backup-2026-01-15 -m "Backup before UI redesign"
git push origin backup-2026-01-15
```

**2. Export Code Archive:**
```bash
# Create zip backup
git archive --format=zip --prefix=farz-backup/ -o backup.zip HEAD

# Or use tar
git archive --format=tar --prefix=farz-backup/ | gzip > backup.tar.gz
```

**3. Backup Database/Storage:**
```bash
# Export AsyncStorage data (if using Expo)
# This is app-specific, implement export logic

# Backup app state
cp -r storage/ backup/storage-$(date +%Y%m%d)/
```

**4. Document Current State:**
```markdown
# Create BACKUP_NOTES.md
## Backup Date: 2026-01-15
## Version: 1.4.0
## Purpose: Before major UI redesign

### Working Features:
- [x] Swipe cards
- [x] Trash management
- [x] Session stats
- [x] Home screen hub
- [x] Category browser

### Known Issues:
- [ ] Invite screen not fully implemented
- [ ] Duplicates feature placeholder
- [ ] Settings options not functional

### Next Steps:
- Redesign card animations
- Add dark mode
- Optimize photo loading
```

---

## Rollback Guide

### How to Undo a Bad Update

#### Immediate Rollback (Same Day)

**1. Identify the Problem:**
```bash
# Check recent commits
git log --oneline -10

# Check what changed
git diff HEAD~1
```

**2. Revert Last Commit:**
```bash
# Soft revert (keeps changes in staging)
git reset --soft HEAD~1

# Hard revert (removes changes completely)
git reset --hard HEAD~1

# Revert with new commit (safer)
git revert HEAD
```

**3. Push Fix:**
```bash
git push origin main
```

#### Rollback to Specific Version

**1. Find Working Version:**
```bash
# List tags
git tag -l

# Checkout that version
git checkout v1.3.0

# Create hotfix branch
git checkout -b hotfix/rollback-to-v1.3.0
```

**2. Cherry-Pick Fixes:**
```bash
# If you want to keep some changes from bad version
git log v1.3.0..HEAD --oneline
git cherry-pick abc123  # Specific commit to keep
```

**3. Deploy:**
```bash
git push origin hotfix/rollback-to-v1.3.0
# Create PR and merge
```

### How to Restore Previous Working Version

#### Complete Restore

**1. From Tag:**
```bash
# Ensure you're on main
git checkout main
git pull origin main

# Reset to tag
git reset --hard v1.3.0
git push --force origin main

# WARNING: This overwrites remote history
```

**2. From Backup Branch:**
```bash
git checkout backup/pre-redesign-20260115
git checkout -b restore-from-backup
git push -u origin restore-from-backup

# Merge to main
git checkout main
git merge restore-from-backup
git push origin main
```

**3. From Archive:**
```bash
# Extract backup
unzip backup.zip -d restore/

# Copy to project
cp -r restore/farz-backup/* .

# Commit restore
git add .
git commit -m "restore: Rollback to v1.3.0 from backup"
git push origin main
```

### How to Compare Old and New Code

#### Using Git Diff

**1. Compare Versions:**
```bash
# Compare two tags
git diff v1.3.0 v1.4.0

# Compare branches
git diff main feature/new-feature

# Compare specific files
git diff v1.3.0 v1.4.0 -- constants/constants.ts
```

**2. See What Changed:**
```bash
# List changed files
git diff --name-only v1.3.0 v1.4.0

# See stats
git diff --stat v1.3.0 v1.4.0

# Detailed line changes
git diff v1.3.0 v1.4.0 -- context/AppStateContext.tsx
```

**3. Visual Diff Tools:**
```bash
# Use git difftool
git difftool v1.3.0 v1.4.0

# Configure difftool (VS Code)
git config --global diff.tool vscode
git config --global difftool.vscode.cmd 'code --wait --diff $LOCAL $REMOTE'
```

#### Using GitHub/GitLab UI

**1. Compare Pull Requests:**
```
GitHub: base: main compare: feature-branch
Shows all changes in web UI
```

**2. View Commit History:**
```
GitHub: /commits/main
Shows all commits with diffs
```

**3. Browse Code at Specific Version:**
```
GitHub: /tree/v1.3.0
Shows code as it was at that version
```

### How to Recover Deleted Features

#### From Git History

**1. Find Deleted File:**
```bash
# Search git history
git log --all --full-history -- "components/OldComponent.tsx"

# Find commit that deleted it
git log --diff-filter=D -- "components/OldComponent.tsx"
```

**2. Restore File:**
```bash
# Restore from specific commit
git checkout abc123 -- components/OldComponent.tsx

# Or restore last deleted version
git checkout HEAD^ -- components/OldComponent.tsx
```

**3. Restore Deleted Code:**
```bash
# If code was removed from file
git checkout abc123^:components/Component.tsx > temp.ts
# Edit temp.ts to extract needed code
# Add back to current file
```

#### From Backup

```bash
# If you have backup branch
git checkout backup/pre-redesign-20260115
cp components/OldComponent.tsx ../restore/
git checkout main
cp ../restore/OldComponent.tsx components/
git add .
git commit -m "restore: Recover OldComponent from backup"
```

---

## Developer Maintenance Guide

### Important Configuration Files

#### app.json

**Purpose:** Expo app configuration  
**Key Sections:**
```json
{
  "expo": {
    "name": "Farz",
    "version": "1.4.0",
    "slug": "swipe-clean",
    "ios": {
      "bundleIdentifier": "com.swipeclean.app",
      "infoPlist": {
        "NSPhotoLibraryUsageDescription": "Farz needs access to your photos to help you clean up your gallery."
      }
    },
    "android": {
      "package": "com.farz.app",
      "supportsRTL": true,
      "permissions": [
        "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
        "android.permission.READ_MEDIA_IMAGES"
      ]
    },
    "plugins": [
      [
        "expo-media-library",
        {
          "photosPermission": "Farz needs access to your photos to help you clean up your gallery.",
          "granularPermissions": ["photo"]
        }
      ]
    ]
  }
}
```

**When to Edit:**
- Changing app name or version
- Adding/removing permissions
- Configuring plugins
- Updating bundle identifier

#### package.json

**Purpose:** Dependencies and scripts  
**Key Sections:**
```json
{
  "version": "1.4.0",
  "scripts": {
    "start": "expo start",
    "android": "expo run:android",
    "ios": "expo run:ios"
  },
  "dependencies": {
    "expo": "~54.0.12",
    "react-native": "0.81.5"
  }
}
```

**When to Edit:**
- Adding new dependencies
- Updating versions
- Adding npm scripts

#### tsconfig.json

**Purpose:** TypeScript configuration  
**Key Settings:**
```json
{
  "compilerOptions": {
    "strict": true,
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

**When to Edit:**
- Adding path aliases
- Changing TypeScript strictness
- Updating compiler options

### Dependencies Management

#### Adding New Dependencies

```bash
# Install package
npm install package-name

# Or with specific version
npm install package-name@^1.0.0

# Dev dependency
npm install -D package-name
```

**After Installing:**
```bash
# Update package.json (automatic)
# Commit package.json and package-lock.json
git add package.json package-lock.json
git commit -m "chore: add package-name dependency"
```

#### Updating Dependencies

```bash
# Check outdated packages
npm outdated

# Update all (use with caution)
npm update

# Update specific package
npm install package-name@latest

# Check for breaking changes
# Read package changelog before updating
```

#### Removing Dependencies

```bash
# Uninstall package
npm uninstall package-name

# Remove from package.json
git add package.json package-lock.json
git commit -m "chore: remove unused package-name"
```

### Build and Release Process

#### Development Build

```bash
# Start development server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android

# Run on web
npm run web
```

#### Production Build (EAS)

**1. Configure EAS:**
```bash
# Install EAS CLI
npm install -g eas-cli

# Login
eas login

# Configure project
eas build:configure
```

**2. Build for iOS:**
```bash
# Development build
eas build --profile development --platform ios

# Preview build (TestFlight)
eas build --profile preview --platform ios

# Production build (App Store)
eas build --profile production --platform ios
```

**3. Build for Android:**
```bash
# Development build
eas build --profile development --platform android

# Preview build (Internal testing)
eas build --profile preview --platform android

# Production build (Google Play)
eas build --profile production --platform android
```

**4. Submit to Stores:**
```bash
# Submit to iOS App Store
eas submit --platform ios

# Submit to Google Play
eas submit --platform android
```

#### Build Profiles (eas.json)

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "ios": {
        "simulator": false
      }
    },
    "production": {
      "ios": {
        "buildConfiguration": "Release"
      },
      "android": {
        "buildType": "app-bundle"
      }
    }
  }
}
```

### Debugging Workflow

#### 1. Enable Debugging

**React Native Debugger:**
```bash
# Install React Native Debugger
# Open app in debug mode (shake device or Cmd+D)
# Enable "Debug JS Remotely"
```

**Expo DevTools:**
```bash
npm start
# Opens browser with dev tools
```

#### 2. Common Debugging Techniques

**Console Logging:**
```typescript
console.log('Debug info:', variable);
console.warn('Warning message');
console.error('Error message');
```

**React DevTools:**
```bash
npm install -g react-devtools
react-devtools
```

#### 3. Debug Permissions

```typescript
// Check permission status
const permission = await MediaLibrary.getPermissionsAsync();
console.log('Permission status:', permission);

// Request and log result
const response = await MediaLibrary.requestPermissionsAsync();
console.log('Permission response:', response);
```

#### 4. Debug State Changes

```typescript
// Log state updates
useEffect(() => {
  console.log('State changed:', state);
}, [state]);

// Log specific values
console.log('Trash count:', trashCount);
console.log('Kept photos:', keptPhotoIds);
```

#### 5. Performance Debugging

**React DevTools Profiler:**
```bash
# Profile component renders
# Identify unnecessary re-renders
```

**Flipper Performance Plugin:**
```bash
# Monitor FPS
# Check memory usage
# Profile UI thread
```

#### 6. Error Boundaries

```typescript
// components/ErrorBoundary.tsx
import React from 'react';

export class ErrorBoundary extends React.Component {
  state = { hasError: false };
  
  static getDerivedStateFromError(error) {
    return { hasError: true };
  }
  
  componentDidCatch(error, errorInfo) {
    console.error('Error caught:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return <Text>Something went wrong.</Text>;
    }
    return this.props.children;
  }
}

// Use in app
<ErrorBoundary>
  <App />
</ErrorBoundary>
```

---

## Quick Reference

### Common Commands

```bash
# Development
npm start                    # Start dev server
npm run ios                  # Run on iOS
npm run android              # Run on Android

# Git
git status                   # Check status
git add .                    # Stage all changes
git commit -m "message"      # Commit changes
git push origin main         # Push to remote
git pull origin main         # Pull from remote

# Building
eas build --platform ios     # Build iOS
eas build --platform android # Build Android
eas submit --platform ios    # Submit to App Store

# Debugging
npm run ios -- -- simulator="iPhone 15"  # Specific simulator
```

### Important Constants

```typescript
// constants/constants.ts
SPACING = Spacing.xl                    // Base spacing (20px)
CARD_WIDTH = width - Spacing.lg * 2     // Card width
CARD_HEIGHT = height * 0.72             // Card height
SWIPE_THRESHOLD = Spacing.icon.xxl       // Swipe distance (32px)
SWIPE_VELOCITY_THRESHOLD = 800           // Swipe speed
SPRING_CONFIG = { damping: 60, stiffness: 1000 } // Animation
MAX_VISIBLE_STACK = 4                   // Max visible cards
PREFETCH_AHEAD_COUNT = 3                // Images to prefetch
```

### Key State Variables

```typescript
// context/AppStateContext.tsx
keptPhotoIds: string[]        // Photos user kept
trashQueue: GalleryPhoto[]    // Photos in trash
deletedCount: number          // Permanently deleted count
freedBytesTotal: number       // Total bytes freed
reviewedCount: number         // Total photos reviewed
lastAction: { photo, action } | null // For undo
```

---

## Support and Contribution

### Getting Help

1. Check this documentation first
2. Search existing issues on GitHub
3. Review Expo documentation: https://docs.expo.dev/
4. Review React Native docs: https://reactnative.dev/

### Contributing

1. Create feature branch from `develop`
2. Make changes with clear commit messages
3. Test thoroughly on iOS and Android
4. Update documentation
5. Create pull request with description

### Code Style

- Use TypeScript for all new files
- Follow existing naming conventions
- Add comments for complex logic
- Keep components small and focused
- Use hooks for reusable logic
- Use design system constants (Colors, Spacing, Typography, Shadows)

---

## Troubleshooting

### Common Issues

**Issue: Photos not loading**
- Check permissions are granted
- Verify MediaLibrary is configured in app.json
- Check console for error messages
- Try refreshing the gallery

**Issue: Swipe gestures not working**
- Ensure GestureHandlerRootView wraps the app
- Check that only top card (index 0) is interactive
- Verify SWIPE_THRESHOLD is not too high

**Issue: State not persisting**
- Check AsyncStorage is properly configured
- Verify state is being saved (check useEffect dependencies)
- Check for errors in saveAppState

**Issue: Animations choppy**
- Reduce MAX_VISIBLE_STACK
- Decrease PREFETCH_AHEAD_COUNT
- Move heavy computations out of worklets
- Check for unnecessary re-renders

**Issue: Delete not working**
- Check write permissions are granted
- Verify photo IDs are correct
- Check MediaLibrary.deleteAssetsAsync is working

---

## Critical Fixes Applied (2026-08-29)

### Security Fixes

**1. Removed Deprecated Android Permissions**
- **File:** `app.json`
- **Change:** Removed `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` permissions
- **Reason:** These are deprecated on Android 13+ and cause redundant permission dialogs
- **Impact:** Cleaner permission flow on modern Android devices

**2. Fixed deleteAssetsAsync Result Handling**
- **File:** `context/AppStateContext.tsx` (line 155)
- **Before:** `if (!deleted)` - checked array as boolean (always truthy)
- **After:** `const allDeleted = Array.isArray(deleted) ? deleted.every(Boolean) : Boolean(deleted); if (!allDeleted)`
- **Impact:** Delete failures are now properly detected and reported to users

### Data Integrity Fixes

**3. Removed Fake File Sizes**
- **File:** `hooks/useHomePhotos.ts` (line 55)
- **Before:** `fileSize: asset.mediaSubtypes?.includes("high" as any) ? 500000 : 200000`
- **After:** `fileSize: asset.fileSize`
- **Impact:** Space freed statistics now show accurate values instead of fabricated numbers

**4. Added State Size Limits**
- **File:** `types/appState.ts` and `context/AppStateContext.tsx`
- **Added:** `MAX_TRASH_QUEUE_SIZE = 500` and `MAX_KEPT_PHOTO_IDS_SIZE = 500`
- **Impact:** Prevents AsyncStorage from hitting size limits and crashing on long sessions

**5. Fixed JSON Parse Error Handling**
- **File:** `storage/appStateStorage.ts` (line 48)
- **Before:** Silent fallback to default state on parse failure
- **After:** Logs error with storage key before falling back
- **Impact:** Data corruption can now be diagnosed via console logs

### Bug Fixes

**6. Fixed Album Change Pagination Race Condition**
- **File:** `hooks/useGalleryPhotos.ts` (line 140-153)
- **Before:** Single useEffect with `[permission?.granted, albumId, fetchPage]` dependencies
- **After:** Split into two effects - one for permission changes, one for album changes
- **Impact:** Pagination now correctly resets when switching albums

**7. Fixed Stale currentPhotoUri After Swipe**
- **File:** `app/(tabs)/index.tsx` (line 57-65)
- **Before:** Only updated URI when `currentPhotoUri` was null
- **After:** Always syncs `currentPhotoUri` with top reviewable photo
- **Impact:** Share button now shares the correct current photo

**8. Removed Hardcoded Placeholder Values**
- **File:** `app/(tabs)/home.tsx`
- **Changed:** Image count badge from `93` to `onThisDayCount`
- **Changed:** Big number from `5` to `onThisDayCount`
- **Changed:** Month label from `July` to dynamic current month
- **Impact:** Home screen now shows real data instead of fake placeholders

**9. Added Theme Selector Functionality**
- **File:** `app/(tabs)/settings.tsx`
- **Added:** `useState` for theme selection with `onPress` handlers
- **Impact:** Theme selector buttons are now interactive

### Important Security Notice

**Keystore Credentials in Git History:**
- `credentials.json` containing keystore passwords was previously tracked by git
- Current status: File is deleted and in `.gitignore`, but credentials remain in git history
- **Action Required:** Rotate Android keystore passwords immediately
- **Action Required:** Use `git filter-repo` or BFG Repo-Cleaner to purge credentials from history
- **Action Required:** Generate new keystore and update `credentials.json`

---

**End of Developer Manual**

*Last Updated: 2026*  
*Version: 1.4.0*  
*Maintainer: Development Team*