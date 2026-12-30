package com.farz.app

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.*
import androidx.compose.ui.geometry.*
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.*
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil3.compose.AsyncImage
import com.farz.app.data.RandomPool
import kotlin.math.roundToInt

private val Paper = Color(0xFFF0F1E3)
private val Ink = Color(0xFF20211B)
private val Lime = Color(0xFFD1E500)
private val batchSizes = listOf(20, 100, 250, 500)

@Composable
fun RandomChooser(types: Map<String,String>, pool: RandomPool?, loading: Boolean,
                  dismiss: () -> Unit, draw: (String, Int) -> Unit) {
    var step by rememberSaveable { mutableIntStateOf(1) }
    val limit = batchSizes[step]
    Dialog(onDismissRequest = dismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Box(Modifier.fillMaxSize().clickable(interactionSource = null, indication = null, onClick = dismiss)
            .safeDrawingPadding().padding(16.dp), contentAlignment = Alignment.BottomCenter) {
            Surface(Modifier.widthIn(max = 480.dp).fillMaxWidth().clickable(
                interactionSource = null, indication = null, onClick = {}),
                shape = Curve, color = Color(0xFF272820)) {
                Column(Modifier.verticalScroll(rememberScrollState()).padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Surface(shape = Curve, color = Paper, contentColor = Ink) {
                        Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                            Box(Modifier.width(80.dp).height(104.dp), contentAlignment = Alignment.Center) {
                                RandomThumb(pool?.videoCover ?: pool?.screenshotCover ?: pool?.cover,
                                    Modifier.offset(x = 7.dp).rotate(10f).size(68.dp, 92.dp))
                                RandomThumb(pool?.cover, Modifier.offset(x = (-5).dp, y = 3.dp)
                                    .rotate(-8f).size(68.dp, 92.dp))
                                Text("?", color = Lime, fontSize = 32.sp, fontWeight = FontWeight.Black)
                            }
                            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                Text(tr("Random", "جولة عشوائية"), style = MaterialTheme.typography.titleMedium)
                                Text(tr("Swipe through your library in random order", "تصفّح ملفاتك بترتيب عشوائي"),
                                    color = Color(0xFF616258), fontSize = 14.sp, lineHeight = 20.sp)
                                if (pool != null) Row(Modifier.background(Ink.copy(alpha = .09f), SmallCurve)
                                    .padding(horizontal = 8.dp, vertical = 3.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Glyph(R.drawable.ic_images, tr("Photos","الصور"), 14)
                                    Text("${pool.total - pool.videos}", style = MaterialTheme.typography.bodySmall)
                                    Text("·")
                                    Glyph(R.drawable.ic_play_clip, tr("Videos","الفيديوهات"), 13)
                                    Text("${pool.videos}", style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }
                    Surface(shape = Curve, color = Paper, contentColor = Ink) {
                        Column(Modifier.padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 2.dp)) {
                            val title = tr("Items to swipe","عدد الملفات")
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(title, Modifier.weight(1f))
                                Text("$limit", fontWeight = FontWeight.Bold)
                            }
                            val slider = rememberSliderState(step.toFloat(), 2, 0f..3f)
                            Slider(slider, enabled = !loading,
                                onValueChange = { slider.value = it; step = it.roundToInt().coerceIn(0,3) },
                                modifier = Modifier.fillMaxWidth().semantics {
                                    contentDescription = title
                                    stateDescription = limit.toString()
                                }.drawWithContent {
                                    val radius = 13.dp.toPx()
                                    fun point(i: Int): Offset {
                                        val f = if (layoutDirection == LayoutDirection.Rtl) 3-i else i
                                        return Offset(radius + (size.width - 2*radius)*f/3f, center.y)
                                    }
                                    val cap = androidx.compose.ui.graphics.StrokeCap.Round
                                    drawLine(Color(0xFFA6A99B),point(0),point(3),radius*2,cap)
                                    drawLine(Lime,point(0),point(step),radius*2,cap)
                                    batchSizes.indices.forEach { drawCircle(Ink.copy(alpha = .62f), 1.6.dp.toPx(), point(it)) }
                                    drawCircle(Ink,radius,point(step))
                                    drawCircle(Lime,2.6.dp.toPx(),point(step))
                                })
                        }
                    }
                    if (pool == null || loading) LinearProgressIndicator(Modifier.fillMaxWidth(), color = Lime)
                    if (pool != null) {
                        types.forEach { (id, title) ->
                            val (available, cover) = when (id) {
                                "screenshots" -> pool.screenshots to pool.screenshotCover
                                "videos" -> pool.videos to pool.videoCover
                                else -> pool.total to pool.cover
                            }
                            val amount = minOf(limit, available)
                            Surface(onClick = { draw(id, amount) }, enabled = !loading && amount > 0,
                                shape = Curve, color = Color(0xFF32332B), contentColor = Color.White) {
                                Row(Modifier.fillMaxWidth().padding(4.dp).drawBehind {
                                    drawRoundRect(Color.White.copy(alpha = .16f), cornerRadius = CornerRadius(16.dp.toPx()),
                                        style = Stroke(1.dp.toPx(), pathEffect = PathEffect.dashPathEffect(
                                            floatArrayOf(8.dp.toPx(), 6.dp.toPx()))))
                                }.padding(9.dp).alpha(if (amount == 0) .5f else 1f),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(13.dp)) {
                                    RandomThumb(cover, Modifier.size(68.dp))
                                    Column(Modifier.weight(1f)) {
                                        Text(title, style = MaterialTheme.typography.titleMedium)
                                        Row(verticalAlignment = Alignment.CenterVertically) {
                                            Glyph(if (id == "videos") R.drawable.ic_play_clip else R.drawable.ic_images,
                                                size = 14, tint = Paper)
                                            Text("  $amount", color = Paper, style = MaterialTheme.typography.bodySmall)
                                        }
                                    }
                                    Glyph(if (LocalArabic.current) R.drawable.ic_arrow_left else R.drawable.ic_arrow_right, size = 19)
                                }
                            }
                        }
                        if (pool.total == 0) Text(tr("All items reviewed","اكتمل فرز كل الملفات"), color = Paper)
                    }
                }
            }
        }
    }
}

@Composable
private fun RandomThumb(uri: String?, modifier: Modifier) {
    Box(modifier.clip(SmallCurve).background(Ink), contentAlignment = Alignment.Center) {
        if (uri == null) Glyph(R.drawable.ic_images, tint = Paper)
        else AsyncImage(uri, null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
    }
}
