# Farz 1.4.0 production readiness audit

## Android remediation follow-up

The original assessment below records the earlier build. Its artifact hashes and emulator results apply to that build.

- Android restart recovery now checks pending IDs against MediaStore before exposing the saved queue. A matching visible original clears its uncertainty marker. Hidden, missing and changed entries stay pending. Recovery gives no deletion or space credit without a confirmed system result.
- The queue inspector checks the MediaStore modification timestamp in milliseconds. Legacy entries without a usable timestamp require removal from the queue and a fresh review. Metadata checks cannot distinguish a replacement that reproduces every checked field within MediaStore's timestamp resolution.
- Android 11+ permanent deletion retains the native system prompt. Explicit denial rolls back the checkpoint and displays neutral feedback. Restore refreshes the system trash listing and checks the selected entry before requesting consent.
- Legacy storage permission now ends at API 32. The SDK 54 MediaLibrary implementation checks both READ and WRITE on Android 12L and earlier, including in its read-permission guard. Android 11+ media deletion uses system consent.
- Settings reports failed language saves and provides a privacy policy entry. The entry discloses local review-decision storage and reports the missing policy link. An approved public URL remains required. Review and trash screens select the RTL/LTR arrow directly. Home labels its suggested preview, and cleanup text uses count-neutral wording or singular/plural forms.
- Compatible npm remediation left 12 production dependency entries (six high, six moderate). The shipped routing chain is Expo Router 6 → query-string 7 → decode-uri-component 0.2.2. The patched decoder 0.5.1 exports ESM while this caller expects a callable CommonJS export. A major Router replacement or an unchecked decoder override would require further compatibility work. The other reported chains involve Expo CLI, fingerprinting, Metro and their glob, minimatch, tar, image-size and PostCSS dependencies. The identified paths run during tooling or bundling. A package-tree severity count includes propagated entries.
- Historical commit 9c191b0 contains credentials.json in the ancestry of origin/main. Active local Gradle release signing reads ignored local credentials. Local history does not establish Play's assignment of the key. Upload-key versus app-signing-key classification, remediation, history changes, Play declarations, and a Play-delivered upgrade remain pending.

**Release decision — NOT READY – MAJOR ISSUES REMAIN**

**Provisional overall score — 56/100.** This is the rounded mean of ten equally weighted judgments. The scores include deductions for release risks and missing verification.

The audit covers the current Android worktree, including local changes beyond `origin/main`. Review included Expo Router, the swipe deck, permission and media queries, the Android module and signing plugin, AsyncStorage, quota and migration handling, localization, assets, and the npm dependency tree. The original Farz reference screenshots were unavailable in the workspace. There was no store submission or signing-key change.

| Category | Score | Evidence |
| --- | ---: | --- |
| Functionality | 65 | Review, undo, collections, duplicates and archive are implemented. Interrupted destructive operations still need device regression coverage. |
| UI/UX design | 64 | Reused palettes, feature cards and headers give the app a common visual identity. Reference fidelity, compact screens and accessible text sizes need visual sign-off. |
| Arabic RTL | 59 | Arabic fonts, a root RTL direction and directional back arrows are implemented. Native dialogs, focus order and text overflow require review. |
| English LTR | 65 | English translations and a root LTR direction are present. Small-screen wrapping and language switching need broader coverage. |
| Performance | 52 | Paged loading, a bounded card stack and streamed hashes reduce some work. Full collection loads and repeated persistence are unprofiled at realistic scale. |
| Code quality | 64 | TypeScript and Expo diagnostics pass. Multiple library query paths and missing automated regression checks increase maintenance cost. |
| Security and privacy | 44 | Local processing and explicit consent are protective. Historical signing credentials, dependency findings and permission review remain material. |
| Reliability | 53 | Serialized writes and a deletion checkpoint help with failures. Process death, storage pressure and permission revocation still need testing. |
| Android readiness | 62 | Expo SDK 54 / React Native 0.81.5 and API 36 are configured. Play acceptance, upgrade and full device coverage remain unverified. |
| Production readiness | 32 | Signing remediation, photo-safety testing and Play declarations remain release gates. |

## Verification

