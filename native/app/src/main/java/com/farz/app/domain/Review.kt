package com.farz.app.domain

enum class Action { KEEP, TRASH, DELETED, MOVED }
enum class Operation { DELETE, MOVE, RESTORE }

fun swipe(distance: Float, velocity: Float, vertical: Float = 0f): Action? = when {
    kotlin.math.abs(vertical) >= kotlin.math.abs(distance) -> null
    distance < -48 || distance < 0 && velocity < -800 -> Action.TRASH
    distance > 48 || distance > 0 && velocity > 800 -> Action.KEEP
    else -> null
}

data class Totals(
    val kept: Int = 0, val pending: Int = 0, val deleted: Int = 0,
    val moved: Int = 0, val freed: Long = 0, val bytes: Long = 0
) {
    val reviewed get() = kept + pending + deleted + moved
}

data class Filter(
    val kind: String = "all", val value: String = "",
    val ids: List<Long>? = null
) {
    fun condition(): Pair<String, List<Any>> = when {
        ids != null -> if (ids.isEmpty()) "0" to emptyList() else
            "id IN (${ids.joinToString { "?" }})" to ids
        kind == "album" -> "bucket = ?" to listOf(value)
        kind == "month" -> "substr(day,1,7) = ?" to listOf(value)
        kind == "today" -> "video = 0 AND substr(day,6) = ? AND day < ?" to listOf(value.takeLast(5), value)
        kind == "photos" -> "video = 0" to emptyList()
        kind == "videos" -> "video = 1" to emptyList()
        kind == "screenshots" -> "screenshot = 1" to emptyList()
        kind == "recent" -> "id IN (SELECT id FROM Asset ORDER BY taken DESC,id DESC LIMIT 50)" to emptyList()
        kind == "largest" -> "id IN (SELECT id FROM Asset ORDER BY bytes DESC,id DESC LIMIT 50)" to emptyList()
        else -> "1" to emptyList()
    }

    val order get() = when {
        ids != null && ids.isNotEmpty() ->
            "CASE id " + ids.mapIndexed { index, id -> "WHEN $id THEN $index" }.joinToString(" ") + " END"
        kind == "largest" -> "bytes DESC,id DESC"
        else -> "taken DESC,id DESC"
    }
}

fun streak(days: List<Long>, today: Long): Pair<Int, Int> {
    var best = 0
    var run = 0
    var last = Long.MIN_VALUE
    for (day in days.distinct().sorted()) {
        run = if (last + 1 == day) run + 1 else 1
        best = maxOf(run, best)
        last = day
    }
    return (if (last >= today - 1) run else 0) to best
}
