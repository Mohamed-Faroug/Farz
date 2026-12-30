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

import android.content.ContentUris
import android.provider.MediaStore
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale

import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.selected

@Composable
fun Tile(title: String, sub: String, color: Color, uri: String? = null, click: () -> Unit) {
    val interaction = remember { MutableInteractionSource() }
    val pressing by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressing) .975f else 1f,label = "Collection press")
    Surface(onClick = click, shape = Curve, color = color, contentColor = Color.White,
        interactionSource = interaction, modifier = Modifier.graphicsLayer { scaleX = scale; scaleY = scale }) {
        Row(Modifier.fillMaxWidth().heightIn(min = 150.dp).padding(20.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(title, style = MaterialTheme.typography.headlineSmall)
                Text(sub, color = Color(0xFFEAF0ED), style = MaterialTheme.typography.bodyMedium)
            }
            Box(Modifier.size(88.dp,108.dp), contentAlignment = Alignment.Center) {
                val frame = Modifier.size(76.dp,98.dp)
                val shape = RoundedCornerShape(12.dp)
                Box(frame.rotate(-10f).background(Color(0x38FFFFFF),shape))
                if (uri == null) Forward(30)
                else AsyncImage(uri,null,frame.rotate(5f).clip(shape).border(2.dp,Color(0x88FFFFFF),shape),
                    contentScale = ContentScale.Crop)
            }
        }
    }
}

@Composable
private fun Category(label: String, cover: String?, modifier: Modifier, click: () -> Unit) {
    Surface(onClick = click, modifier = modifier, shape = RoundedCornerShape(18.dp)) {
        Column {
            Box(Modifier.fillMaxWidth().height(92.dp).background(MaterialTheme.colorScheme.secondaryContainer),
                contentAlignment = Alignment.Center) {
                if (cover == null) Glyph(R.drawable.ic_images,tint = MaterialTheme.colorScheme.onSecondaryContainer)
                else AsyncImage(cover,null,Modifier.fillMaxSize(),contentScale = ContentScale.Crop)
            }
            Text(label, Modifier.padding(12.dp), style = MaterialTheme.typography.labelLarge)
        }
    }
}

