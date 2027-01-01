# Native validation

From native/ use the checked-in wrapper. Run clean, test, lint and assembleDebug, then connectedDebugAndroidTest on a disposable emulator. The test app uses com.farz.app.debug. Do not run a destructive manual scenario against personal media.

## Automated coverage

- ReviewTest exercises physical thresholds, inconsistent velocity, filter arguments, missing and replaced assets, totals and streaks.
- StorageTest uses Room with a separate disposable database for unique decisions, ordering, reopening, undo, reservations, denial, idempotent completion and reset. The schema fixture recreates v1 by dropping the ticket column on a recent SQLite build. The 10,000-row test exercises batched metadata, counts and random selection. It does not measure real decoding latency.
- UiTest covers permission actions, dialog cancellation and a physical swipe.
- GalleryTest inserts an app-owned image through MediaStore, renders the hub, opens a deck, queues an item, restores it, checks the empty queue and navigates to Statistics. Cleanup targets only its own temporary URI. The in-memory decision ledger does not affect real queue entries.

## Device release gates

1. Test API 24–28 legacy read and delayed write prompts, API 29 recoverable permissions, API 30–32 system requests, API 33 image-only/video-only and API 34+ limited access. Revoke in Settings, reselect and relaunch.
2. Seed a disposable gallery with dated and undated images, Arabic screenshots, identical copies, bursts, large videos, missing metadata and removable storage. Check English and Arabic at large font scales in portrait, landscape and split screen. Verify playback, sharing grants, thumbnails, archive counts and album restoration.
3. Swipe 200 times, reverse direction, tap controls rapidly, undo, rotate and kill the process. Verify no duplicates, correct next card, consistent totals and persistence. Test queue capacity 500.
4. Compare deletion denial, approved moves, device restore and expiry. Replace or hide one selected file before confirmation. Kill before result delivery. Unconfirmed missing items must stay uncredited. Compare known size totals to disposable fixtures.
5. Profile a release-like build with 10k+ real items. Record startup to first visible card, heap after repeated navigation, frame timings, cancellation, observer refresh cost and battery consumption. Compare limited and full grants.
6. Validate a Play-signed upgrade on a test track before production. See MIGRATION_NOTES.md.

## Phone build 2.0.0

The isolated offline build under native/build/phone used a byte-checked copy of native/app/src while the emulator job was occupied. Clean, assembleDebug and test completed. All five JVM tests passed. The distributable native/Farz-2.0.0-debug.apk passed apksigner verification (v2). SHA-256 is 9B764896BC9B67A495FD46002811631D1A1E874A45DC1080EEA5D1AFB752B949. Android instrumentation was attempted on Small_Phone API 36 and stalled before reporting results. No device or throughput pass is claimed.

## Design revision 2.0.1

The offline build completed assembleDebug, test, lint and assembleDebugAndroidTest. Five JVM tests passed. Lint reported 0 errors and 24 warnings. Android UI tests were compiled only. The APK signature passed apksigner verification. The reviewed artifact is native/Farz-2.0.1-debug.apk, package com.farz.app.debug, version code 3, SHA-256 98213899AA799F5935B83F4415E96499F1C437281287205A0D5DE79CF0064229. See FEATURE_PARITY_CHECKLIST.md for visual references and the remaining phone checks.

## Phone build 2.0.2

The isolated build under native/build/verified202 used a byte-checked copy of the source. Both lintDebug and lintPhone reported no issues. All five JVM tests passed. assembleDebugAndroidTest compiled the UI tests. No device tests ran. The phone APK passed verify-phone.ps1 with the 2.0.1 test APK as its signing reference. See [security review](SECURITY_REVIEW.md).

The file native/Farz-2.0.2-phone.apk uses com.farz.app.debug, version code 4. SHA-256 is 3636BBA4BB3CB5A95DB8662DF2EA27B4A8F5CE8C94A91D044D73086E3ACB23D2.

An exact duplicate scan found no repeated five-line Kotlin blocks after excluding imports, blank lines and structural delimiters in production code. This check cannot detect equivalent logic written differently. On a phone, check the update preserves review history, then verify Arabic and English layouts, limited media access, swipe progress and Trash selection totals using disposable photos.

## In-app video 2.0.3

The phone APK passed signature comparison against 2.0.2 and the privacy checks in verify-phone.ps1. All five JVM tests passed. The UI suite compiled only. On a phone, play a local clip, pause, seek and replay. Check Back returns to the same card, leaving Farz stops audio, and Share still opens the chooser. Also check an unsupported file and both interface languages.

## Card playback 2.0.4

The phone APK passed verify-phone.ps1 against 2.0.3. All five JVM tests passed. The Android tests compiled only. On device, check muted autoplay, the speaker toggle across consecutive clips, silent photo cards, rapid swipes and undo, pausing and seeking, full-screen transitions and backgrounding. Start a new review to check the muted default.

## Tap to pause 2.0.5

Both lint reports are clean and all five JVM tests passed. The phone APK passed verify-phone.ps1 against 2.0.4. SHA-256 is 7AED69BF12375D5D1A7D86D55421E9825874BDBA38F2476C418A94E6CF346ADD. Android tests compiled only. On device check that taps pause and resume, only paused clips show controls, using the timeline and sound button keeps the clip paused, and horizontal swipes still make decisions.

## Swipe cards and random picker 2.0.6

The phone APK passed verify-phone.ps1 using 2.0.5 as the previous signing reference. Five JVM tests passed. The UI and Room tests compiled only. On a phone, check the slider, category counts, short drags that spring back, swiping left and right in both languages, video taps, undo and the Trash confirmation step.

## Floating cards 2.0.7

All six JVM tests passed. The phone APK passed verify-phone.ps1 against 2.0.6. The UI suite compiled only. On device, drag slowly up and down past the action buttons and release. Check that the same card returns without a decision. Test diagonal flicks, button taps, video seeking and the return spring in Arabic and English.

## Optimized preview 2.0.8

R8 and Android resource shrinking reduced the signed phone APK from 11,881,692 bytes to 2,500,241 bytes. The install package keeps the 2.0.7 test ID and certificate. Both lint variants reported no issues and six JVM tests passed. Android tests compiled only. On-device checks should cover upgrading an existing review history, launching Room, image and video playback, both languages, and restoring queued items. Keep the R8 mapping locally for diagnostics.

Both launch pages were tested at 320, 390 and 1366 pixels with the local Thmanyah fonts. Each carousel has six illustrative screens. Each localized kit has six campaign graphics, copy, the app icon, a feature graphic, video, WebVTT captions, preview screens and a website QR code.
