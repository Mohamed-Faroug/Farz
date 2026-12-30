package com.farz.app

import android.content.Intent
import android.net.Uri
import android.os.Build.VERSION.SDK_INT
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.*
import androidx.compose.ui.text.font.*
import androidx.compose.ui.unit.*
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import coil3.compose.AsyncImage
import com.farz.app.core.*
import com.farz.app.data.*
import com.farz.app.domain.*
import java.time.LocalDate
import kotlinx.coroutines.*

import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import java.text.DateFormat
import java.util.Date
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.selected

@Composable
fun Confirmation(title: String, message: String, dismiss: () -> Unit, accept: () -> Unit) {
    AlertDialog(onDismissRequest = dismiss, title = { Text(title) }, text = { Text(message) },
        confirmButton = { Button(accept,shape = SmallCurve) { Text(tr("Confirm","تأكيد")) } },
        dismissButton = { TextButton(dismiss) { Text(tr("Cancel","إلغاء")) } })
}

@Composable
fun Trash(vm: ReviewModel, stats: Totals, settings: () -> Unit) {
    val rows by vm.queue.collectAsStateWithLifecycle()
    var selected by remember { mutableStateOf(emptySet<Long>()) }
    var confirm by remember { mutableStateOf<Operation?>(null) }
    var retry by remember { mutableIntStateOf(0) }
    LaunchedEffect(rows, vm.access, vm.revision, retry) { vm.checkQueue(rows) }
    val valid = rows.filter { it.ticket.isEmpty() && it.asset.id in vm.verified }
    val chosen = valid.filter { it.sequence in selected }
    if (rows.isEmpty()) {
        Center {
            Glyph(R.drawable.ic_trash_2,size = 54,tint = MaterialTheme.colorScheme.primary)
            Text(tr("Trash is empty","السلة فارغة"), style = MaterialTheme.typography.headlineSmall)
        }
        return
    }
    confirm?.let { op ->
        Confirmation(if (op == Operation.DELETE) tr("Delete permanently?","حذف نهائي؟") else tr("Move to device trash?","نقل إلى سلة الجهاز؟"),
            tr("Selected files · ${chosen.size}", "الملفات المحددة · ${chosen.size}") + " · " + sizeText(chosen.sumOf { it.asset.bytes }) +
                if (op == Operation.DELETE) tr("\nThis cannot be undone.","\nلا يمكن التراجع.") else "",
            { confirm = null }) {
            if (chosen.isNotEmpty() && chosen.size == selected.size) vm.submit(chosen, op)
            confirm = null
            selected = emptySet()
        }
    }
    Column(Modifier.fillMaxSize()) {
        Surface(shape = SmallCurve, color = MaterialTheme.colorScheme.secondaryContainer,
            contentColor = MaterialTheme.colorScheme.onSecondaryContainer) {
            Row(Modifier.fillMaxWidth().padding(14.dp),verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Glyph(R.drawable.ic_trash_2)
                val count = chosen.size
                Text(if (count == 0) tr("${stats.pending} pending","ملفات معلّقة: ${stats.pending}")
                    else tr("$count selected","المحدد: $count"),Modifier.weight(1f))
                Text(sizeText(if (count == 0) stats.bytes else chosen.sumOf { it.asset.bytes }),
                    style = MaterialTheme.typography.titleMedium)
            }
        }
        if (vm.access == Access.NONE) TextButton(settings) { Text(tr("Manage access","إدارة الإذن")) }
        if (!vm.working && rows.any { it.ticket.isNotEmpty() }) Text(tr("Unconfirmed operation. Check the device before removing unavailable entries.",
            "عملية غير مؤكدة. تحقق من الجهاز قبل إزالة الملفات غير المتاحة."))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            TextButton({ selected = if (chosen.size == valid.size) emptySet() else valid.map { it.sequence }.toSet() },
                enabled = valid.isNotEmpty() && !vm.working) {
                Text(if (chosen.isNotEmpty() && chosen.size == valid.size) tr("Clear","إلغاء التحديد") else tr("Select all","تحديد الكل"))
            }
            TextButton({ retry++ }) { Text(tr("Check again","إعادة التحقق")) }
        }
        LazyVerticalGrid(GridCells.Adaptive(94.dp), Modifier.weight(1f),
            horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(rows, key = { it.sequence }) { row ->
                val ok = row.asset.id in vm.verified && row.ticket.isEmpty()
                val checked = row.sequence in selected
                Box(Modifier.fillMaxWidth().aspectRatio(1f).clip(RoundedCornerShape(12.dp))
                    .background(MaterialTheme.colorScheme.surface).semantics { this.selected = checked }
                    .clickable(enabled = ok && !vm.working) {
                        selected = if (checked) selected - row.sequence else selected + row.sequence
                    }) {
                    if (ok) {
                        AsyncImage(row.asset.uri,row.asset.name,Modifier.fillMaxSize(),contentScale = ContentScale.Crop)
                        Box(Modifier.align(Alignment.TopStart).padding(8.dp).size(24.dp)
                            .background(if (checked) Forest else Color(0x99000000),androidx.compose.foundation.shape.CircleShape)
                            .border(2.dp,Color.White,androidx.compose.foundation.shape.CircleShape),
                            contentAlignment = Alignment.Center) {
                            if (checked) Glyph(R.drawable.ic_check,size = 16,tint = Color.White)
                        }
                    } else Text(tr("Unavailable","غير متاح"),Modifier.align(Alignment.BottomCenter)
                        .fillMaxWidth().background(Brick).padding(4.dp),style = MaterialTheme.typography.bodySmall,color = Color.White)
                    IconButton({ vm.undo(row); selected = selected - row.sequence },
                        Modifier.align(Alignment.TopEnd).padding(5.dp).size(48.dp)
                            .background(Color(0x99000000),RoundedCornerShape(14.dp)),enabled = !vm.working) {
                        Glyph(R.drawable.ic_undo_2,tr("Restore","استعادة"),tint = Color.White)
                    }
                }
            }
        }
        if (vm.working) LinearProgressIndicator(Modifier.fillMaxWidth())
        val enabled = chosen.isNotEmpty() && chosen.size == selected.size && !vm.working
        Column(Modifier.padding(vertical = 12.dp),verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (SDK_INT >= 30) Action(tr("Move to device trash","نقل إلى سلة الجهاز"),Forest,enabled) {
                confirm = Operation.MOVE
            }
            Action(tr("Delete selected","حذف المحدد") + " · ${chosen.size}",Brick,enabled) { confirm = Operation.DELETE }
        }
    }
}

