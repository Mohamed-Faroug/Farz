# Native developer guide

The Gradle root is native/. Source starts in app/src/main/java/com/farz/app. One Hilt application configures Coil and a singleton Room database. MainActivity registers Android activity results before composition and rechecks permissions on resume. Navigation Compose exposes the hub, swipe deck, collections, scans, queue, system bin, stats, settings and contact routes. The activity-scoped ReviewModel coordinates navigation-independent decisions and consent using coroutines, StateFlow, SavedStateHandle and Compose state. The domain package contains physical swipe rules, filters, streaks and totals. Data classes and repositories live in data/.

## Storage and ordering

Library reads the accessible external Files collection with media types 1 and 3. It constructs typed image/video URIs. A transaction replaces the derived Asset index using ID seek pages of 400, keeping the old snapshot intact on cancellation. This uses disk proportional to the library and a full metadata pass on refresh. No photo bytes enter Room. Album and calendar counts use grouped SQL. Random and suggested reviews select small ID lists. A Paging 3 deck freezes the decision sequence at entry. Newly inserted decisions leave offsets stable. Undo and gallery changes rebuild membership. The window uses 40 rows per page and a target maximum of 120. Coil renders bounded visible surfaces and one following preview. Exact and similar scans retain the pre-existing native algorithms with cancellation. There is no scheduled or persistent background job requiring WorkManager.

Decision stores an immutable snapshot, unique URI, sequence, action and pending consent ticket. An ignored duplicate insert does not increment totals. ActiveDay records activity even after undo. Reviewed counts include kept, queued, moved and permanently deleted rows. Restoring a queued item removes the decision. Device moves do not earn freed bytes. Bytes are known MediaStore sizes, not a filesystem free-space measurement. Settings and onboarding use Preferences DataStore.

## Consent boundary

Check metadata on display and again at submission. Reject changed or missing records. Reserve all selected rows transactionally. API 30+ uses createDeleteRequest or createTrashRequest with typed URIs and waits for RESULT_OK. API 29 retries a single resolver operation after RecoverableSecurityException consent. Older devices request legacy write permission only for deletion. Partial successes on older versions persist per row. Denial releases the outstanding reservation. Missing unconfirmed rows remain visible without credit. Identical reused IDs, names, dates and sizes cannot reliably distinguish a replacement. See [Android media operations](https://developer.android.com/training/data-storage/shared/media) and [selected media access](https://developer.android.com/about/versions/14/changes/partial-photo-video-access).

## Maintenance

Exported Room schemas belong in app/schemas. Add explicit migrations and upgrade tests for future versions. Keep strings paired in English and Arabic and test both layout directions. Verify operation safety on disposable media whenever changing the query projection, entity model or permission flow.
