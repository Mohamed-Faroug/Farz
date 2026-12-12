package expo.modules.farzmedia

import android.database.Cursor
import android.content.ContentResolver
import android.content.ContentUris
import android.provider.MediaStore

internal class CalendarLibrary(private val resolver: ContentResolver) {
  private val files = MediaStore.Files.getContentUri("external")
  private val media = "media_type IN (1,3)"
  private val missingDate = "(datetaken IS NULL OR datetaken <= 0)"

  private data class Month(val year: Int, val month: Int, val cover: String, var count: Int = 0, var reviewed: Int = 0)

  fun archive(reviewedIds: List<String>): List<Map<String, Any>> {
    val decisions = reviewedIds.toHashSet()
    val months = mutableMapOf<Int, Month>()
    val calendar = java.util.GregorianCalendar()
    val columns = arrayOf("_id", "datetaken", "date_added")
    requireNotNull(resolver.query(files, columns, media, null, "_id DESC")).use { cursor ->
      while (cursor.moveToNext()) {
        val taken = cursor.getLong(1)
        val timestamp = if (taken > 0) taken else cursor.getLong(2) * 1000
        if (timestamp <= 0) continue
        calendar.timeInMillis = timestamp
        val year = calendar.get(java.util.Calendar.YEAR)
        val month = calendar.get(java.util.Calendar.MONTH)
        val id = cursor.getLong(0)
        val group = months.getOrPut(year * 12 + month) {
          Month(year, month, ContentUris.withAppendedId(files, id).toString())
        }
        group.count++
        if (decisions.contains(id.toString())) group.reviewed++
      }
    }
    return months.values.map { mapOf("year" to it.year, "month" to it.month, "cover" to it.cover,
      "count" to it.count, "reviewed" to it.reviewed) }
  }

  fun oldest(): Double {
    fun first(column: String, filter: String, scale: Long): Long? =
      resolver.query(files, arrayOf(column), "$media AND $filter AND $column > 0", null, "$column ASC")?.use {
        if (it.moveToFirst()) it.getLong(0) * scale else null
      }
    return listOfNotNull(first("datetaken", "datetaken IS NOT NULL", 1), first("date_added", missingDate, 1000))
      .minOrNull()?.toDouble() ?: System.currentTimeMillis().toDouble()
  }

  private val columns = arrayOf("_id","_data","datetaken","date_added","width","height","duration","_size","media_type","date_modified")

  // Basic MediaStore columns are sufficient for validating queued assets.
  // Reading a file's original EXIF or GPS metadata is unnecessary here.
  private fun readAsset(row: Cursor): Map<String, Any?> {
    val id = row.getLong(0)
    val path = row.getString(1)
    val taken = row.getLong(2)
    return mapOf(
      "id" to id.toString(),
      "uri" to (if (path.isNullOrEmpty()) ContentUris.withAppendedId(files,id).toString() else "file://$path"),
      "creationTime" to taken.toDouble(),
      "modificationTime" to row.getLong(9) * 1000.0,
      "displayTime" to (if (taken > 0) taken else row.getLong(3) * 1000).toDouble(),
      "width" to row.getInt(4), "height" to row.getInt(5), "duration" to row.getLong(6) / 1000.0,
      "fileSize" to (if (row.isNull(7)) null else row.getLong(7).toDouble()),
      "mediaType" to (if (row.getInt(8) == 3) "video" else "photo")
    )
  }

  // Seek by the indexed MediaStore ID. Only one page crosses the native bridge.
  fun collectionPage(kind: String, after: String?, limit: Int): Map<String, Any?> {
    require(limit in 1..100)
    val filter = when (kind) {
      "all" -> media
      "photos" -> "media_type = 1"
      "videos" -> "media_type = 3"
      "screenshots" -> "media_type = 1 AND (LOWER(_data) LIKE '%screenshot%' OR LOWER(_display_name) LIKE '%screen shot%' OR _data LIKE '%شاشة%')"
      else -> error("Unsupported media collection")
    }
    val selection = if (after == null) filter else "$filter AND _id < ?"
    val args = after?.let { arrayOf(it) }
    val cursor = if (android.os.Build.VERSION.SDK_INT >= 30) {
      val query = android.os.Bundle().apply {
        putString(ContentResolver.QUERY_ARG_SQL_SELECTION, selection)
        putStringArray(ContentResolver.QUERY_ARG_SQL_SELECTION_ARGS, args)
        putString(ContentResolver.QUERY_ARG_SQL_SORT_ORDER, "_id DESC")
        putInt(ContentResolver.QUERY_ARG_LIMIT, limit + 1)
      }
      resolver.query(files, columns, query, null)
    } else resolver.query(files, columns, selection, args, "_id DESC")
    return requireNotNull(cursor).use { rows ->
      val assets = mutableListOf<Map<String, Any?>>()
      while (assets.size < limit && rows.moveToNext()) assets.add(readAsset(rows))
      mapOf("assets" to assets, "hasNextPage" to rows.moveToNext(),
        "totalCount" to assets.size, "endCursor" to assets.lastOrNull()?.get("id"))
    }
  }

