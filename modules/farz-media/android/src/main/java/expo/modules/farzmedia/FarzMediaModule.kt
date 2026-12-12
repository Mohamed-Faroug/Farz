package expo.modules.farzmedia

import android.content.ClipData
import android.content.ContentUris
import android.net.Uri
import android.content.Intent
import android.provider.MediaStore
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.functions.Queues
import android.os.CancellationSignal
import android.app.Activity
import android.content.ContentResolver
import android.os.Bundle
import expo.modules.kotlin.Promise

class FarzMediaModule : Module() {
  private val randomJobs = java.util.concurrent.ConcurrentHashMap<String, CancellationSignal>()
  private var trashConsent: Promise? = null
  private val trashRequestCode = 24367
  private val scanToken = java.util.concurrent.atomic.AtomicReference<String?>(null)

  private fun requireScan(token: String) {
    if (scanToken.get() != token) throw java.util.concurrent.CancellationException("Scan cancelled")
  }

  private fun mediaUri(id: String, video: Boolean) = ContentUris.withAppendedId(
    if (video) MediaStore.Video.Media.EXTERNAL_CONTENT_URI else MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
    id.toLong()
  )

  override fun definition() = ModuleDefinition {
    Name("FarzMedia")
    Events("duplicateProgress")
    AsyncFunction("systemTrash") {
      require(android.os.Build.VERSION.SDK_INT >= 30)
      val resolver = requireNotNull(appContext.reactContext).contentResolver
      val args = Bundle().apply {
        putInt(MediaStore.QUERY_ARG_MATCH_TRASHED, MediaStore.MATCH_ONLY)
        putString(ContentResolver.QUERY_ARG_SQL_SELECTION, "media_type IN (1,3)")
        putString(ContentResolver.QUERY_ARG_SQL_SORT_ORDER, "date_expires ASC")
      }
      val entries = mutableListOf<Map<String, Any>>()
      requireNotNull(resolver.query(MediaStore.Files.getContentUri("external"), arrayOf("_id","_display_name","media_type","date_expires"),args,null)).use { rows ->
        while (rows.moveToNext()) entries.add(mapOf("id" to rows.getString(0),
          "name" to (rows.getString(1) ?: rows.getString(0)), "video" to (rows.getInt(2) == 3),
          "expires" to rows.getLong(3) * 1000.0))
      }
      entries
    }
    AsyncFunction("changeTrash") { photos: List<String>, videos: List<String>, trashed: Boolean?, promise: Promise ->
      require(android.os.Build.VERSION.SDK_INT >= 30)
      check(trashConsent == null)
      val activity = requireNotNull(appContext.currentActivity)
      val uris = photos.map { mediaUri(it,false) } + videos.map { mediaUri(it,true) }
      require(uris.size in 1..500)
      val intent = if (trashed == null) {
        MediaStore.createDeleteRequest(activity.contentResolver, uris)
      } else {
        MediaStore.createTrashRequest(activity.contentResolver, uris, trashed)
      }
      trashConsent = promise
      try {
        activity.startIntentSenderForResult(intent.intentSender,trashRequestCode,null,0,0,0)
      } catch (error: Exception) {
        trashConsent = null
        throw error
      }
    }.runOnQueue(Queues.MAIN)
    OnActivityResult { _, result ->
      if (result.requestCode == trashRequestCode) {
        val pending = trashConsent
        trashConsent = null
        pending?.resolve(result.resultCode == Activity.RESULT_OK)
      }
    }
    AsyncFunction("share") { id: String, video: Boolean, source: String ->
      val activity = requireNotNull(appContext.currentActivity)
      val original = Uri.parse(source)
      val candidates = listOfNotNull(
        original.takeIf { it.scheme == "content" },
        id.toLongOrNull()?.let { mediaUri(id, video) },
        id.toLongOrNull()?.let { ContentUris.withAppendedId(MediaStore.Files.getContentUri("external"), it) }
      ).distinct()
      val uri = candidates.firstOrNull { candidate ->
        runCatching { activity.contentResolver.openFileDescriptor(candidate, "r")?.use { true } ?: false }.getOrDefault(false)
      } ?: throw IllegalStateException("MEDIA_UNAVAILABLE")
      val intent = Intent(Intent.ACTION_SEND).apply {
        type = activity.contentResolver.getType(uri) ?: if (video) "video/*" else "image/*"
        putExtra(Intent.EXTRA_STREAM, uri)
        clipData = ClipData.newRawUri("Farz", uri)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      activity.startActivity(Intent.createChooser(intent, null))
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("collectionPage") { kind: String, after: String?, limit: Int ->
      CalendarLibrary(requireNotNull(appContext.reactContext).contentResolver).collectionPage(kind, after, limit)
    }
    Function("beginRandom") { token: String -> randomJobs[token] = CancellationSignal(); Unit }
    Function("endRandom") { token: String -> randomJobs.remove(token)?.cancel(); Unit }
    AsyncFunction("randomReview") { kind: String, limit: Int, excluded: List<String>, token: String ->
      val signal = requireNotNull(randomJobs[token]) { "Review cancelled" }
      CalendarLibrary(requireNotNull(appContext.reactContext).contentResolver).randomReview(kind, limit, excluded, signal)
    }
    AsyncFunction("assetsById") { ids: List<String> ->
      CalendarLibrary(requireNotNull(appContext.reactContext).contentResolver).assetsById(ids)
    }
    AsyncFunction("archive") { reviewedIds: List<String> ->
      CalendarLibrary(requireNotNull(appContext.reactContext).contentResolver).archive(reviewedIds)
    }
    AsyncFunction("oldestDate") {
      CalendarLibrary(requireNotNull(appContext.reactContext).contentResolver).oldest()
    }
    AsyncFunction("calendarPage") { start: Double, end: Double, photosOnly: Boolean, after: String?, limit: Int ->
      CalendarLibrary(requireNotNull(appContext.reactContext).contentResolver).page(start, end, photosOnly, after, limit)
    }
    AsyncFunction("largest") {
      val resolver = requireNotNull(appContext.reactContext).contentResolver
      val uri = MediaStore.Files.getContentUri("external")
      val type = MediaStore.Files.FileColumns.MEDIA_TYPE
      val result = mutableListOf<Map<String, Any>>()
      resolver.query(uri, arrayOf("_id", "_size"), "$type IN (1,3) AND _size > 0", null, "_size DESC, _id DESC")?.use { cursor ->
        while (result.size < 50 && cursor.moveToNext()) {
          result.add(mapOf("id" to cursor.getLong(0).toString(), "size" to cursor.getLong(1).toDouble()))
        }
      }
      result
    }
    Function("beginScan") { token: String -> scanToken.set(token) }
    AsyncFunction("similarPhotos") { token: String ->
      require(android.os.Build.VERSION.SDK_INT >= 29)
      recentSimilarPhotos(requireNotNull(appContext.reactContext).contentResolver) { requireScan(token) }
    }
    Function("endScan") { token: String ->
      if (scanToken.get() == token) scanToken.set(null)
    }
    AsyncFunction("scanDuplicates") { token: String ->
      scanDuplicates(requireNotNull(appContext.reactContext), { requireScan(token) }) { done, candidates ->
        sendEvent("duplicateProgress", mapOf("token" to token, "done" to done, "candidates" to candidates))
      }
    }
  }
}