| Area | Status | Evidence |
| --- | --- | --- |
| TypeScript | Passed | `node node_modules/typescript/bin/tsc --noEmit` exited 0 before and after the code fix. |
| Expo Doctor | Passed | 18 of 18 checks passed. |
| Production npm audit | Findings | 14 affected package entries, including 7 high and 7 moderate. These include transitive propagation and development/build tooling installed under production dependencies. Device reachability was not established for each finding. |
| Targeted mocked checks | Passed | Default load, a 25,000-ID chunked round trip, reading the previous snapshot after a simulated publication failure, a subsequent successful save, and changed/unavailable queue classifications. The harness used in-memory AsyncStorage and a mocked Android bridge. |
| ESLint, unit, integration and UI suites | Unavailable | No scripts or matching project test/config files were found in the current tree. |
| Local Android production build | Passed | `gradlew.bat :app:bundleRelease :app:assembleRelease --offline --console=plain` exited 0. The APK reports `com.farz.app`, version `1.4.0` / code `1`, minimum API 24 and target API 36. |
| Signing and 16 KB static checks | Checks completed | `jarsigner` reported the AAB signature verified, with self-signed certificate, timestamp and JAR reader consistency warnings. APK `zipalign -c -P 16 4` exited 0. All 44 inspected 64-bit AAB libraries met 16 KB ELF load-segment alignment. A Play-delivered install and runtime on a 16 KB device remain unverified. |
| Repository whitespace | Existing findings | `git diff --check` flagged existing changes in the developer manual and storage. Markdown hard-break spacing is included in the output. |
| Swipe and review | Verified on API 36 | Arabic suggested review loaded three fixtures. Right swipe advanced progress to 1/3. Left swipe advanced it to 2/3 and added one pending item. |
| Photo access and permanent deletion | Verified on API 36 | The system offered limited, full and denied access. Full access exposed only the seeded fixtures. Denying the system delete request preserved all three. Approving the retried request removed only `audit-b.png` by MediaStore query and produced a one-item completion screen. |
| Undo, restoration and persistence | Partially verified | English swipe-to-queue followed by Undo showed zero pending. Cleanup totals and the English setting survived a force-stop and restart. Recoverable device trash and restore, upgrades and interruption during consent remain unverified. |
| Duplicates, random review and monthly archive | Verified on API 36 with small fixtures | Exact duplicate detection found one matching pair among three photos. Random review opened the `All` collection with prior decisions reflected in progress. The December archive listed three files and opened the review with matching counts. |
| Statistics, settings, navigation and empty state | Partially verified | Home, settings, review, trash, duplicate groups and month archive opened. Statistics displayed two reviewed, one kept, zero pending, and one deleted. Settings showed the persisted cleanup count and the English empty queue rendered. Reset, limited and denied library access, and storage error screens were inspected only. |
| Delete state transitions | Passed with mocked Android bridge | Stale selection rejection, checkpoint before Android consent, mixed photo/video ID classification, cancellation rollback and approval completion passed. React Test Renderer emitted its deprecation warning. |
| Large libraries and stability | Unverified | No controlled measurements for thousands of files, large images, rapid swipes, low memory, battery, or slower physical devices. |
| Branding and localization | Partially verified | Arabic and English hierarchy positions showed mirrored Home, Settings and review controls. An English review screenshot showed a rendered photo and action row, but the Back control had no visible icon in that capture. The Android system prompts followed the emulator's English system locale. Full visual review and original screenshot comparison remain outstanding. |

The isolated API 36 emulator used a 4 KB page size. An Android System UI ANR initially blocked the app window. A reboot and dismissal of the system dialog allowed the recorded smoke tests to proceed. Observed launches varied from about 3.3 to 7.5 seconds in this environment. These are smoke-test observations rather than a controlled startup benchmark. The only permanent deletion was the deliberately seeded `audit-b.png` fixture.

## A. Critical issues and release blockers