@Composable
fun Home(vm: ReviewModel, go: (String) -> Unit) {
    val library by vm.previews.collectAsStateWithLifecycle(null)
    val photos = library.orEmpty()
    val stats by vm.totals.collectAsStateWithLifecycle()
    val options by vm.options.collectAsStateWithLifecycle()
    var random by rememberSaveable { mutableStateOf(false) }
    var kind by rememberSaveable { mutableStateOf("all") }
    val scope = rememberCoroutineScope()
    val sampleLabel = tr("Random review","جولة عشوائية")
    val suggested = tr("Suggested review","الجولة المقترحة")
    val failed = tr("Could not prepare review","تعذّر تجهيز الجولة")
    var job by remember { mutableStateOf<Job?>(null) }
    fun start(filter: Filter, title: String) {
        vm.open(filter, title)
        go("review")
    }
    fun draw(count: Int) {
        if (job?.isActive == true) return
        job = scope.launch {
            try {
                val sample = vm.sample(kind, count)
                random = false
                start(sample, sampleLabel)
            } catch (e: CancellationException) { throw e }
            catch (_: Exception) { vm.notice = failed }
            finally { job = null }
        }
    }
    fun cover(i: Int) = photos.getOrNull(i)?.uri
    val types = mapOf("all" to tr("All media","كل الملفات"), "screenshots" to tr("Screenshots","لقطات الشاشة"),
        "videos" to tr("Videos","الفيديوهات"))
    val collections = listOf("recent" to tr("Recents","الأحدث"), "screenshots" to types.getValue("screenshots"),
        "photos" to tr("Photos","الصور"), "videos" to types.getValue("videos"))
    val queue by vm.queue.collectAsStateWithLifecycle()
    val preview by vm.suggestions.collectAsStateWithLifecycle(emptyList())
    if (library != null && photos.isEmpty()) {
        Center {
            Glyph(R.drawable.ic_images,size = 56,tint = MaterialTheme.colorScheme.primary)
            Text(tr("No accessible photos or videos","لا توجد صور أو فيديوهات متاحة"),
                style = MaterialTheme.typography.titleLarge)
            Action(tr("Refresh library","تحديث المكتبة"),Forest) { vm.resume(vm.access) }
            if (stats.pending > 0) TextButton({ go("trash") }) { Text(tr("Trash","السلة")) }
            if (SDK_INT >= 30) TextButton({ go("bin") }) { Text(tr("Device trash","سلة الجهاز")) }
        }
        return
    }
    val today = LocalDate.now()
    val accessible = remember(photos) { photos.mapTo(hashSetOf()) { it.uri } }
    val memory = photos.firstOrNull { !it.video && it.day.takeLast(5) == today.toString().takeLast(5) && it.day < today.toString() }
    if (random) RandomChooser(types,kind,{ kind = it },job != null,
        { job?.cancel(); random = false }, ::draw)
    LazyColumn(verticalArrangement = Arrangement.spacedBy(13.dp),contentPadding = PaddingValues(bottom = 40.dp)) {
        if (stats.pending > 0) item {
            Tile(tr("Finish your cleanup","أكمل التنظيف"),
                tr("${stats.pending} pending","ملفات معلّقة: ${stats.pending}") + "  ·  " + sizeText(stats.bytes),
                Forest,queue.firstOrNull { it.asset.uri in accessible }?.asset?.uri) { go("trash") }
        } else if (preview.isNotEmpty()) item {
            Tile(tr("Start your review","ابدأ فرز صورك"),
                tr("Suggested from preview: ${preview.size} · Screenshots first","الملفات المقترحة من المعاينة: ${preview.size} · لقطات الشاشة أولًا"),
                Forest,preview.first().uri) { start(Filter("sample",ids = preview.map { it.id }),suggested) }
        }
        item {
            val title = tr("On this day","في مثل هذا اليوم")
            Tile(title,today.format(DateTimeFormatter.ofPattern("d MMMM",Locale.forLanguageTag(tr("en","ar")))),
                Color(0xFF3C493F), memory?.uri ?: cover(0)) { start(Filter("today",today.toString()),title) }
        }
        item { Tile(sampleLabel,tr("Review a shuffled selection","راجع مجموعة من ألبومك"),Ocean,cover(1) ?: cover(0)) { random = true } }
        item { Tile(tr("Duplicate photos","النسخ المتطابقة"),tr("Find matching photos","ابحث عن الصور المكررة"),Color(0xFF714DA3),cover(3)) { go("duplicates") } }
        if (SDK_INT >= 29) item {
            Tile(tr("Similar shots","لقطات متشابهة"),tr("Compare shots taken within two minutes among your latest 300 dated photos",
                "ابحث ضمن أحدث ٣٠٠ صورة عن لقطات متقاربة التُقطت خلال دقيقتين"),Color(0xFF49473E),cover(1)) { go("similar") }
        }
        item { Tile(tr("Month archive","أرشيف الأشهر"),tr("Choose a month to review","اختر شهرًا لبدء الفرز"),Color(0xFF49473E),cover(0)) { go("months") } }
        item { Tile(tr("Albums","الألبومات"),tr("Choose a device album to review","اختر ألبومًا من جهازك"),Forest,cover(0)) { go("albums") } }
        if (SDK_INT >= 30) item {
            Tile(tr("Device trash","سلة الجهاز"),tr("Restore files before Android removes them","استعد الملفات قبل انتهاء مهلة النظام"),Color(0xFF49473E)) { go("bin") }
        }
        item {
            val label = tr("Largest files","أكبر الملفات")
            Tile(label,tr("Review your 50 largest photos and videos","راجع أكبر الملفات حجمًا، حتى ٥٠ ملفًا"),Forest,cover(0)) {
                start(Filter("largest"),label)
            }
        }
        item { Text(tr("Collections","المجموعات"),style = MaterialTheme.typography.headlineSmall) }
        items(collections.chunked(2)) { pair ->
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                pair.forEach { (id,label) ->
                    val image = photos.firstOrNull { when (id) {
                        "screenshots" -> it.screenshot
                        "photos" -> !it.video
                        "videos" -> it.video
                        else -> true
                    } }
                    Category(label,image?.uri,Modifier.weight(1f)) { start(Filter(id),label) }
                }
            }
        }
        item {
            val label = if (options?.album != null) tr("Selected album","الألبوم المحدد") else tr("Photo review","مراجعة الصور")
            Tile(label,tr("Open your library","افتح ألبوم الصور"),Forest,cover(0)) {
                start(options?.album?.let { Filter("album",it) } ?: Filter(),label)
            }
        }
        item {
            Row(Modifier.fillMaxWidth(),horizontalArrangement = Arrangement.SpaceEvenly) {
                TextButton({ go("trash") }) { Text(tr("Trash","السلة")) }
                TextButton({ go("streak") }) { Text(tr("Review streak","أيام الفرز")) }
            }
        }
    }
}

