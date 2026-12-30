package com.farz.app.data

import androidx.paging.PagingSource
import androidx.room.*
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase
import androidx.sqlite.db.SupportSQLiteQuery
import com.farz.app.domain.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "Asset", primaryKeys = ["id"], indices = [Index("bucket"), Index("taken"), Index("day")])
data class IndexedAsset(@Embedded val asset: Asset)

data class Asset(
    val id: Long, val uri: String, val name: String, val video: Boolean,
    val bytes: Long, val modified: Long, val taken: Long, val width: Int, val height: Int,
    val bucket: String, val album: String, val day: String, val screenshot: Boolean,
    val expires: Long = 0
) {
    fun matches(other: Asset?) = modified > 0 && other == this
}

@Entity(indices = [Index(value = ["uri"], unique = true), Index("action")])
data class Decision(
    @Embedded val asset: Asset, val action: Action,
    @PrimaryKey(autoGenerate = true) val sequence: Long = 0,
    @ColumnInfo(defaultValue = "''") val ticket: String = ""
)

@Entity
data class ActiveDay(@PrimaryKey val epoch: Long)

data class Collection(val key: String, val label: String, val count: Int, val reviewed: Int, val cover: String)
data class Progress(val total: Int, val done: Int)
data class RandomPool(
    val total: Int, val videos: Int, val screenshots: Int,
    val cover: String?, val videoCover: String?, val screenshotCover: String?
)

@Dao
abstract class Ledger {
    @Insert(entity = IndexedAsset::class, onConflict = OnConflictStrategy.REPLACE)
    abstract suspend fun add(rows: List<Asset>)

    @Query("DELETE FROM Asset")
    abstract suspend fun clearIndex()

    @RawQuery(observedEntities = [IndexedAsset::class])
    abstract fun pages(query: SupportSQLiteQuery): PagingSource<Int, Asset>

    @RawQuery abstract suspend fun progress(query: SupportSQLiteQuery): Progress
    @Query("SELECT * FROM (SELECT * FROM Asset ORDER BY taken DESC,id DESC LIMIT 96) WHERE uri NOT IN (SELECT uri FROM Decision) ORDER BY screenshot DESC,taken DESC,id DESC LIMIT 20")
    abstract fun suggestions(): Flow<List<Asset>>

    @RawQuery abstract suspend fun sample(query: SupportSQLiteQuery): List<Long>
    @Query("SELECT * FROM Asset ORDER BY taken DESC,id DESC LIMIT 96")
    abstract fun previews(): Flow<List<Asset>>

    @Query("""SELECT COUNT(*) AS total, COUNT(CASE WHEN video = 1 THEN 1 END) AS videos,
        COUNT(CASE WHEN screenshot = 1 THEN 1 END) AS screenshots, MAX(uri) AS cover,
        MAX(CASE WHEN video = 1 THEN uri END) AS videoCover,
        MAX(CASE WHEN screenshot = 1 THEN uri END) AS screenshotCover
        FROM Asset WHERE uri NOT IN (SELECT uri FROM Decision)""")
    abstract fun randomPool(): Flow<RandomPool>

    @Query("SELECT a.bucket AS `key`, a.album AS label, COUNT(*) AS count, COUNT(d.uri) AS reviewed, MAX(a.uri) AS cover FROM Asset a LEFT JOIN Decision d ON a.uri=d.uri GROUP BY a.bucket ORDER BY count DESC")
    abstract fun albums(): Flow<List<Collection>>

    @Query("SELECT substr(a.day,1,7) AS `key`, substr(a.day,1,7) AS label, COUNT(*) AS count, COUNT(d.uri) AS reviewed, MAX(a.uri) AS cover FROM Asset a LEFT JOIN Decision d ON a.uri=d.uri GROUP BY substr(a.day,1,7) ORDER BY label DESC")
    abstract fun months(): Flow<List<Collection>>

    @Query("SELECT * FROM Decision WHERE action='TRASH' ORDER BY sequence DESC")
    abstract fun queue(): Flow<List<Decision>>

    @Query("SELECT COALESCE(SUM(action='KEEP'),0) AS kept, COALESCE(SUM(action='TRASH'),0) AS pending, COALESCE(SUM(action='DELETED'),0) AS deleted, COALESCE(SUM(action='MOVED'),0) AS moved, COALESCE(SUM(CASE WHEN action='DELETED' THEN bytes ELSE 0 END),0) AS freed, COALESCE(SUM(CASE WHEN action='TRASH' THEN bytes ELSE 0 END),0) AS bytes FROM Decision")
    abstract fun totals(): Flow<Totals>

    @Query("SELECT epoch FROM ActiveDay ORDER BY epoch")
    abstract fun days(): Flow<List<Long>>

    @Query("SELECT COALESCE(MAX(sequence),0) FROM Decision")
    abstract suspend fun baseline(): Long

    @Query("SELECT * FROM Decision WHERE action IN ('KEEP','TRASH') ORDER BY sequence DESC LIMIT 1")
    abstract suspend fun last(): Decision?

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    abstract suspend fun insert(row: Decision): Long

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    abstract suspend fun record(day: ActiveDay)

    @Query("SELECT COUNT(*) FROM Decision WHERE action='TRASH'")
    abstract suspend fun pending(): Int

    @Transaction
    open suspend fun decide(asset: Asset, action: Action, day: Long): Boolean {
        require(action == Action.KEEP || action == Action.TRASH)
        if (action == Action.TRASH && pending() >= 500) return false
        if (insert(Decision(asset, action)) == -1L) return false
        record(ActiveDay(day))
        return true
    }

    @Query("DELETE FROM Decision WHERE sequence=:sequence AND action IN ('KEEP','TRASH') AND ticket=''")
    abstract suspend fun undo(sequence: Long): Int

    @Query("UPDATE Decision SET ticket=:token WHERE sequence IN (:keys) AND action='TRASH' AND ticket=''")
    abstract suspend fun reserve(keys: List<Long>, token: String): Int

    @Query("SELECT * FROM Decision WHERE ticket=:token")
    abstract suspend fun reserved(token: String): List<Decision>

    @Query("UPDATE Decision SET action=:result, ticket='' WHERE ticket=:token AND ticket!=''")
    abstract suspend fun finish(token: String, result: Action): Int

    @Query("UPDATE Decision SET action='DELETED', ticket='' WHERE sequence=:sequence AND ticket=:token")
    abstract suspend fun completeOne(sequence: Long, token: String): Int

    @Query("UPDATE Decision SET ticket='' WHERE sequence=:sequence")
    abstract suspend fun release(sequence: Long)

    @Query("DELETE FROM Decision WHERE uri=:uri AND action='MOVED'")
    abstract suspend fun restored(uri: String)

    @Query("DELETE FROM Decision")
    abstract suspend fun clearDecisions()

    @Query("DELETE FROM ActiveDay")
    abstract suspend fun clearDays()

    @Transaction
    open suspend fun reset() {
        clearDecisions()
        clearDays()
    }
}

@Database(entities = [IndexedAsset::class, Decision::class, ActiveDay::class], version = 2)
abstract class FarzDb : RoomDatabase() {
    abstract fun ledger(): Ledger

    companion object {
        val addTickets = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE Decision ADD COLUMN ticket TEXT NOT NULL DEFAULT ''")
            }
        }
    }
}
