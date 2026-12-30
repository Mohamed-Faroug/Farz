package com.farz.app

import android.content.Intent
import androidx.core.net.toUri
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

import androidx.compose.animation.core.*
import androidx.compose.foundation.gestures.*
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.semantics.*
import androidx.paging.LoadState
import androidx.paging.compose.collectAsLazyPagingItems
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun sizeText(bytes: Long) = android.text.format.Formatter.formatFileSize(LocalContext.current, bytes)

@Composable
fun Review(vm: ReviewModel, go: (String) -> Unit, back: () -> Unit) {
    DisposableEffect(Unit) {
        vm.enter()
        onDispose { vm.leave() }
    }
    val deck = vm.deck
    val totals by vm.totals.collectAsStateWithLifecycle()
    if (deck == null) {
        Column {
            BackButton(back)
            Center {
                CircularProgressIndicator()
                TextButton({ vm.load() }) { Text(tr("Retry", "حاول مجددًا")) }
            }
        }
        return
    }
    var muted by remember { mutableStateOf(true) }
    key(deck) {
        val pages = deck.pages.collectAsLazyPagingItems()
        val index = vm.position
        val current = if (index < pages.itemCount) pages[index] else null
        val next = if (index + 1 < pages.itemCount) pages[index + 1] else null
        val context = LocalContext.current
        val enabled = !vm.busy && !vm.working
        val count = totals.pending
        Column(Modifier.fillMaxSize()) {
            Row(Modifier.fillMaxWidth().padding(vertical = 10.dp),verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                BackButton(back)
                Column(Modifier.weight(1f),horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(vm.title.ifBlank { tr("Farz","فرز") },style = MaterialTheme.typography.titleLarge,
                        maxLines = 1,overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                    if (current != null) {
                        val date = LocalDate.parse(current.day).format(DateTimeFormatter.ofPattern("d MMM yyyy",
                            Locale.forLanguageTag(tr("en","ar"))))
                        Text(date,style = MaterialTheme.typography.bodySmall,color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(sizeText(current.bytes),style = MaterialTheme.typography.bodySmall,color = MaterialTheme.colorScheme.primary)
                    }
                }
                Surface(shape = SmallCurve,color = Color(0xFF8DBBFF),contentColor = Color(0xFF171918)) {
                    Text("${deck.progress.done + index} / ${deck.progress.total}",
                        Modifier.padding(horizontal = 12.dp,vertical = 8.dp),style = MaterialTheme.typography.bodySmall)
                }
            }
            val fraction = (deck.progress.done + index).toFloat() / deck.progress.total.coerceAtLeast(1)
            val progress by animateFloatAsState(fraction.coerceIn(0f,1f),label = "Review progress")
            LinearProgressIndicator(progress = { progress },
                modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp).height(4.dp).clip(Curve),
                trackColor = MaterialTheme.colorScheme.surface)
            if (current != null && !pages.loadState.hasError) {
                key(current.uri) {
                    val mediaScope = rememberCoroutineScope()
                    fun shareMedia() {
                        mediaScope.launch {
                            if (!vm.canOpen(current,deck,index)) return@launch
                            val uri = current.uri.toUri()
                            val intent = Intent(Intent.ACTION_SEND).apply {
                                type = if (current.video) "video/*" else "image/*"
                                putExtra(Intent.EXTRA_STREAM,uri)
                                clipData = android.content.ClipData.newRawUri("Farz",uri)
                            }
                            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            context.launchExternal(Intent.createChooser(intent,null))
                        }
                    }
                    SwipeCard(current,next,enabled,count,{ go("trash") },{ vm.undo() },
                        ::shareMedia, muted, { muted = !muted }, { vm.canOpen(current,deck,index) }) {
                        vm.decide(current,it,deck,index)
                    }
                }
            } else {
                Box(Modifier.weight(1f)) {
                    when {
                        pages.loadState.hasError -> Center { Button({ pages.retry() }) { Text(tr("Retry","إعادة المحاولة")) } }
                        pages.loadState.refresh is LoadState.Loading || index < pages.itemCount -> Center { CircularProgressIndicator() }
                        else -> Center {
                            Glyph(if (deck.progress.total == 0) R.drawable.ic_images else R.drawable.ic_check,
                                size = 54,tint = MaterialTheme.colorScheme.primary)
                            Text(if (deck.progress.total == 0) tr("No media in this collection","لا توجد ملفات في هذه المجموعة")
                                else tr("Review complete","اكتمل الفرز"),style = MaterialTheme.typography.titleLarge)
                            Action(tr("Choose a collection","اختيار مجموعة"),Forest) { go("home") }
                            TextButton({ go("albums") }) { Text(tr("Albums","الألبومات")) }
                        }
                    }
                }
                ReviewBar(count,enabled,false,false,{ go("trash") },{ vm.undo() },{},{},{})
            }
        }
    }
}

@Composable
private fun RoundAction(icon: Int,label: String,color: Color,enabled: Boolean,size: Int = 24,click: () -> Unit) {
    Surface(onClick = click,modifier = Modifier.size(48.dp),enabled = enabled,
        color = if (enabled) color else color.copy(alpha = .35f),shape = androidx.compose.foundation.shape.CircleShape,
        contentColor = Color.White.copy(alpha = if (enabled) 1f else .45f),shadowElevation = 3.dp) {
        Box(contentAlignment = Alignment.Center) { Glyph(icon,label,size) }
    }
}

@Composable
private fun ReviewBar(count: Int, enabled: Boolean, hasItem: Boolean, canTrash: Boolean,
                      trash: () -> Unit, undo: () -> Unit, share: () -> Unit, discard: () -> Unit, keep: () -> Unit) {
    val utility = Color(0xFF596E63)
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        Row(Modifier.fillMaxWidth().padding(vertical = 16.dp).horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.SpaceEvenly,verticalAlignment = Alignment.CenterVertically) {
            Box {
                RoundAction(R.drawable.ic_trash_2,tr("Trash","السلة") + " · $count",utility,enabled,click = trash)
                if (count > 0) Surface(Modifier.align(Alignment.TopEnd).offset(x = 4.dp,y = (-4).dp),
                    color = Color(0xFF9C4234),shape = SmallCurve,contentColor = Color.White) {
                    Text("$count",Modifier.padding(horizontal = 5.dp),fontSize = 11.sp,lineHeight = 18.sp)
                }
            }
            RoundAction(R.drawable.ic_x,tr("Queue for deletion","إضافة إلى السلة"),Brick,enabled && canTrash,32,discard)
            RoundAction(R.drawable.ic_share_2,tr("Share","مشاركة"),Color(0xFF786038),enabled && hasItem,click = share)
            RoundAction(R.drawable.ic_thumbs_up,tr("Keep","احتفظ"),Color(0xFF26624F),enabled && hasItem,click = keep)
            RoundAction(R.drawable.ic_undo_2,tr("Undo","تراجع"),utility,enabled,click = undo)
        }
    }
}

