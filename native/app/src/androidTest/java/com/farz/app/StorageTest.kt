package com.farz.app

import android.content.Context
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.farz.app.data.*
import com.farz.app.domain.*
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class StorageTest {
    private val context = ApplicationProvider.getApplicationContext<Context>()
    private fun open() = Room.databaseBuilder(context, FarzDb::class.java, "review-test.db")
        .addMigrations(FarzDb.addTickets).build()
    private val item = Asset(1,"content://media/1","a",false,42,123,1,1,1,"1","A","2026-01-01",false)

    @Test fun randomPickerOmitsReviewedMedia() = runBlocking {
        val db = Room.inMemoryDatabaseBuilder(context,FarzDb::class.java).build()
        try {
            val video = item.copy(id = 2, uri = "content://media/2", video = true)
            val shot = item.copy(id = 3, uri = "content://media/3", screenshot = true)
            val ledger = db.ledger()
            ledger.add(listOf(item, video, shot))
            assertEquals(3, ledger.randomPool().first().total)
            ledger.decide(video, Action.KEEP, 10)
            val pool = ledger.randomPool().first()
            assertEquals(2, pool.total)
            assertEquals(0, pool.videos)
            assertNull(pool.videoCover)
            assertEquals(1, pool.screenshots)
            assertEquals(shot.uri, pool.screenshotCover)
        } finally { db.close() }
    }

    @Test fun tenThousandIndexedItems() = runBlocking {
        val db = Room.inMemoryDatabaseBuilder(context,FarzDb::class.java).build()
        try {
            val start = android.os.SystemClock.elapsedRealtime()
            repeat(25) { page ->
                db.ledger().add(List(400) { i ->
                    val id = (page * 400 + i).toLong()
                    item.copy(id = id, uri = "content://media/$id",bucket = (id % 10).toString())
                })
            }
            val indexed = android.os.SystemClock.elapsedRealtime()
            val library = Library(context,db)
            assertEquals(10000,library.deck(Filter()).progress.total)
            assertEquals(1000,library.deck(Filter("album","2")).progress.total)
            assertEquals(500,library.draw(Filter(),500).distinct().size)
            android.util.Log.i("FarzBenchmark","10k insert ms=${indexed-start}, queries ms=${android.os.SystemClock.elapsedRealtime()-indexed}")
        } finally { db.close() }
        Unit
    }

    @Test
    @androidx.test.filters.SdkSuppress(minSdkVersion = 35)
    fun nativeUpgradePreservesQueue() = runBlocking {
        context.deleteDatabase("review-test.db")
        val seed = open()
        seed.ledger().decide(item,Action.TRASH,10)
        seed.close()
        // Reconstruct the pre-ticket schema on a disposable test database.
        context.openOrCreateDatabase("review-test.db",Context.MODE_PRIVATE,null).use { sql ->
            sql.execSQL("ALTER TABLE Decision DROP COLUMN ticket")
            sql.execSQL("DROP TABLE room_master_table")
            sql.version = 1
        }
        val upgraded = open()
        try {
            val row = upgraded.ledger().queue().first().single()
            assertEquals(item,row.asset)
            assertEquals("",row.ticket)
        } finally {
            upgraded.close()
            context.deleteDatabase("review-test.db")
        }
        Unit
    }

    @Test fun persistUndoConfirmAndReset() = runBlocking {
        context.deleteDatabase("review-test.db")
        var db = open()
        try {
            var dao = db.ledger()
            assertTrue(dao.decide(item,Action.KEEP,10))
            assertFalse(dao.decide(item,Action.TRASH,10))
            val b = item.copy(id = 2,uri = "content://media/2",bucket = "2")
            dao.add(listOf(item,b))
            val media = Library(context, db)
            assertEquals(Progress(1,1),media.deck(Filter("album","1")).progress)
            assertEquals(listOf(2L), media.draw(Filter(),20))
            assertTrue(dao.decide(b,Action.TRASH,10))
            db.close()
            db = open()
            dao = db.ledger()
            assertEquals(Totals(1,1,0,0,0,42),dao.totals().first())
            val seq = requireNotNull(dao.last()).sequence
            assertEquals(1,dao.undo(seq))
            assertEquals(0,dao.undo(seq))
            assertTrue(dao.decide(b,Action.TRASH,11))
            val key = requireNotNull(dao.last()).sequence
            assertEquals(1,dao.reserve(listOf(key),"request"))
            assertEquals(0,dao.undo(key))
            assertEquals(0,dao.finish("unknown",Action.DELETED))
            assertEquals(1,dao.finish("request",Action.TRASH))
            assertEquals(1,dao.reserve(listOf(key),"retry"))
            assertEquals(1,dao.finish("retry",Action.DELETED))
            assertEquals(0,dao.finish("retry",Action.DELETED))
            assertEquals(Totals(1,0,1,0,42,0),dao.totals().first())
            dao.reset()
            assertEquals(Totals(),dao.totals().first())
        } finally {
            db.close()
            context.deleteDatabase("review-test.db")
        }
        Unit
    }
}
