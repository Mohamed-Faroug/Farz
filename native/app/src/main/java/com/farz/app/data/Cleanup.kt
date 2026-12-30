package com.farz.app.data

import android.Manifest
import android.app.RecoverableSecurityException
import android.content.Context
import android.content.IntentSender
import android.content.pm.PackageManager
import androidx.core.net.toUri
import android.os.Build.VERSION.SDK_INT
import android.provider.MediaStore
import androidx.room.withTransaction
import com.farz.app.domain.Action
import com.farz.app.domain.Operation
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import javax.inject.Inject

sealed interface Step {
    data class Consent(val sender: IntentSender, val completed: Int = 0, val freed: Long = 0) : Step
    data object LegacyPermission : Step
    data class Done(val count: Int, val bytes: Long) : Step
    data object Cancelled : Step
}

class Cleanup @Inject constructor(
    @ApplicationContext private val context: Context,
    private val library: Library, private val db: FarzDb
) {
    private val ledger = db.ledger()
    private val resolver = context.contentResolver

    suspend fun begin(rows: List<Decision>, operation: Operation, token: String): Step = withContext(Dispatchers.IO) {
        require(rows.isNotEmpty() && operation != Operation.RESTORE)
        require(library.verify(rows.map { it.asset }).size == rows.size)
        db.withTransaction {
            check(ledger.reserve(rows.map { it.sequence }, token) == rows.size)
        }
        if (SDK_INT >= 30) {
            val uris = rows.map { it.asset.uri.toUri() }
            val request = if (operation == Operation.MOVE) MediaStore.createTrashRequest(resolver, uris, true)
                else MediaStore.createDeleteRequest(resolver, uris)
            Step.Consent(request.intentSender)
        } else {
            check(operation == Operation.DELETE)
            legacy(token, 0, 0)
        }
    }

    suspend fun restore(asset: Asset) = withContext(Dispatchers.IO) {
        if (SDK_INT < 30) error("Device trash requires Android 11")
        check(asset.id in library.verify(listOf(asset), true))
        Step.Consent(MediaStore.createTrashRequest(resolver, listOf(asset.uri.toUri()), false).intentSender)
    }

    suspend fun result(token: String, operation: Operation, approved: Boolean, uri: String?,
                       count: Int, bytes: Long): Step = withContext(Dispatchers.IO) {
        require(token.isNotBlank())
        when {
            !approved -> {
                ledger.finish(token, Action.TRASH)
                if (count > 0) Step.Done(count, bytes) else Step.Cancelled
            }
            operation == Operation.RESTORE -> {
                ledger.restored(requireNotNull(uri))
                Step.Done(1, 0)
            }
            SDK_INT >= 30 -> db.withTransaction {
                val rows = ledger.reserved(token)
                check(rows.isNotEmpty())
                val delete = operation == Operation.DELETE
                check(ledger.finish(token, if (delete) Action.DELETED else Action.MOVED) == rows.size)
                Step.Done(rows.size, if (delete) rows.sumOf { it.asset.bytes } else 0)
            }
            else -> legacy(token, count, bytes)
        }
    }

    // Android 10 grants write access to one URI. Retry the actual delete after consent.
    private suspend fun legacy(token: String, count: Int, bytes: Long): Step {
        if (SDK_INT <= 28 && context.checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE)
            != PackageManager.PERMISSION_GRANTED) return Step.LegacyPermission
        var completed = count
        var freed = bytes
        for (row in ledger.reserved(token)) {
            val item = row.asset
            check(item.id in library.verify(listOf(item)))
            val removed = try {
                resolver.delete(item.uri.toUri(), null, null)
            } catch (e: SecurityException) {
                if (SDK_INT == 29 && e is RecoverableSecurityException) {
                    return Step.Consent(e.userAction.actionIntent.intentSender, completed, freed)
                }
                throw e
            }
            check(removed == 1)
            check(ledger.completeOne(row.sequence, token) == 1)
            completed++
            freed += item.bytes
        }
        return Step.Done(completed, freed)
    }
}