@Composable
private fun RandomChooser(types: Map<String,String>, kind: String, choose: (String) -> Unit,
                          loading: Boolean, dismiss: () -> Unit, draw: (Int) -> Unit) {
    androidx.compose.ui.window.Dialog(onDismissRequest = dismiss,
        properties = androidx.compose.ui.window.DialogProperties(usePlatformDefaultWidth = false)) {
        Box(Modifier.fillMaxSize().clickable(onClick = dismiss),contentAlignment = Alignment.BottomCenter) {
            Surface(Modifier.widthIn(max = 620.dp).fillMaxWidth().clickable(
                interactionSource = null, indication = null, onClick = {}),
                shape = RoundedCornerShape(topStart = 26.dp,topEnd = 26.dp),
                color = Color(0xFF243746),contentColor = Color.White) {
                Column(Modifier.verticalScroll(rememberScrollState()).padding(20.dp).navigationBarsPadding(),
                    verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(tr("Random review","جولة عشوائية"),style = MaterialTheme.typography.headlineMedium)
                    Text(tr("Choose a collection, then tap a size to start","اختر المجموعة، ثم اضغط على عدد الملفات لبدء الفرز"))
                    types.forEach { (id,label) ->
                        Surface({ choose(id) },modifier = Modifier.semantics { selected = id == kind },
                            shape = SmallCurve,enabled = !loading,contentColor = Color.White,
                            color = if (id == kind) Forest else Color(0xFF314A58)) {
                            Row(Modifier.fillMaxWidth().padding(14.dp),verticalAlignment = Alignment.CenterVertically) {
                                Text(label,Modifier.weight(1f))
                                if (id == kind) Glyph(R.drawable.ic_check)
                            }
                        }
                    }
                    if (loading) LinearProgressIndicator(Modifier.fillMaxWidth())
                    else Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        listOf(20,100,500).forEach { n ->
                            Button({ draw(n) },Modifier.weight(1f).heightIn(min = 48.dp),shape = SmallCurve,
                                colors = ButtonDefaults.buttonColors(Ocean,Color.White),contentPadding = PaddingValues(8.dp)) { Text("$n") }
                        }
                    }
                    TextButton(dismiss) { Text(tr("Cancel","إلغاء"),color = Mint) }
                }
            }
        }
    }
}