@Composable
fun DeviceBin(vm: ReviewModel) {
    var confirm by remember { mutableStateOf<Asset?>(null) }
    var after by remember(vm.revision) { mutableLongStateOf(Long.MAX_VALUE) }
    var page by remember(after, vm.revision) { mutableStateOf<List<Asset>?>(null) }
    var error by remember { mutableStateOf(false) }
    var retry by remember { mutableIntStateOf(0) }
    LaunchedEffect(vm.revision, after, retry) {
        error = false
        try { page = vm.bin(after) }
        catch (e: CancellationException) { throw e }
        catch (_: Exception) { error = true }
    }
    confirm?.let { item ->
        Confirmation(tr("Restore file?","استعادة الملف؟"),item.name,{ confirm = null }) {
            confirm = null
            vm.submit(emptyList(), Operation.RESTORE, item)
        }
    }
    val rows = page
    when {
        error -> Center { Button({ retry++ }) { Text(tr("Retry","أعد المحاولة")) } }
        rows == null -> Center { CircularProgressIndicator() }
        else -> key(after) {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp),contentPadding = PaddingValues(bottom = 24.dp)) {
                if (after != Long.MAX_VALUE) item { TextButton({ after = Long.MAX_VALUE }) { Text(tr("First page","الصفحة الأولى")) } }
                if (rows.isEmpty()) item { Text(tr("No files available","لا توجد ملفات متاحة")) }
                items(rows, key = { it.uri }) { item ->
                    Surface(Modifier.fillMaxWidth(),shape = SmallCurve) {
                        Column(Modifier.padding(16.dp),verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(item.name)
                            if (item.expires > 0) Text(tr("Expires ","تنتهي المهلة في ") + DateFormat.getDateInstance().format(Date(item.expires)),
                                color = MaterialTheme.colorScheme.onSurfaceVariant,style = MaterialTheme.typography.bodyMedium)
                            TextButton({ confirm = item },enabled = !vm.working) { Text(tr("Restore","استعادة")) }
                        }
                    }
                }
                if (rows.size == 400) item { Button({ after = rows.last().id }) { Text(tr("Next page","الصفحة التالية")) } }
            }
        }
    }
}
