package com.farz.app

import android.graphics.SurfaceTexture
import android.media.MediaPlayer
import android.view.Surface
import android.view.TextureView
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.net.toUri
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.currentStateAsState
import coil3.compose.AsyncImage
import kotlinx.coroutines.delay

private fun videoTime(ms: Int): String {
    val seconds = ms / 1000
    return "${seconds / 60}:${(seconds % 60).toString().padStart(2, '0')}"
}

@Composable
fun VideoPreview(uri: String, name: String, muted: Boolean, toggleSound: () -> Unit,
                 verify: suspend () -> Boolean, unavailable: (Boolean) -> Unit) {
    val state by LocalLifecycleOwner.current.lifecycle.currentStateAsState()
    var position by remember { mutableIntStateOf(0) }
    var paused by remember { mutableStateOf(false) }
    var expanded by remember { mutableStateOf(false) }
    if (state != Lifecycle.State.RESUMED) return
    var verified by remember { mutableStateOf<Boolean?>(null) }
    var failed by remember { mutableStateOf(false) }
    LaunchedEffect(uri) {
        val valid = verify()
        verified = valid
        unavailable(!valid)
    }
    if (verified != false) AsyncImage(uri, name, Modifier.fillMaxSize())
    if (failed || verified == false) {
        Text(tr("Video unavailable", "الفيديو غير متاح"),
            Modifier.background(Color.Black.copy(alpha = .8f), SmallCurve).padding(12.dp), color = Color.White)
        return
    }
    if (verified != true) return
    val content: @Composable () -> Unit = {
        VideoSurface(uri, muted, toggleSound, paused, { paused = !paused }, expanded, { expanded = !expanded },
            position, { position = it }, { failed = true })
    }
    if (expanded) {
        Dialog(onDismissRequest = { expanded = false }, properties = DialogProperties(usePlatformDefaultWidth = false)) {
            Box(Modifier.fillMaxSize().background(Color.Black).safeDrawingPadding()) { content() }
        }
    } else content()
}

// TextureView follows the card's rounded clip, translation and rotation during swipes.
@Composable
private fun VideoSurface(uri: String, muted: Boolean, toggleSound: () -> Unit, paused: Boolean,
                         togglePause: () -> Unit, expanded: Boolean, expand: () -> Unit,
                         position: Int, progress: (Int) -> Unit, fail: () -> Unit) {
    val context = LocalContext.current
    var texture by remember { mutableStateOf<SurfaceTexture?>(null) }
    var ready by remember { mutableStateOf<MediaPlayer?>(null) }
    var ratio by remember { mutableFloatStateOf(1f) }
    var duration by remember { mutableIntStateOf(0) }
    val target = texture
    if (target != null) {
        DisposableEffect(target) {
            val surface = Surface(target)
            val player = MediaPlayer()
            var active = true
            fun error() {
                if (active) {
                    ready = null
                    fail()
                }
            }
            try {
                player.setSurface(surface)
                player.setOnErrorListener { _, _, _ -> error(); true }
                player.setOnPreparedListener {
                    if (active) {
                        if (it.videoWidth > 0 && it.videoHeight > 0) ratio = it.videoWidth.toFloat() / it.videoHeight
                        duration = it.duration.coerceAtLeast(1)
                        it.isLooping = true
                        if (position > 0 || paused) it.seekTo(position)
                        ready = it
                    }
                }
                player.setDataSource(context, uri.toUri())
                player.prepareAsync()
            } catch (_: Exception) { error() }
            onDispose {
                active = false
                ready = null
                player.release()
                surface.release()
            }
        }
    }
    val video = ready
    LaunchedEffect(video, paused, muted) {
        if (video == null) return@LaunchedEffect
        val volume = if (muted) 0f else 1f
        video.setVolume(volume, volume)
        if (paused) {
            if (video.isPlaying) video.pause()
        } else {
            video.start()
            while (true) {
                delay(250)
                if (ready === video) progress(video.currentPosition)
            }
        }
    }
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        if (video != null) Box(Modifier.fillMaxSize().background(Color.Black))
        AndroidView(
            modifier = Modifier.aspectRatio(ratio),
            factory = { ctx ->
                TextureView(ctx).apply {
                    isOpaque = false
                    surfaceTextureListener = object : TextureView.SurfaceTextureListener {
                        override fun onSurfaceTextureAvailable(t: SurfaceTexture, w: Int, h: Int) { texture = t }
                        override fun onSurfaceTextureDestroyed(t: SurfaceTexture): Boolean {
                            if (texture === t) texture = null
                            return true
                        }
                        override fun onSurfaceTextureSizeChanged(t: SurfaceTexture, w: Int, h: Int) = Unit
                        override fun onSurfaceTextureUpdated(t: SurfaceTexture) = Unit
                    }
                }
            }
        )
        if (video == null) {
            CircularProgressIndicator()
            return@Box
        }
        VideoTapLayer(paused, togglePause)
        if (!paused) return@Box
        Row(Modifier.align(Alignment.TopEnd).padding(10.dp).background(Color.Black.copy(alpha = .7f), Curve)) {
            VideoSoundButton(muted, toggleSound)
            IconButton(onClick = expand) {
                Glyph(if (expanded) R.drawable.ic_x else R.drawable.ic_expand,
                    if (expanded) tr("Close video", "إغلاق الفيديو") else tr("Full screen", "ملء الشاشة"), tint = Color.White)
            }
        }
        Row(Modifier.align(Alignment.BottomCenter).fillMaxWidth().background(Color.Black.copy(alpha = .72f))
            .padding(horizontal = 14.dp), verticalAlignment = Alignment.CenterVertically) {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                var seeking by remember { mutableStateOf<Int?>(null) }
                val timeline = rememberSliderState(0f, 0, 0f..duration.toFloat())
                LaunchedEffect(position, seeking == null) {
                    if (seeking == null) timeline.value = position.toFloat().coerceIn(0f, duration.toFloat())
                }
                Slider(timeline, modifier = Modifier.weight(1f).padding(horizontal = 8.dp),
                    onValueChange = { timeline.value = it; seeking = it.toInt() },
                    onValueChangeFinished = {
                        seeking?.let { ready?.seekTo(it); progress(it) }
                        seeking = null
                    })
                Text(videoTime(seeking ?: position) + " / " + videoTime(duration),
                    color = Color.White, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

@Composable
fun VideoTapLayer(paused: Boolean, togglePause: () -> Unit) {
    val label = if (paused) tr("Play", "تشغيل") else tr("Pause", "إيقاف مؤقت")
    Box(Modifier.fillMaxSize().clickable(
        interactionSource = null, indication = null, onClickLabel = label, onClick = togglePause
    ), contentAlignment = Alignment.Center) {
        if (paused) {
            Box(Modifier.size(60.dp).background(Color.Black.copy(alpha = .60f), CircleShape),
                contentAlignment = Alignment.Center) {
                Glyph(R.drawable.ic_play_clip, label, 30, Color.White)
            }
        }
    }
}

@Composable
fun VideoSoundButton(muted: Boolean, toggleSound: () -> Unit) {
    IconButton(onClick = toggleSound) {
        Glyph(if (muted) R.drawable.ic_muted else R.drawable.ic_sound,
            if (muted) tr("Unmute", "تشغيل الصوت") else tr("Mute", "كتم الصوت"), tint = Color.White)
    }
}
