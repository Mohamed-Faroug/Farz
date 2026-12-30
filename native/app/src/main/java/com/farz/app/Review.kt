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
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.zIndex
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.StrokeJoin
import kotlin.math.abs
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
            val total = deck.progress.total
            val done = (deck.progress.done + index).coerceAtMost(total)
            val left = total - done
            val progress by animateFloatAsState(done.toFloat() / total.coerceAtLeast(1), label = "Review progress")
            Row(Modifier.fillMaxWidth().padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                BackButton(back)
                Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                    val date = current?.let {
                        LocalDate.parse(it.day).format(DateTimeFormatter.ofPattern("d MMMM yyyy",
                            Locale.forLanguageTag(tr("en","ar"))))
                    }
                    Text(date ?: vm.title, style = MaterialTheme.typography.titleMedium, maxLines = 1,
                        overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
                    Text(tr(if (left == 1) "1 swipe left" else "$left swipes left","المتبقي $left"),
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Box(Modifier.size(48.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(progress = { progress }, modifier = Modifier.size(42.dp),
                        strokeWidth = 4.dp, trackColor = MaterialTheme.colorScheme.onSurface.copy(alpha = .2f))
                    Text("$done", fontSize = if (done > 999) 10.sp else 14.sp, fontWeight = FontWeight.Bold)
                }
            }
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
private fun RoundAction(icon: Int,label: String,color: Color,enabled: Boolean,size: Int = 24, emphasis: Float = 0f, click: () -> Unit) {
    Surface(onClick = click,modifier = Modifier.size(if (size == 32) 56.dp else 48.dp)
        .graphicsLayer {
            scaleX = 1f + emphasis * .13f
            scaleY = scaleX
            translationY = -5.dp.toPx() * emphasis
        }, enabled = enabled, shadowElevation = 3.dp,
        color = if (enabled) color else color.copy(alpha = .35f),shape = androidx.compose.foundation.shape.CircleShape,
        contentColor = (if (size == 32) Color(0xFF15221A) else MaterialTheme.colorScheme.onSurface).copy(alpha = if (enabled) 1f else .45f)) {
        Box(contentAlignment = Alignment.Center) { Glyph(icon,label,size) }
    }
}

@Composable
private fun ReviewBar(count: Int, enabled: Boolean, hasItem: Boolean, canTrash: Boolean,
                      trash: () -> Unit, undo: () -> Unit, share: () -> Unit, discard: () -> Unit, keep: () -> Unit, intent: Float = 0f) {
    val utility = MaterialTheme.colorScheme.surface
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        val base = MaterialTheme.colorScheme.background
        Row(Modifier.fillMaxWidth().background(Brush.verticalGradient(
            listOf(base.copy(alpha = 0f), base.copy(alpha = .74f), base)))
            .padding(vertical = 12.dp).horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.SpaceEvenly,verticalAlignment = Alignment.CenterVertically) {
            Box {
                RoundAction(R.drawable.ic_trash_2,tr("Trash","السلة") + " · $count",utility,enabled,click = trash)
                if (count > 0) Surface(Modifier.align(Alignment.TopEnd).offset(x = 4.dp,y = (-4).dp),
                    color = Color(0xFF9C4234),shape = SmallCurve,contentColor = Color.White) {
                    Text("$count",Modifier.padding(horizontal = 5.dp),fontSize = 11.sp,lineHeight = 18.sp)
                }
            }
            RoundAction(R.drawable.ic_x,tr("Queue for deletion","إضافة إلى السلة"),DeleteAccent,enabled && canTrash,32,(-intent).coerceAtLeast(0f),discard)
            RoundAction(R.drawable.ic_share_2,tr("Share","مشاركة"),utility,enabled && hasItem,click = share)
            RoundAction(R.drawable.ic_thumbs_up,tr("Keep","احتفظ"),KeepAccent,enabled && hasItem,32,click = keep)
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
    var offset by remember { mutableStateOf(Offset.Zero) }
    var settling by remember { mutableStateOf(false) }
    var dispatched by remember { mutableStateOf(false) }
    var unreadable by remember { mutableStateOf(false) }
    val latest by rememberUpdatedState(commit)
    BoxWithConstraints(Modifier.fillMaxSize().clipToBounds()) {
        val width = constraints.maxWidth.toFloat().coerceAtLeast(1f)
        val height = constraints.maxHeight.toFloat().coerceAtLeast(1f)
        fun finish(request: Action?, speed: Offset = Offset.Zero) {
            if (!enabled || settling) return
            val action = request.takeUnless { unreadable && it == Action.TRASH }
            settling = true
            scope.launch {
                val start = offset
                if (action == null) {
                    animate(typeConverter = Offset.VectorConverter, initialValue = start,
                        targetValue = Offset.Zero, initialVelocity = speed * .24f,
                        animationSpec = spring(dampingRatio = .82f, stiffness = 360f)) { value, _ ->
                        offset = value
                    }
                } else {
                    val direction = if (action == Action.KEEP) 1f else -1f
                    val endX = direction * (width + height * .24f)
                    val endY = start.y + (speed.y * .12f + start.y * .2f).coerceIn(-height * .3f, height * .3f)
                    val duration = (270f - abs(speed.x) / density * .04f).coerceIn(155f,270f).toInt()
                    animate(0f, 1f, animationSpec = tween(duration, easing = CubicBezierEasing(.23f,.12f,.52f,1f))) { t, _ ->
                        offset = Offset(start.x + (endX - start.x) * t,
                            start.y + (endY - start.y) * t - 12f * density * 4f * t * (1f - t))
                    }
                    haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                    dispatched = true
                    latest(action)
                }
                offset = Offset.Zero
                settling = false
            }
        }
        val onRelease by rememberUpdatedState<(Offset, Boolean) -> Unit> { speed, cancelled ->
            val action = if (cancelled) null else swipe(offset.x / density, speed.x / density, offset.y / density)
            finish(action, speed)
        }
        Column(Modifier.fillMaxSize()) {
            val awaitingDecision = dispatched && !enabled
            val x = offset.x
            val y = offset.y
            val lift = (offset.getDistance() / (68f * density)).coerceAtMost(1f)
            val strength = ((abs(x) - abs(y) * .72f).coerceAtLeast(0f) / (82f * density)).coerceAtMost(1f)
            val reveal = if (awaitingDecision) 1f else (offset.getDistance() / width).coerceAtMost(1f)
            val keep = x > 0f
            val tint = if (keep) KeepAccent else DeleteAccent
            val rim = Color(0xFF4A4D41)
            // Keep touch coordinates in the stationary deck while the front card moves.
            Box(Modifier.weight(1f).fillMaxWidth().padding(horizontal = 6.dp, vertical = 9.dp)
                .pointerInput(enabled, settling, density) {
                    if (!enabled || settling) return@pointerInput
                    val tracker = VelocityTracker()
                    detectDragGestures(
                        onDragStart = { tracker.resetTracking() },
                        onDragCancel = { onRelease(Offset.Zero, true) },
                        onDragEnd = {
                            val v = tracker.calculateVelocity()
                            onRelease(Offset(v.x, v.y), false)
                        },
                        onDrag = { change, delta ->
                            change.consume()
                            tracker.addPosition(change.uptimeMillis, change.position)
                            offset += delta
                        }
                    )
                }) {
                if (next != null) {
                    Box(Modifier.fillMaxSize().rotate(2.1f).border(3.dp,rim,Curve))
                    AsyncImage(next.uri, null, Modifier.fillMaxSize().graphicsLayer {
                        rotationZ = if (awaitingDecision) 0f else -2.3f * (1f - reveal)
                        scaleX = .96f + .04f * reveal
                        scaleY = scaleX
                    }.clip(Curve).background(Color.Black).border(3.dp,rim,Curve),
                        contentScale = next.reviewScale())
                }
                Box(Modifier.fillMaxSize().graphicsLayer {
                    alpha = if (awaitingDecision) 0f else 1f
                    translationX = x
                    translationY = y
                    rotationZ = (x / width * 27f).coerceIn(-18f,18f)
                    rotationX = (-y / height * 16f).coerceIn(-7f,7f)
                    cameraDistance = 22f * density
                    scaleX = 1f + .016f * lift
                    scaleY = scaleX
                    shape = Curve
                    shadowElevation = (3f + 12f * lift) * density
                }.clip(Curve).background(Color(0xFF171918))
                    .border(3.dp, androidx.compose.ui.graphics.lerp(rim,tint,strength), Curve)
                    .padding(3.dp).clip(RoundedCornerShape(17.dp)),
                    contentAlignment = Alignment.Center) {
                    if (item.video) {
                        if (enabled) VideoPreview(item.uri, item.name, muted, toggleSound, verifyVideo) {
                            unreadable = it
                        }
                    } else {
                        AsyncImage(item.uri, item.name, Modifier.fillMaxSize(), contentScale = item.reviewScale(),
                            onError = { unreadable = true })
                        if (unreadable) Text(tr("Preview unavailable","المعاينة غير متاحة"), color = Color.White)
                    }
                    if (strength > 0f) {
                        Box(Modifier.fillMaxSize().background(tint.copy(alpha = .39f * strength)))
                    }
                }
                if (strength > 0f && !awaitingDecision) {
                    val label = if (keep) tr("Keep","احتفظ") else tr("Delete","حذف")
                    val ink = if (keep) Color(0xFF00AC74) else Color(0xFFEF351E)
                    val style = androidx.compose.ui.text.TextStyle(
                        fontSize = (width / density * .175f).coerceIn(38f,72f).sp, fontWeight = FontWeight.Black)
                    val atStart = keep == (LocalLayoutDirection.current == LayoutDirection.Ltr)
                    Box(Modifier.align(if (atStart) Alignment.TopStart else Alignment.TopEnd)
                        .fillMaxHeight(.5f).padding(horizontal = 10.dp).graphicsLayer {
                            alpha = minOf(strength * 1.8f, 1f, (1f - reveal) * 3f)
                            rotationZ = if (keep) -9f else 9f
                            scaleX = .8f + .2f * strength
                            scaleY = scaleX
                        }, contentAlignment = Alignment.Center) {
                        Text(label, color = Color.White, style = style.copy(drawStyle = Stroke(
                            width = 8f * density, join = StrokeJoin.Round)), modifier = Modifier.clearAndSetSemantics {})
                        Text(label, color = ink, style = style)
                    }
                }
            }
            Box(Modifier.zIndex(1f)) {
                val interactive = enabled && !settling && offset == Offset.Zero
                ReviewBar(count,enabled,true,!unreadable,
                    { if (interactive) trash() },{ if (interactive) undo() },{ if (interactive) share() },
                    { if (interactive) finish(Action.TRASH) },{ if (interactive) finish(Action.KEEP) },
                    if (keep) strength else -strength)
            }
        }
    }
}

private val KeepAccent = Color(0xFF35DB96)
private val DeleteAccent = Color(0xFFFF9161)

private fun Asset.reviewScale() =
    if (height > width && !screenshot) ContentScale.Crop else ContentScale.Fit