@Composable
fun SwipeCard(item: Asset, next: Asset?, enabled: Boolean, count: Int = 0, trash: () -> Unit = {},
              undo: () -> Unit = {}, share: () -> Unit = {}, muted: Boolean = true,
              toggleSound: () -> Unit = {}, verifyVideo: suspend () -> Boolean = { false }, commit: (Action) -> Unit) {
    val density = LocalDensity.current.density
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    var x by remember { mutableFloatStateOf(0f) }
    var settling by remember { mutableStateOf(false) }
    var unreadable by remember { mutableStateOf(false) }
    val latest by rememberUpdatedState(commit)
    BoxWithConstraints(Modifier.fillMaxSize()) {
        val width = constraints.maxWidth.toFloat()
        fun finish(action: Action?) {
            if (!enabled || settling) return
            if (unreadable && action == Action.TRASH) { x = 0f; return }
            settling = true
            scope.launch {
                val end = when (action) {
                    Action.TRASH -> -width * 1.3f
                    Action.KEEP -> width * 1.3f
                    else -> 0f
                }
                animate(x, end, animationSpec = if (action == null) spring(stiffness = 700f) else tween(175)) { v, _ -> x = v }
                if (action != null) {
                    haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                    latest(action)
                }
                x = 0f
                settling = false
            }
        }
        Column(Modifier.fillMaxSize()) {
            Box(Modifier.weight(1f).fillMaxWidth().clip(RoundedCornerShape(28.dp))) {
                if (next != null) AsyncImage(next.uri, null, Modifier.fillMaxSize().graphicsLayer {
                    scaleX = .94f + .06f * (kotlin.math.abs(x) / width).coerceAtMost(1f)
                    scaleY = scaleX
                }.clip(Curve).background(Color.Black), contentScale = ContentScale.Fit)
                Box(Modifier.fillMaxSize().graphicsLayer {
                    translationX = x
                    rotationZ = x / width * 12f
                }.clip(RoundedCornerShape(28.dp)).background(Color(0xFF171918))
                    .border(3.dp,Color(0xFF393D38),RoundedCornerShape(28.dp)).padding(3.dp).clip(Curve)
                    .draggable(rememberDraggableState { x += it }, Orientation.Horizontal,
                        enabled = enabled && !settling, reverseDirection = false,
                        onDragStopped = { speed -> finish(swipe(x / density, speed / density)) }),
                    contentAlignment = Alignment.Center) {
                    if (item.video) {
                        if (enabled) VideoPreview(item.uri, item.name, muted, toggleSound, verifyVideo) {
                            unreadable = it
                        }
                    } else {
                        AsyncImage(item.uri, item.name, Modifier.fillMaxSize(), contentScale = ContentScale.Fit,
                            onError = { unreadable = true })
                        if (unreadable) Text(tr("Preview unavailable","المعاينة غير متاحة"), color = Color.White)
                    }
                    if (x != 0f) {
                        val keep = x > 0
                        Box(Modifier.fillMaxSize().background((if (keep) Color(0xFF29B571) else Color(0xFFD96049))
                            .copy(alpha = .65f * (kotlin.math.abs(x) / (48 * density)).coerceAtMost(1f))),
                            contentAlignment = Alignment.Center) {
                            Text(if (keep) tr("Keep","احتفاظ") else tr("Trash","السلة"),
                                color = Color.White, style = MaterialTheme.typography.headlineSmall)
                        }
                    }
                }
            }
            ReviewBar(count,enabled && !settling,true,!unreadable,trash,undo,share,
                { finish(Action.TRASH) },{ finish(Action.KEEP) })
        }
    }
}
