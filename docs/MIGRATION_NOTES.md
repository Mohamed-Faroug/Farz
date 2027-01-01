# Installation and data safety

The preserved branch legacy/farz-expo-1.4.0 points at de7dbdb. Local signing credentials remain ignored. This source-preservation branch is not a backup of user data. No history rewrite, signing-key change or production install is part of this migration.

Release keeps com.farz.app. Local version 2.0.8 (code 10 unless overridden) uses com.farz.app.debug for both phone and debug builds. The Room schema identity, table definitions and indexes match 2.0.1. Install over the earlier test build to retain local history. Do not uninstall an existing production build to test migration.

eas.json uses remote production auto-increments. Check the highest distributed code, signing lineage, Play delivery, current photo/video permission declarations and the credential incident documented in PRODUCTION_AUDIT.md before rollout.

## Legacy data

The installed AsyncStorage 2.2.0 Android supplier names RKStorage and catalystLocalStorage. With matching identity and signing, an in-place update could read this private database if the shipped build used that supplier. The v3 @swipeclean/app-state-v3 entry may be JSON or a parts descriptor whose active slot and count address /slot/index keys. v2 and v1 fallbacks lack some totals and history. Other keys include @swipeclean/selected-album, @swipeclean/onboarding-complete, @farz/language and @farz/appearance.

There is **no automatic AsyncStorage import**. The native app leaves RKStorage alone and starts with separate Room and DataStore files. Some legacy decisions have only numeric IDs, ambiguous file paths, absent modification times, unresolved deletionPending flags or totals without matching individual records. They cannot safely authorize an operation. Validate a read-only importer on signed installations, including incomplete slot writes, revoked grants, stale IDs and interrupted consent. Require user review for ambiguous records, store historical totals separately, make import idempotent and preserve the source. A signed upgrade with representative data remains a release gate.

Room schema 1 to 2 adds the empty ticket column without deleting decisions. This is a native schema transition, independent of Expo versions. No destructive migration fallback is configured.