@Composable
fun Collections(vm: ReviewModel, archive: Boolean, go: (String) -> Unit) {
    val flow = remember(archive) { if (archive) vm.months else vm.albums }
    val rows by flow.collectAsStateWithLifecycle(emptyList())
    var query by rememberSaveable { mutableStateOf("") }
    var year by rememberSaveable { mutableIntStateOf(LocalDate.now().year) }
    val locale = Locale.forLanguageTag(tr("en","ar"))
    val selected = vm.options.collectAsStateWithLifecycle().value?.album
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (archive) {
            Row(Modifier.fillMaxWidth(),horizontalArrangement = Arrangement.SpaceBetween,verticalAlignment = Alignment.CenterVertically) {
                TextButton({ year-- },enabled = year > (rows.lastOrNull()?.key?.take(4)?.toIntOrNull() ?: year)) { Text(tr("Previous","السابق")) }
                Text("$year",style = MaterialTheme.typography.headlineSmall)
                TextButton({ year++ },enabled = year < LocalDate.now().year) { Text(tr("Next","التالي")) }
            }
            LazyVerticalGrid(GridCells.Adaptive(100.dp),verticalArrangement = Arrangement.spacedBy(8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),contentPadding = PaddingValues(bottom = 20.dp)) {
                items(12) { index ->
                    val month = YearMonth.of(year,index+1)
                    val label = month.format(DateTimeFormatter.ofPattern("MMMM",locale))
                    val row = rows.find { it.key == month.toString() }
                    Surface(onClick = { vm.open(Filter("month",month.toString()),"$label $year"); go("review") },
                        enabled = row != null, shape = SmallCurve, modifier = Modifier.alpha(if (row == null) .5f else 1f)) {
                        Column(Modifier.padding(8.dp),verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Box(Modifier.fillMaxWidth().height(64.dp).clip(RoundedCornerShape(8.dp)),contentAlignment = Alignment.Center) {
                                if (row != null) AsyncImage(row.cover,null,Modifier.fillMaxSize(),contentScale = ContentScale.Crop)
                                else Glyph(R.drawable.ic_images)
                            }
                            Text(label,style = MaterialTheme.typography.labelLarge)
                            Text(if (row != null && row.reviewed > 0) "${row.reviewed} / ${row.count}" else "${row?.count ?: 0}",
                                style = MaterialTheme.typography.bodySmall,color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        } else {
            val filtered = rows.filter { it.label.contains(query.trim(),true) }
            TextField(query,{ query = it },Modifier.fillMaxWidth(),singleLine = true,shape = SmallCurve,
                placeholder = { Text(tr("Search albums","بحث في الألبومات")) },
                colors = TextFieldDefaults.colors(focusedIndicatorColor = Color.Transparent,unfocusedIndicatorColor = Color.Transparent,
                    focusedContainerColor = MaterialTheme.colorScheme.surface,unfocusedContainerColor = MaterialTheme.colorScheme.surface))
            val all = tr("All photos","كل الصور")
            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp),contentPadding = PaddingValues(bottom = 24.dp)) {
                if (query.isBlank()) item {
                    AlbumRow(all,rows.sumOf { it.count },selected == null) {
                        vm.save("album",null); vm.open(Filter(),all); go("review")
                    }
                }
                if (filtered.isEmpty()) item { Text(tr("No matching albums","لا توجد نتائج")) }
                items(filtered,key = { it.key }) { row ->
                    val label = row.label.ifBlank { tr("Other","أخرى") }
                    AlbumRow(label,row.count,selected == row.key) {
                        vm.save("album",row.key); vm.open(Filter("album",row.key),label); go("review")
                    }
                }
            }
        }
    }
}

@Composable
fun AlbumRow(label: String,count: Int,checked: Boolean,click: () -> Unit) {
    Surface(onClick = click,shape = SmallCurve) {
        Row(Modifier.fillMaxWidth().padding(16.dp),verticalAlignment = Alignment.CenterVertically,horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            Glyph(R.drawable.ic_folder,tint = if (MaterialTheme.colorScheme.surface == Color(0xFF282B28)) Gold else Color(0xFF786038))
            Text(label,Modifier.weight(1f))
            if (checked) Glyph(R.drawable.ic_check,tint = MaterialTheme.colorScheme.primary)
            Text("$count")
        }
    }
}

@Composable
fun Scan(vm: ReviewModel, similar: Boolean, go: (String) -> Unit) {
    var result by remember { mutableStateOf<Matches?>(null) }
    var progress by remember { mutableStateOf("") }
    var failed by remember { mutableStateOf(false) }
    var attempt by remember { mutableIntStateOf(0) }
    val queue by vm.queue.collectAsStateWithLifecycle()
    val pending = remember(queue) { queue.map { it.asset.id }.toSet() }
    LaunchedEffect(attempt) {
        failed = false
        try { result = vm.scan(similar) { n, total -> progress = "$n / $total" } }
        catch (e: CancellationException) { throw e }
        catch (_: Exception) { failed = true }
    }
    val matches = result
    if (matches == null) Center {
        if (failed) Button({ attempt++ }) { Text(tr("Scan failed · Retry","تعذّر الفحص · إعادة المحاولة")) }
        else {
            CircularProgressIndicator()
            Text(if (progress.isEmpty()) tr("Checking photos…","جارٍ فحص الصور…") else progress)
        }
        TextButton({ go("home") }) { Text(tr("Cancel","إلغاء")) }
    } else LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp), contentPadding = PaddingValues(bottom = 24.dp)) {
        item {
            Text(tr("Photos ${matches.inspected} · Groups ${matches.groups.size} · Unreadable ${matches.skipped}",
                "الصور ${matches.inspected} · المجموعات ${matches.groups.size} · تعذّرت قراءة ${matches.skipped}"))
        }
        if (matches.groups.isEmpty()) item {
            Surface(shape = Curve,modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(24.dp),horizontalAlignment = Alignment.CenterHorizontally) {
                    Glyph(R.drawable.ic_check,size = 38,tint = MaterialTheme.colorScheme.primary)
                    Text(tr("No matches found","لم نعثر على صور متطابقة"),style = MaterialTheme.typography.titleMedium)
                    TextButton({ go("home") }) { Text(tr("Back to Home","العودة للرئيسية")) }
                }
            }
        }
        items(matches.groups) { group ->
            val safe = group.firstOrNull { it !in pending }
            val label = if (similar) tr("Review other shots","مراجعة اللقطات الأخرى")
                else tr("Review extra copies","مراجعة النسخ الإضافية")
            Surface(shape = Curve) {
                Column(Modifier.fillMaxWidth().padding(16.dp)) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(group) { id ->
                            AsyncImage(ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,id), null,
                                Modifier.size(98.dp).clip(Curve), contentScale = ContentScale.Crop)
                        }
                    }
                    Text(if (safe == null) tr("All copies queued","جميع النسخ في السلة")
                        else tr("One copy stays out of this review","تبقى نسخة خارج هذه الجولة"))
                    TextButton({
                        if (safe == null) go("trash") else {
                            vm.open(Filter("copies",ids = group.filter { it != safe }),label)
                            go("review")
                        }
                    }) { Text(if (safe == null) tr("Open trash","افتح السلة") else "$label · ${group.size - 1}") }
                }
            }
        }
    }
}
