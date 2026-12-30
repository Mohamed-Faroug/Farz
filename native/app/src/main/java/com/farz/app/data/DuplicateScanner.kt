package com.farz.app.data

import android.content.ContentUris
import android.content.Context
import android.database.DatabaseUtils
import android.database.sqlite.SQLiteDatabase
import android.os.SystemClock
import android.provider.MediaStore
import android.util.Base64
import java.io.File
import java.io.IOException
import java.security.MessageDigest

data class Matches(val groups: List<List<Long>>, val inspected: Int, val skipped: Int)

// Keep candidate metadata in private scratch storage. Only confirmed groups
// leave the scanner. No image bytes are written to the database.
internal fun scanDuplicates(context: Context, check: () -> Unit, progress: (Int, Int) -> Unit): Matches {
  val file = File.createTempFile("duplicate-scan-", ".db", context.cacheDir)
  val uri = MediaStore.Images.Media.EXTERNAL_CONTENT_URI
  val resolver = context.contentResolver
  val buffer = ByteArray(64 * 1024)
  val sha = MessageDigest.getInstance("SHA-256")
  var skipped = 0
  var total = 0

  fun fingerprint(id: Long, prefix: Boolean): Pair<Long, String>? {
    check()
    sha.reset()
    var length = 0L
    try {
      val stream = resolver.openInputStream(ContentUris.withAppendedId(uri, id)) ?: throw IOException()
      stream.use {
        while (true) {
          check()
          val remaining = if (prefix) (4096L - length).toInt() else buffer.size
          if (remaining == 0) break
          val count = it.read(buffer, 0, remaining)
          if (count < 0) break
          sha.update(buffer, 0, count)
          length += count
        }
      }
    } catch (_: IOException) { skipped++; return null }
      catch (_: SecurityException) { skipped++; return null }
    return length to Base64.encodeToString(sha.digest(), Base64.NO_WRAP)
  }

  try {
    return SQLiteDatabase.openOrCreateDatabase(file, null).use { db ->
      db.beginTransaction()
      try {
        db.execSQL("CREATE TABLE media(id INTEGER PRIMARY KEY, size INTEGER)")
        db.execSQL("CREATE TABLE prefixes(id INTEGER PRIMARY KEY, hash TEXT)")
        db.execSQL("CREATE TABLE verified(id INTEGER PRIMARY KEY, size INTEGER, hash TEXT)")
        var unknown = false
        db.compileStatement("INSERT INTO media VALUES(?,?)").use { insert ->
          requireNotNull(resolver.query(uri, arrayOf("_id","_size"), null, null, null)).use { rows ->
            while (rows.moveToNext()) {
              check()
              val size = rows.getLong(1)
              if (size <= 0) unknown = true
              insert.bindLong(1, rows.getLong(0))
              insert.bindLong(2, size)
              insert.executeInsert()
              total++
            }
          }
        }
        db.execSQL("CREATE INDEX media_size ON media(size)")
        val candidates = if (unknown) "SELECT id FROM media" else
          "SELECT id FROM media WHERE size IN (SELECT size FROM media GROUP BY size HAVING COUNT(*) > 1)"
        var lastProgress = 0L
        fun runPass(query: String, insertSql: String, prefix: Boolean) {
          check()
          val count = DatabaseUtils.longForQuery(db, "SELECT COUNT(*) FROM ($query)", null).toInt()
          var done = 0
          progress(0, count)
          db.compileStatement(insertSql).use { insert ->
            db.rawQuery(query, null).use { rows ->
              while (rows.moveToNext()) {
                val id = rows.getLong(0)
                fingerprint(id, prefix)?.let { (length, hash) ->
                  insert.bindLong(1, id)
                  insert.bindString(2, hash)
                  if (!prefix) insert.bindLong(3, length)
                  insert.executeInsert()
                }
                done++
                val now = SystemClock.elapsedRealtime()
                if (now - lastProgress >= 300 || done == count) {
                  progress(done, count)
                  lastProgress = now
                }
              }
            }
          }
        }
        runPass(candidates, "INSERT INTO prefixes(id,hash) VALUES(?,?)", true)
        db.execSQL("CREATE INDEX prefix_hash ON prefixes(hash)")
        runPass("SELECT id FROM prefixes WHERE hash IN (SELECT hash FROM prefixes GROUP BY hash HAVING COUNT(*) > 1)",
          "INSERT INTO verified(id,hash,size) VALUES(?,?,?)", false)
        db.execSQL("CREATE INDEX exact_hash ON verified(hash,size)")
        val groups = mutableListOf<MutableList<Long>>()
        var previous = ""
        db.rawQuery("SELECT id, hash, size FROM verified JOIN (SELECT hash,size FROM verified GROUP BY hash,size HAVING COUNT(*)>1) USING(hash,size) ORDER BY hash,size,id", null).use { rows ->
          while (rows.moveToNext()) {
            check()
            val key = rows.getString(1) + "/" + rows.getLong(2)
            if (key != previous) { groups.add(mutableListOf()); previous = key }
            groups.last().add(rows.getLong(0))
          }
        }
        // Scratch data is never needed after this invocation.
        Matches(groups, total, skipped)
      } finally { db.endTransaction() }
    }
  } finally { SQLiteDatabase.deleteDatabase(file) }
}
