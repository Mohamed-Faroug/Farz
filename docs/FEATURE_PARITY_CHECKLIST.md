# Parity map

| Legacy source | Native destination | Verification |
|---|---|---|
| Root, onboarding, splash, RTL, appearance | Activity, DataStore, theme | Implemented, phone check pending |
| HomePreview, home, libraryCollections, calendarMedia | Hub, recent 50, suggested 20, on this day, photo/video/screenshots, largest 50, random 20/100/250/500 with unreviewed counts | Implemented, phone check pending |
| Category, albums, useAlbums | Month counts, progress, search, saved filter | Implemented, phone check pending |
| DuplicateScanner, SimilarPhotos, duplicatePhotos | Cancellable scans, retained copy and group review | Implemented, phone check pending |
| Cards, CardItem, ActionBar, SessionProgress, gallery hook | Paged review, video, share, haptics, controls, undo | Implemented, phone check pending |
| PermissionScreen, Android plugin | Runtime grants, settings and reselection | Implemented, phone check pending |
| Trash, inspectAndroidQueue, device-trash | Grid, select, restore, confirmation, system bin, expiry, recovery | Implemented, phone check pending |
| State context, storage, stats, details | Room ledger, reset, streaks, summaries | Implemented, phone check pending |
| Settings, invite, contact, about | Themes, languages, privacy, profiles, feedback and sharing | Implemented, phone check pending |
| Legacy Android data | Signed upgrade and import validation | No importer, release gate |

## Verification boundary

Unit tests cover swipe direction and thresholds, metadata changes, totals, streaks and filter arguments. The Android suite includes actual MediaStore insertion and queue restoration. Device validation is outstanding. The front video card plays automatically and loops. Each review starts muted. The speaker button changes sound for the current review. Tap anywhere on the video to pause and reveal sound, seeking and full screen. Tap again to resume and hide controls. Close or Back exits full screen. The month browser shows all twelve months, with empty months disabled. Sharing and contact use Android intents. Invite and Review Streak have separate destinations.

## Visual review for 2.0.1

The three reference captures are [Home](media/home.jpg), [Settings](media/settings.jpg) and [About](media/about.jpg). Other comparisons use the legacy screen and component styles. These checks cover source and assets. Phone rendering remains unverified.

| Screen | Restored details |
|---|---|
| Onboarding and access | Three icon rows, gold primary action, round green media icon, centered access explanation |
| Home | 18 dp gutters, three header actions, 13 dp gaps, 150 dp minimum card height, 20 dp corners, angled 76 by 98 dp covers and two-column categories |
| Random review and scans | Dark bottom sheet, selectable media groups and blue size buttons, cancellable scans and rounded group previews |
| Albums and months | Search field, folder rows and counts, calendar grid with year selection, thumbnails and review counts |
| Review | Date, swipes remaining, circular progress, floating previews that follow two-axis drags behind the buttons. Vertical drags return to center. Horizontal swipes keep or queue an item. Delete queues the item for confirmation. |
| Trash and device trash | Three columns, overlay restore and selection, distinct move and delete buttons, rounded expiry rows |
| Session statistics and streak | Summary rows, local storage note, outlined reset, separate streak milestones and seven daily entries |
| Settings | Dark teal summary, gold label, system/light/dark choices and blue language selection |
| Invite | Gold users icon, display heading and share invitation action |
| About and contact | Green portrait panel, developer introduction, mint icons, directional links, feedback and profile groups |

Android system permission, consent and share surfaces follow the installed system. Native screens retain access reselection, the saved album choice, a Trash shortcut and version information. For sign-off compare Arabic and English on narrow screens, with enlarged text and with gesture navigation. Verify a pending queue, empty library, unavailable media and a long album name.
