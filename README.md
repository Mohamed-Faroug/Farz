# Farz · فرز

**[تنزيل فرز 2.0.8 التجريبي · Download Farz 2.0.8 for Android](https://github.com/Mohamed-Faroug/Farz/releases/download/v2.0.8/Farz-2.0.8-phone.apk)**
Android 7+ · 2.50 MB · [Release notes](https://github.com/Mohamed-Faroug/Farz/releases/tag/v2.0.8) · [Stable 1.4.0](https://github.com/Mohamed-Faroug/Farz/releases/tag/v1.4.0)

Farz is a bilingual Android photo and video reviewer. Open **native/** in Android Studio. The Gradle build runs entirely in Kotlin and Compose. It does not run Node, Metro, Expo or React Native. The original release tree at repository root remains available for comparison and signed-upgrade work.

Use JDK 17, Android SDK Platform 37.1, build tools 37 and an emulator or test device on Android 7.0 or higher. Set ANDROID_HOME or create native/local.properties with sdk.dir. From native/ run

```powershell
.\gradlew.bat clean
.\gradlew.bat testDebugUnitTest lintDebug lintPhone assembleDebug assemblePhone
.\verify-phone.ps1
.\gradlew.bat connectedDebugAndroidTest
```

Install `native/app/build/outputs/apk/phone/app-phone.apk` for phone testing. This build disables debugging and shares the local test key and app ID with the debug APK under native/app/build/outputs/apk/debug/. To verify update compatibility, pass the earlier APK path to the script with `-Previous`. For an unsigned optimized bundle use `./gradlew :app:bundleRelease -PfarzCode=NN` with an integer above every deployed version. Verify Play signing before distribution.

Arabic and dark mode are the defaults. Switch language during onboarding or in Settings. Choose a collection, swipe right to keep or left to queue, and review Trash before requesting any changes on the device. Session reset clears local decisions and counters. It cannot reverse device deletion.

See [audit](docs/PROJECT_AUDIT.md), [plan](docs/MIGRATION_PLAN.md), [architecture](docs/ARCHITECTURE.md), [upgrade notes](docs/MIGRATION_NOTES.md), [parity](docs/FEATURE_PARITY_CHECKLIST.md) and [tests](docs/TESTING.md). DEVELOPER_MANUAL.md describes the legacy application.
