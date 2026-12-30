# Farz 2.0.2 phone build

This review covers native Android source, the merged phone manifest and local APK checks. Device behavior and production signing need separate verification.

## Media privacy

- The app requests photo and video access. Legacy storage reads end at API 32 and writes end at API 28. It declares no Internet or all-files permission. Links open in external apps.
- Starting with 2.0.3, playback rechecks the media item and stays inside Farz. Only explicit sharing grants another app read access to a single verified URI. Recheck access on the phone after revoking permission or changing the selected photos while Farz is in the background.
- Backup is disabled. Explicit [Android backup rules](https://developer.android.com/identity/data/autobackup) exclude app data from both cloud backup and device transfer. Uninstalling can lose review history.
- On Android 13 and later the app disables [Recents screenshots](https://developer.android.com/reference/android/app/Activity#setRecentsScreenshotEnabled(boolean)). Check the overview screen while reviewing a photo. This control only concerns Recents.

## Exposure and signing

The launcher accepts the farz scheme. No incoming URI is used as a command to share or delete media. The startup provider is private. The exported AndroidX profile installer receiver requires android.permission.DUMP.

Run `./verify-phone.ps1 -Previous ./Farz-2.0.1-debug.apk` from native after assemblePhone. The script checks signature continuity, alignment, test package ID, debug and backup flags, selected permissions and sensitive filenames. Filename screening cannot detect secrets embedded in code or resources.

Use the local test key only for testing. Before distribution, resolve the historical credential exposure documented in PRODUCTION_AUDIT.md and verify the Play signing lineage. This work did not rotate credentials or rewrite repository history.
