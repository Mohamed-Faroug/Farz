package com.farz.app.data

import android.content.ContentResolver
import android.content.ContentUris
import android.graphics.Bitmap
import android.graphics.Color
import android.provider.MediaStore
import android.util.Size
import androidx.core.graphics.get
import androidx.core.graphics.scale

private data class Signature(val hash: Long, val red: Int, val green: Int, val blue: Int) {
  fun resembles(other: Signature) =
    java.lang.Long.bitCount(hash xor other.hash) <= 6 &&
      kotlin.math.abs(red - other.red) + kotlin.math.abs(green - other.green) +
      kotlin.math.abs(blue - other.blue) <= 48
}

@androidx.annotation.RequiresApi(29)
private fun signature(bitmap: Bitmap): Signature {
  val scaled = bitmap.scale(9, 8)
  val small = if (scaled.config == Bitmap.Config.HARDWARE) requireNotNull(scaled.copy(Bitmap.Config.ARGB_8888, false)) else scaled
  try {
    var bits = 0L
    var red = 0
    var green = 0
    var blue = 0
    fun luminance(pixel: Int) = 3 * Color.red(pixel) + 6 * Color.green(pixel) + Color.blue(pixel)
    for (y in 0 until 8) for (x in 0 until 8) {
      val pixel = small[x, y]
      bits = (bits shl 1) or if (luminance(pixel) > luminance(small[x + 1, y])) 1L else 0L
      red += Color.red(pixel)
      green += Color.green(pixel)
      blue += Color.blue(pixel)
    }
    return Signature(bits, red / 64, green / 64, blue / 64)
  } finally {
    if (small !== scaled) small.recycle()
    if (scaled !== bitmap) scaled.recycle()
  }
}

@androidx.annotation.RequiresApi(29)
internal fun recentSimilarPhotos(resolver: ContentResolver, checkActive: () -> Unit): Matches {
  data class Group(val time: Long, val signature: Signature, val ids: MutableList<Long>)
  val groups = mutableListOf<Group>()
  val uri = MediaStore.Images.Media.EXTERNAL_CONTENT_URI
  var inspected = 0
  var skipped = 0
  requireNotNull(resolver.query(uri, arrayOf("_id", "datetaken"), "datetaken > 0", null, "datetaken DESC, _id DESC")).use { rows ->
    while (inspected < 300 && rows.moveToNext()) {
      checkActive()
      inspected++
      val id = rows.getLong(0)
      val time = rows.getLong(1)
      val sample = try {
        val thumbnail = resolver.loadThumbnail(ContentUris.withAppendedId(uri, id), Size(48, 48), null)
        try { signature(thumbnail) } finally { thumbnail.recycle() }
      } catch (_: Exception) { skipped++; continue }
      val match = groups.asReversed().firstOrNull { it.time - time <= 120000 && it.signature.resembles(sample) }
      if (match == null) groups.add(Group(time, sample, mutableListOf(id)))
      else match.ids.add(id)
    }
  }
  return Matches(groups.filter { it.ids.size > 1 }.map { it.ids }, inspected, skipped)
}
