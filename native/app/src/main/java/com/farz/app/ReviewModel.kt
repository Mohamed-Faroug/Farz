package com.farz.app

import android.content.Context
import androidx.compose.runtime.*
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.paging.cachedIn
import com.farz.app.core.Access
import com.farz.app.data.*
import com.farz.app.domain.*
import dagger.hilt.android.lifecycle.HiltViewModel
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.*
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.*
import java.time.LocalDate
import java.util.UUID
import javax.inject.Inject

@HiltViewModel
class ReviewModel @Inject constructor(
    @ApplicationContext private val context: Context,
    private val state: SavedStateHandle, private val prefs: Preferences,
    private val library: Library, private val ledger: Ledger, private val cleanup: Cleanup
) : ViewModel() {
    val options = prefs.options.stateIn(viewModelScope, SharingStarted.Eagerly, null)
    val totals = ledger.totals().stateIn(viewModelScope, SharingStarted.Eagerly, Totals())
    val queue = ledger.queue().stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())
    val days = ledger.days()
    val albums = ledger.albums()
    val months = ledger.months()
    val previews = ledger.previews()
    val randomPool = ledger.randomPool()
    val suggestions = ledger.suggestions()
    var access by mutableStateOf(Access.NONE)
    var ready by mutableStateOf(false)
    var failed by mutableStateOf(false)
    var notice by mutableStateOf("")
    var busy by mutableStateOf(false)
    var deck by mutableStateOf<Deck?>(null)
    var position by mutableIntStateOf(0)
    var filter by mutableStateOf(Filter())
    var title by mutableStateOf("")
    var verified by mutableStateOf<Set<Long>>(emptySet())
    var revision by mutableIntStateOf(0)
    var working by mutableStateOf(state.get<String>("ticket") != null)
    val requests = Channel<Step>(Channel.BUFFERED)
    private var watch: Job? = null
    private var opening: Job? = null
    private var paging: Job? = null
    private var deckOpen = false
    private var initialized = false
    private fun text(en: String, ar: String) = if (options.value?.arabic == true) ar else en

    private fun task(block: suspend () -> Unit) = viewModelScope.launch {
        try { block() }
        catch (e: CancellationException) { throw e }
        catch (e: Exception) {
            android.util.Log.e("Farz", e.javaClass.simpleName)
            notice = text("Could not complete this action. Check access and retry.", "تعذّر إتمام العملية. تحقق من الإذن وحاول مجددًا.")
        }
    }

    fun save(key: String, value: String?) = task { prefs.save(key, value) }
    fun mark(key: String) = task { prefs.mark(key) }

    fun resume(grant: Access) {
        watch?.cancel()
        if (access != grant || grant != Access.FULL) {
            coil3.SingletonImageLoader.get(context).memoryCache?.clear()
            ready = false
            verified = emptySet()
            deck = null
        }
        access = grant
        if (grant == Access.NONE) {
            task { library.forget() }
            return
        }
        watch = task {
            library.changes().collectLatest {
                if (initialized) delay(250)
                failed = false
                try {
                    val changed = library.refresh(grant == Access.FULL)
                    if (!initialized) {
                        val album = options.filterNotNull().first().album
                        if (!deckOpen && album != null) filter = Filter("album", album)
                        initialized = true
                    }
                    ready = true
                    revision++
                    if (deckOpen && (changed || deck == null)) load()
                } catch (e: CancellationException) { throw e }
                catch (_: Exception) { failed = true }
            }
        }
    }

    fun stop() { watch?.cancel() }

    suspend fun canOpen(item: Asset, expected: Deck, index: Int): Boolean {
        val matches = try {
            withContext(Dispatchers.IO) { item.id in library.verify(listOf(item)) }
        } catch (e: CancellationException) { throw e }
        catch (_: Exception) { false }
        if (expected !== deck || position != index || busy || working) return false
        if (!matches || access == Access.NONE) {
            notice = text("This file changed or is no longer available.", "تغيّر الملف أو لم يعد متاحًا.")
            return false
        }
        return true
    }

    fun open(next: Filter, label: String) {
        filter = next
        title = label
        deck = null
        if (deckOpen) load()
    }

    fun enter() {
        deckOpen = true
        if (ready) load()
    }

    fun leave() {
        deckOpen = false
        opening?.cancel()
        paging?.cancel()
        deck = null
    }

    fun load() {
        opening?.cancel()
        paging?.cancel()
        deck = null
        opening = task {
            val next = library.deck(filter)
            val job = SupervisorJob(viewModelScope.coroutineContext[Job])
            paging = job
            position = 0
            deck = next.copy(pages = next.pages.cachedIn(CoroutineScope(job + Dispatchers.Main.immediate)))
        }
    }

    fun decide(item: Asset, action: Action, expected: Deck, index: Int) {
        if (busy || working || expected !== deck || index != position) return
        busy = true
        task {
            try {
                if (ledger.decide(item, action, LocalDate.now().toEpochDay())) {
                    if (expected === deck) position++ else if (deckOpen) load()
                } else if (totals.value.pending >= 500) {
                    notice = text("Queue full. Review Trash first.", "القائمة ممتلئة. راجع السلة أولاً.")
                } else load()
            } finally { busy = false }
        }
    }

    fun undo(row: Decision? = null) {
        if (working || busy) return
        busy = true
        task {
            try {
                val last = row ?: ledger.last()
                if (last == null) notice = text("Nothing to undo", "لا يوجد ما يمكن التراجع عنه")
                else {
                    if (last.ticket.isNotEmpty()) ledger.release(last.sequence)
                    ledger.undo(last.sequence)
                    if (deckOpen) load()
                }
            } finally { busy = false }
        }
    }

    fun reset() = task {
        if (!working && !busy) {
            ledger.reset()
            open(Filter(), "")
            prefs.save("album", null)
        }
    }

    suspend fun checkQueue(rows: List<Decision>) {
        verified = emptySet()
        if (access == Access.NONE) return
        try {
            verified = withContext(Dispatchers.IO) { library.verify(rows.map { it.asset }) }
            if (!working) rows.filter { it.ticket.isNotEmpty() && it.asset.id in verified }
                .forEach { ledger.release(it.sequence) }
        } catch (e: CancellationException) { throw e }
        catch (_: Exception) { notice = text("Check media access", "تحقق من الإذن") }
    }

    private fun operation(block: suspend () -> Step) = task {
        var waiting = false
        try {
            when (val step = block()) {
                is Step.Done -> {
                    notice = text("Completed · ${step.count}", "اكتمل · ${step.count}") +
                        if (step.bytes > 0) " · " + android.text.format.Formatter.formatFileSize(context, step.bytes) else ""
                    resume(access)
                }
                Step.Cancelled -> notice = text("Cancelled", "أُلغي الطلب")
                else -> {
                    if (step is Step.Consent) {
                        state["completed"] = step.completed
                        state["freed"] = step.freed
                    }
                    requests.send(step)
                    waiting = true
                }
            }
        } finally {
            if (!waiting) {
                state.remove<String>("ticket")
                working = false
                revision++
            }
        }
    }

    fun submit(rows: List<Decision>, op: Operation, restore: Asset? = null) {
        if (working) return
        working = true
        val token = UUID.randomUUID().toString()
        state["ticket"] = token
        state["completed"] = 0
        state["freed"] = 0L
        state["op"] = op.name
        state["uri"] = restore?.uri
        operation {
            if (restore != null) cleanup.restore(restore)
            else cleanup.begin(rows, op, token)
        }
    }

    fun result(ok: Boolean) {
        val token = state.get<String>("ticket") ?: return
        operation {
            cleanup.result(token, Operation.valueOf(requireNotNull(state["op"])), ok, state["uri"],
                state["completed"] ?: 0, state["freed"] ?: 0L)
        }
    }

    suspend fun bin(after: Long) = withContext(Dispatchers.IO) { library.devicePage(after) }
    suspend fun sample(kind: String, size: Int) =
        Filter("sample", ids = library.draw(Filter(kind), size))

    suspend fun scan(similar: Boolean, progress: (Int, Int) -> Unit): Matches = withContext(Dispatchers.IO) {
        if (similar && android.os.Build.VERSION.SDK_INT >= 29)
            recentSimilarPhotos(context.contentResolver) { ensureActive() }
        else scanDuplicates(context, { ensureActive() }, progress)
    }
}
