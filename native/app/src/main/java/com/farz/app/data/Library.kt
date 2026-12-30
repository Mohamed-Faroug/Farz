package com.farz.app.data

import androidx.core.net.toUri
import android.content.ContentResolver
import android.content.ContentUris
import android.content.Context
import android.database.ContentObserver
import android.database.Cursor
import android.os.Build.VERSION.SDK_INT
import android.os.Bundle
import android.provider.MediaStore
import androidx.paging.Pager
import androidx.paging.PagingConfig
import androidx.room.withTransaction
import androidx.sqlite.db.SimpleSQLiteQuery
import com.farz.app.domain.Filter
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.*
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.*
import java.time.Instant
import java.time.ZoneId
import javax.inject.Inject

class Library @Inject constructor(@ApplicationContext private val context: Context, private val db: FarzDb) {
    private val resolver = context.contentResolver
    private val ledger = db.ledger()
    private val files = MediaStore.Files.getContentUri("external")
    private val columns = arrayOf("_id", "_display_name", "media_type", "_size", "date_modified",
        "datetaken", "date_added", "width", "height", "bucket_id", "bucket_display_name")
    private val screenshot = Regex("screen[ _-]?shot|لقط[ةات]+[ _-]*(ال)?شاش", RegexOption.IGNORE_CASE)

    fun changes() = callbackFlow {
        val observer = object : ContentObserver(null) {
            override fun onChange(selfChange: Boolean) { trySend(Unit) }
        }
        resolver.registerContentObserver("content://media".toUri(), true, observer)
        trySend(Unit)
        awaitClose { resolver.unregisterContentObserver(observer) }
    }.conflate()

    private fun Cursor.asset(): Asset {
        val video = getInt(2) == 3
        val base = if (video) MediaStore.Video.Media.EXTERNAL_CONTENT_URI else MediaStore.Images.Media.EXTERNAL_CONTENT_URI
        val taken = getLong(5).takeIf { it > 0 } ?: (getLong(6) * 1000)
        val day = Instant.ofEpochMilli(taken).atZone(ZoneId.systemDefault()).toLocalDate()
        val name = getString(1).orEmpty()
        val album = getString(10).orEmpty()
        return Asset(getLong(0), ContentUris.withAppendedId(base, getLong(0)).toString(),
            name, video, getLong(3).coerceAtLeast(0), getLong(4), taken, getInt(7), getInt(8),
            getString(9).orEmpty(), album, day.toString(), !video && screenshot.containsMatchIn("$album $name"),
            if (columnCount > 11) getLong(11) * 1000 else 0)
    }

    // Seek by ID even if an OEM ignores QUERY_ARG_LIMIT.
    private fun page(after: Long, trash: Boolean, ids: List<Long>? = null): List<Asset> {
        val selection = "media_type IN (1,3) AND _id < ?" +
            if (ids == null) "" else " AND _id IN (${ids.joinToString { "?" }})"
        val args = (listOf(after) + ids.orEmpty()).map(Long::toString).toTypedArray()
        val limit = ids?.size ?: 400
        val cursor = if (SDK_INT >= 26) {
            val query = Bundle().apply {
                putString(ContentResolver.QUERY_ARG_SQL_SELECTION, selection)
                putStringArray(ContentResolver.QUERY_ARG_SQL_SELECTION_ARGS, args)
                putString(ContentResolver.QUERY_ARG_SQL_SORT_ORDER, "_id DESC")
                putInt(ContentResolver.QUERY_ARG_LIMIT, limit)
                if (trash && SDK_INT >= 30) putInt(MediaStore.QUERY_ARG_MATCH_TRASHED, MediaStore.MATCH_ONLY)
            }
            resolver.query(files, if (trash) columns + "date_expires" else columns, query, null)
        } else resolver.query(files, columns, selection, args, "_id DESC")
        return requireNotNull(cursor).use {
            buildList { while (size < limit && it.moveToNext()) add(it.asset()) }
        }
    }

    private var lastSnapshot: List<String>? = null

    // Generation is volume-specific and can reset when the provider rebuilds its database.
    // A selected-media grant can change without a generation change, so never reuse it.
    suspend fun refresh(fullAccess: Boolean) = withContext(Dispatchers.IO) {
        val snapshot = if (fullAccess && SDK_INT >= 30) {
            runCatching {
                MediaStore.getExternalVolumeNames(context).sorted().map { volume ->
                    val version = MediaStore.getVersion(context, volume)
                    val generation = MediaStore.getGeneration(context, volume)
                    "$volume/$version/$generation"
                } + ZoneId.systemDefault().id
            }.getOrNull()
        } else null
        if (snapshot != null && lastSnapshot == snapshot) return@withContext false
        db.withTransaction {
            ledger.clearIndex()
            var after = Long.MAX_VALUE
            while (true) {
                ensureActive()
                val rows = page(after, false)
                if (rows.isEmpty()) break
                ledger.add(rows)
                after = rows.last().id
            }
        }
        lastSnapshot = snapshot
        true
    }

    suspend fun forget() {
        lastSnapshot = null
        ledger.clearIndex()
    }

    fun devicePage(after: Long) = page(after, true)

    fun verify(items: List<Asset>, trash: Boolean = false): Set<Long> {
        if (items.isEmpty()) return emptySet()
        val current = page(Long.MAX_VALUE, trash, items.map { it.id }).associateBy { it.id }
        return items.filter { it.matches(current[it.id]) }.map { it.id }.toSet()
    }

    suspend fun draw(filter: Filter, size: Int): List<Long> {
        val (clause, args) = filter.condition()
        require(size in 1..500)
        return ledger.sample(SimpleSQLiteQuery(
            "SELECT id FROM Asset WHERE $clause AND uri NOT IN (SELECT uri FROM Decision) ORDER BY random() LIMIT ?",
            (args + size).toTypedArray()))
    }

    suspend fun deck(filter: Filter): Deck = db.withTransaction {
        val (clause, args) = filter.condition()
        val start = ledger.baseline()
        val progress = ledger.progress(SimpleSQLiteQuery(
            "SELECT COUNT(*) AS total, COUNT(d.uri) AS done FROM Asset LEFT JOIN " +
                "(SELECT uri FROM Decision) d ON Asset.uri=d.uri WHERE $clause", args.toTypedArray()))
        // Freeze membership at entry so committing a swipe cannot shift subsequent offsets.
        val query = SimpleSQLiteQuery("SELECT * FROM Asset WHERE $clause AND uri NOT IN " +
            "(SELECT uri FROM Decision WHERE sequence <= ?) ORDER BY ${filter.order}", (args + start).toTypedArray())
        Deck(progress, Pager(PagingConfig(pageSize = 40, prefetchDistance = 8, maxSize = 120)) {
            ledger.pages(query)
        }.flow)
    }
}

data class Deck(val progress: Progress, val pages: Flow<androidx.paging.PagingData<Asset>>)
