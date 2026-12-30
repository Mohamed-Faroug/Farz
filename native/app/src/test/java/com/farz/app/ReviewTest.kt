package com.farz.app

import com.farz.app.domain.*
import com.farz.app.data.Asset
import org.junit.Assert.*
import org.junit.Test

class ReviewTest {
    @Test fun verticalMotionDoesNotDecide() {
        assertNull(swipe(0f, 0f, 180f))
        assertNull(swipe(-85f, -1200f, -140f))
        assertNull(swipe(90f, 1200f, 90f))
        assertEquals(Action.KEEP, swipe(140f, 0f, -80f))
        assertEquals(Action.TRASH, swipe(-140f, 0f, 80f))
    }

    @Test fun physicalSwipeThresholds() {
        assertNull(swipe(48f,800f))
        assertNull(swipe(-48f,-800f))
        assertNull(swipe(4f,-900f))
        assertNull(swipe(0f,900f))
        assertEquals(Action.KEEP,swipe(49f,0f))
        assertEquals(Action.TRASH,swipe(-49f,0f))
        assertEquals(Action.KEEP,swipe(4f,801f))
        assertEquals(Action.TRASH,swipe(-4f,-801f))
    }

    @Test fun totalsSeparateMovedAndDeleted() {
        val totals = Totals(5,1,2,3,450,600)
        assertEquals(11,totals.reviewed)
        assertEquals(450L,totals.freed)
        assertEquals(600L,totals.bytes)
    }

    @Test fun filtersBindValuesAndHandleEmptySamples() {
        assertEquals("bucket = ?" to listOf("a'b"),Filter("album","a'b").condition())
        assertEquals("0",Filter(ids = emptyList()).condition().first)
        assertEquals(listOf(7L,2L),Filter(ids = listOf(7,2)).condition().second)
        assertTrue(Filter("today","2026-01-01").condition().second.contains("01-01"))
    }

    @Test fun streakIgnoresDuplicateDaysAndSurvivesYesterday() {
        val days = listOf(2L,2L,3L,4L,7L,8L)
        assertEquals(2 to 3,streak(days,9))
        assertEquals(0 to 3,streak(days,10))
    }

    @Test fun rejectReplacementsAndUnknownMedia() {
        val a = Asset(1,"content://media/1","a",false,42,123,1,1,1,"1","A","2026-01-01",false)
        assertTrue(a.matches(a.copy()))
        assertFalse(a.matches(null))
        assertFalse(a.matches(a.copy(modified = 124)))
        assertFalse(a.matches(a.copy(bytes = 43)))
        assertFalse(a.matches(a.copy(video = true)))
        assertFalse(a.copy(modified = 0).matches(a.copy(modified = 0)))
    }
}