  fun randomReview(kind: String, limit: Int, excluded: List<String>, signal: android.os.CancellationSignal): List<Map<String, Any?>> {
    require(limit in 1..500)
    val filter = when (kind) {
      "all" -> media
      "videos" -> "media_type = 3"
      "screenshots" -> "media_type = 1 AND (LOWER(_data) LIKE '%screenshot%' OR LOWER(_display_name) LIKE '%screen shot%' OR _data LIKE '%شاشة%')"
      else -> error("Unsupported review collection")
    }
    val skip = excluded.toHashSet()
    // Probe uniformly chosen indexed IDs first. A bounded number of misses
    // falls back to the reservoir for sparse IDs or uncommon media types.
    fun boundary(order: String): Long {
      val cursor = if (android.os.Build.VERSION.SDK_INT >= 30) {
        val args = android.os.Bundle().apply {
          putString(ContentResolver.QUERY_ARG_SQL_SELECTION, media)
          putString(ContentResolver.QUERY_ARG_SQL_SORT_ORDER, "_id $order")
          putInt(ContentResolver.QUERY_ARG_LIMIT, 1)
        }
        resolver.query(files, arrayOf("_id"), args, signal)
      } else resolver.query(files, arrayOf("_id"), media, null, "_id $order", signal)
      return requireNotNull(cursor).use { if (it.moveToFirst()) it.getLong(0) else 0L }
    }
    val highest = boundary("DESC")
    val lowest = if (highest > 0) boundary("ASC") else return emptyList()
    if (highest >= 4096 && highest < Long.MAX_VALUE) {
      val matches = mutableSetOf<String>()
      repeat(5) {
        val candidates = List(((limit - matches.size) * 3).coerceIn(32, 400)) { kotlin.random.Random.nextLong(lowest, highest + 1).toString() }
          .distinct().filterNot { it in skip || it in matches }
        if (candidates.isNotEmpty()) {
          val placeholders = candidates.joinToString(",") { "?" }
          requireNotNull(resolver.query(files, arrayOf("_id"), "$filter AND _id IN ($placeholders)",
            candidates.toTypedArray(), null, signal)).use { rows ->
            while (rows.moveToNext()) matches.add(rows.getString(0))
          }
        }
        if (matches.size >= limit) return assetsById(matches.shuffled().take(limit)).shuffled()
      }
    }
    val sample = mutableListOf<String>()
    var seen = 0
    requireNotNull(resolver.query(files, arrayOf("_id"), filter, null, null, signal)).use { rows ->
      while (rows.moveToNext()) {
        signal.throwIfCanceled()
        val id = rows.getString(0)
        if (id in skip) continue
        seen++
        if (sample.size < limit) sample.add(id)
        else {
          val index = kotlin.random.Random.nextInt(seen)
          if (index < limit) sample[index] = id
        }
      }
    }
    return assetsById(sample).shuffled()
  }

  fun assetsById(ids: List<String>): List<Map<String, Any?>> {
    val result = mutableListOf<Map<String, Any?>>()
    for (batch in ids.distinct().chunked(400)) {
      val placeholders = batch.joinToString(",") { "?" }
      val selection = "$media AND _id IN ($placeholders)"
      requireNotNull(resolver.query(files, columns, selection, batch.toTypedArray(), null)).use { cursor ->
        while (cursor.moveToNext()) result.add(readAsset(cursor))
      }
    }
    return result
  }

  fun page(start: Double, end: Double, photosOnly: Boolean, after: String?, limit: Int): Map<String, Any?> {
    val filter = if (photosOnly) "media_type = 1" else media
    val date = "((datetaken >= ? AND datetaken < ?) OR ($missingDate AND date_added >= ? AND date_added < ?))"
    val args = arrayOf(start.toLong().toString(), end.toLong().toString(),
      (start.toLong() / 1000).toString(), (end.toLong() / 1000).toString())
    val selection = if (after == null) "$filter AND $date" else "$filter AND $date AND _id < ?"
    val assets = mutableListOf<Map<String, Any?>>()
    val cursor = requireNotNull(resolver.query(files, columns, selection, if (after == null) args else args + after, "_id DESC"))
    cursor.use {
      // Only the initial page supplies the collection total to the review screen.
      val count = if (after == null) it.count else 0
      while (assets.size < limit.coerceIn(1,500) && it.moveToNext()) {
        assets.add(readAsset(it))
      }
      return mapOf("assets" to assets, "totalCount" to count, "hasNextPage" to it.moveToNext(),
        "endCursor" to assets.lastOrNull()?.get("id"))
    }
  }
}