| Severity | Issue and location | Recommended resolution | Status |
| --- | --- | --- | --- |
| Critical | `credentials.json` was tracked in historical commit `9c191b0`, an ancestor of the cached `origin/main`. Removal from the current index leaves historical copies. The status of the corresponding private key is unknown. | Treat exposed passwords as compromised. Check key provenance and Play App Signing enrollment. Reset the upload key if affected and follow the appropriate key recovery path if an app-signing key is affected. Rebuild with approved credentials. Coordinate historical cleanup after remediation. | Open. Git history was inspected by filename only. |
| High | `AppStateContext.tsx` used Expo Media Library deletion on Android 11+. Expo requests a system delete and then runs its own deletion pass, making the final outcome depend on a second operation after system consent. | Use one MediaStore request for the validated photo/video IDs and treat the system result as authoritative. Extend approval and cancellation coverage to mixed media and simulated interruption. | Fixed. Single-photo approval and denial verified on API 36. |
| High | `AppStateContext.tsx` and `trash.tsx` retain an uncertainty marker after interruption, with manual removal of unavailable items. The permanent-delete fallback for older Android remains a separate path. | Test process death around the native consent boundary and confirm a retry cannot affect unintended media. Verify refusal, partial access, permission revocation and the legacy Android fallback using disposable files. | Open verification gate. |
| High | `package-lock.json` has a high-severity app routing chain through `expo-router`, `query-string` and `decode-uri-component`, plus tooling findings. | Confirm the upgrade or compatible override within SDK 54. Validate normal navigation and deep links in the release build. Review tooling advisories individually before accepting risk. | Open. npm's suggested major upgrades require compatibility review. |
| High | `app.json` requests broad photo and video access. Settings offer a short local-storage explanation but no privacy policy entry was found in the app. | Provide the policy in-app and in Play Console, complete Data safety, and submit the broad media permission declaration for the gallery-wide workflow. | Open. Play Console status unknown. [Google Play media permission policy](https://support.google.com/googleplay/android-developer/answer/15800983?hl=en) |

## B. Recommended improvements

| Severity | Issue and location | Recommended resolution | Status |
| --- | --- | --- | --- |
| Medium | `AppStateContext.tsx` and `appStateStorage.ts` rebuild lists and save whole snapshots as decisions accumulate. | Profile review latency and write backlog with thousands of decisions. Optimize writes based on measured bottlenecks while preserving the destructive-operation checkpoint. | Inspected, unmeasured. |
| Medium | `libraryCollections.ts` can materialize complete collections in JavaScript. A random pass retains a bounded sample but still traverses the accessible library. | Measure first-card latency, peak memory and scan cancellation on representative hardware. | Inspected, unmeasured. |
| Medium | `useHomePhotos.ts` builds previews and category counts from a single 1,000-item fetch, while the full collection reader fetches beyond it. | Make preview scope clear and avoid presenting a preview count as a full-library count. | Open. |
| Medium | `app/(tabs)/settings.tsx` calls asynchronous language persistence without handling a write failure. | Give users the same recoverable error feedback used for appearance settings. | Open. |
| Medium | In `app/(tabs)/index.tsx`, the Back control had an accessibility label and bounds but its icon was absent in the English review screenshot. | Verify directional icon rendering in the dark and light themes on a physical device. | Observed on the API 36 emulator. |
| Low | `trash.tsx` presents Android consent cancellation under the generic deletion-failure title. Settings and Home also showed incorrect English singular strings such as “1 files deleted” and “1 items.” | Use neutral cancellation feedback and localized singular/plural forms. | Observed on the API 36 emulator. |
| Medium | `utils/inspectAndroidQueue.ts` does not compare modification time. An in-place replacement with the same URI, size and creation time is not distinguished by those checks. | Include MediaStore modification time when available and cover stale legacy entries in regression tests. | Open. |
| Medium | The merged Android release manifest includes `WRITE_EXTERNAL_STORAGE` without a maximum API bound. | Verify the need on legacy Android and narrow the merged permission to the versions that need it. Confirm the exact artifact in Play Console. | Verified in the generated manifest. |
| Low | `hooks/useRTL.ts`, `Cards.tsx`, and `appStateStorage.ts` contain unused helpers or props. `package.json` still lists `react-test-renderer` despite the absence of a current test suite. | Confirm call sites and remove stale code or use the existing test dependency in a focused suite. Verify font redistribution rights, including the bundled SF Pro asset, before release. | Open. |

## C. Future development

| Severity | Improvement and location | Recommended resolution | Status |
| --- | --- | --- | --- |
| Optional | Recovery guidance in `app/device-trash.tsx` | Explain the expected system expiry and how users can check whether a file was restored. | Proposed. |
| Optional | Review history in `app/(tabs)/stats.tsx` | Consider a local export with explicit user consent and minimal media metadata. | Proposed. |

## Code changes

- `context/AppStateContext.tsx` routes Android 11+ permanent deletion through the existing native consent handler, rolls back the checkpoint on explicit cancellation, and clears pending IDs when queue entries are undone.
- `utils/androidMedia.ts` exposes the permanent-delete mode on the existing bridge.
- `modules/farz-media/android/src/main/java/expo/modules/farzmedia/FarzMediaModule.kt` delegates permanent deletion to `MediaStore.createDeleteRequest` and keeps the trash and restore modes.

## Local release artifacts

- AAB at `android/app/build/outputs/bundle/release/app-release.aab`, 66,503,772 bytes. SHA-256 `B8BEB5E8361A24657E173E7C630A428EF1598ED100A5CC7803B3E23E597C6E6C`.
- APK at `android/app/build/outputs/apk/release/app-release.apk`, 97,505,289 bytes.
- Build warnings included Gradle 9 incompatibility from deprecated features, React Native deprecations, and a Windows CMake object path length warning. The generated local Android directory was used. A clean hosted EAS build and Play Console acceptance were outside this build result.

## Google Play release checklist

- [x] Confirm the configured package ID is `com.farz.app`, version name is `1.4.0`, and local build configuration targets API 36. Verify the same values in the exact upload artifact. [Google Play target API requirement](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en)
- [ ] Resolve signing exposure, verify Play App Signing identity and choose a version code higher than every version already uploaded. The EAS profile auto-increments remotely. Local Gradle uses version code 1.
- [ ] Validate the signed AAB and its native 16 KB page-size compatibility, then install a Play-delivered internal build over the previous candidate. [Android 16 KB page size requirements](https://developer.android.com/guide/practices/page-sizes)
- [ ] Complete the broad media permission declaration, privacy policy, Data safety form, app content declarations and content rating.
- [ ] Prepare Arabic and English listing copy, screenshots, icon and support contact. Review font redistribution rights.
- [ ] Run internal testing, any applicable closed-testing requirement, and the Play pre-launch report before public rollout. [Google Play testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465)

## Release order

Address signing exposure first. Run the photo-safety matrix on the signed candidate with disposable media and cover recent and legacy Android. Resolve dependency findings, validate a clean release build and upgrade, then clear Play permissions and privacy requirements. Complete reference-image comparison and full bilingual device review before requesting a public rollout.
