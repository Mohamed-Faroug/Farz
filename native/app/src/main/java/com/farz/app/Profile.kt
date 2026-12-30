package com.farz.app

import android.content.Intent
import android.net.Uri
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

import androidx.compose.ui.res.painterResource
import android.content.Context
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.selected
import java.time.format.DateTimeFormatter
import java.util.Locale

private const val project = "https://github.com/Mohamed-Faroug/Farz"
private const val whatsapp = "https://wa.me/966548239346"

fun Context.launchExternal(intent: Intent) {
    try { startActivity(intent) }
    catch (_: Exception) {
        android.widget.Toast.makeText(this, "No compatible app · لا يوجد تطبيق مناسب", android.widget.Toast.LENGTH_SHORT).show()
    }
}

private fun Context.link(url: String) = launchExternal(Intent(Intent.ACTION_VIEW, url.toUri()))
private fun Context.share(text: String) = launchExternal(Intent.createChooser(Intent(Intent.ACTION_SEND)
    .setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null))

@Composable
private fun Page(gap: Int = 20, content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(bottom = 32.dp),
        verticalArrangement = Arrangement.spacedBy(gap.dp), content = content)
}

@Composable
private fun Section(label: String) {
    Text(label,style = MaterialTheme.typography.titleLarge)
}

@Composable
fun Statistics(vm: ReviewModel, stats: Totals, go: (String) -> Unit) {
    var confirm by remember { mutableStateOf(false) }
    if (confirm) Confirmation(tr("Reset session?","إعادة ضبط الجلسة؟"),
        tr("Clear decisions, pending queue, activity and totals. Files on your device will stay untouched.",
            "مسح القرارات وقائمة الانتظار والنشاط والإحصاءات دون حذف ملفات الجهاز."), { confirm = false }) {
        confirm = false
        vm.reset()
    }
    Page {
        Surface(shape = Curve) {
            Column(Modifier.padding(20.dp),verticalArrangement = Arrangement.spacedBy(16.dp)) {
                val entries = listOf(tr("Reviewed","تمت المراجعة") to stats.reviewed,
                    tr("Kept","تم الاحتفاظ") to stats.kept, tr("Trash","السلة") to stats.pending,
                    tr("Deleted from device","المحذوف من الجهاز") to stats.deleted,
                    tr("Storage freed","المساحة المستعادة") to sizeText(stats.freed),
                    tr("Pending in trash","قيد الانتظار في السلة") to sizeText(stats.bytes),
                    tr("Moved to device trash","نُقل إلى سلة الجهاز") to stats.moved)
                entries.forEachIndexed { index,(label,value) ->
                    Row(Modifier.fillMaxWidth(),verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(label,Modifier.weight(1f),color = MaterialTheme.colorScheme.onSurfaceVariant,
                            style = MaterialTheme.typography.bodyMedium)
                        Text(value.toString(),style = MaterialTheme.typography.titleMedium,
                            color = if (index == 4) MaterialTheme.colorScheme.primary else LocalContentColor.current)
                    }
                }
            }
        }
        Text(tr("Your review statistics are saved on this device.","تُحفظ إحصاءات الفرز تلقائيًا على جهازك."),
            color = MaterialTheme.colorScheme.onSurfaceVariant,style = MaterialTheme.typography.bodyMedium)
        val red = if (LocalContentColor.current == Color.White) Color(0xFFFF8875) else Brick
        OutlinedButton({ confirm = true },Modifier.fillMaxWidth().heightIn(min = 56.dp),!vm.working,
            shape = SmallCurve,border = BorderStroke(1.dp,red)) {
            Text(tr("Reset session","إعادة ضبط الجلسة"),color = red)
        }
        LinkRow(R.drawable.ic_sparkles,tr("Review streak","أيام الفرز")) { go("streak") }
    }
}

@Composable
fun Streak(vm: ReviewModel) {
    val days by vm.days.collectAsStateWithLifecycle(emptyList())
    val today = LocalDate.now().toEpochDay()
    val (current,best) = remember(days,today) { streak(days,today) }
    val format = DateTimeFormatter.ofPattern("EEEE d MMMM",Locale.forLanguageTag(tr("en","ar")))
    Page(22) {
        Surface(Modifier.fillMaxWidth(),shape = Curve,color = SummaryGreen,contentColor = Color.White) {
            Column(Modifier.padding(24.dp),verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(tr("Current streak: $current","السلسلة الحالية: $current"),style = MaterialTheme.typography.headlineSmall)
                Text(tr("Longest streak: $best","أطول سلسلة: $best"))
            }
        }
        Section(tr("Last seven days","آخر سبعة أيام"))
        repeat(7) { n ->
            val active = today - n in days
            Row(Modifier.fillMaxWidth(),horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                Text(LocalDate.ofEpochDay(today-n).format(format),Modifier.weight(1f))
                Text(if (active) tr("Reviewed","تم الفرز") else tr("No activity","لا نشاط"),
                    color = if (active) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        Section(tr("Streak milestones","إنجازات المواظبة"))
        listOf(3,7,14,30).forEach { goal ->
            Surface(Modifier.fillMaxWidth(),shape = SmallCurve) {
                Column(Modifier.padding(16.dp),verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(tr("$goal-day review streak","فرز يومي لمدة $goal أيام"))
                    Text(if (best >= goal) tr("Achieved","مكتمل") else tr("Current progress: $current of $goal","التقدّم الحالي: $current من $goal"),
                        color = MaterialTheme.colorScheme.primary)
                }
            }
        }
    }
}

@Composable
private fun Choices(labels: Map<String,String>, current: String, active: Color, choose: (String) -> Unit) {
    Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min),horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        labels.forEach { (id,label) ->
            val chosen = id == current
            Surface(onClick = { choose(id) }, modifier = Modifier.weight(1f).fillMaxHeight().semantics { selected = chosen },
                shape = SmallCurve, color = if (chosen) active else MaterialTheme.colorScheme.surface,
                contentColor = if (chosen) Color.White else MaterialTheme.colorScheme.onSurface) {
                Box(Modifier.heightIn(min = 48.dp).padding(horizontal = 6.dp,vertical = if (active == Ocean) 14.dp else 8.dp),
                    contentAlignment = Alignment.Center) {
                    Text(label,fontSize = 18.sp,fontFamily = Serif,textAlign = TextAlign.Center)
                }
            }
        }
    }
}

@Composable
fun Language(vm: ReviewModel) {
    Choices(mapOf("ar" to "العربية","en" to "English"),tr("en","ar"),Ocean) { vm.save("language", it) }
}

@Composable
private fun LinkRow(icon: Int,label: String,launch: () -> Unit) {
    Surface(onClick = launch,shape = SmallCurve) {
        Row(Modifier.fillMaxWidth().heightIn(min = 54.dp).padding(horizontal = 16.dp,vertical = 13.dp),
            verticalAlignment = Alignment.CenterVertically,horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Glyph(icon,size = 21,tint = MaterialTheme.colorScheme.primary)
            Text(label,Modifier.weight(1f))
            CompositionLocalProvider(LocalContentColor provides MaterialTheme.colorScheme.onSurfaceVariant) { Forward() }
        }
    }
}

@Composable
private fun Setting(label: String,click: () -> Unit) {
    Box(Modifier.fillMaxWidth().heightIn(min = 48.dp).clickable(onClick = click),contentAlignment = Alignment.CenterStart) {
        Text(label,fontFamily = Serif,fontSize = 18.sp)
    }
}

@Composable
fun SettingsScreen(vm: ReviewModel, prefs: Options, stats: Totals, settings: () -> Unit, go: (String) -> Unit) {
    val context = LocalContext.current
    Page(24) {
        Surface(Modifier.fillMaxWidth(),shape = Curve,color = SummaryGreen,contentColor = Color.White) {
            Column(Modifier.padding(24.dp),verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(tr("Cleanup totals","حصيلة التنظيف"),color = Gold,fontFamily = Serif,fontSize = 18.sp)
                Text(tr("Files deleted","عدد الملفات المحذوفة") + " · ${stats.deleted}",style = MaterialTheme.typography.displaySmall)
                Text(sizeText(stats.freed) + tr(" recovered"," مساحة مستعادة"),fontFamily = Serif,fontSize = 18.sp)
            }
        }
        Text(tr("Appearance","المظهر"),fontFamily = Serif,fontSize = 22.sp,lineHeight = 34.sp)
        Choices(mapOf("system" to tr("System","النظام"),"light" to tr("Light","فاتح"),"dark" to tr("Dark","داكن")),
            prefs.theme,Forest) { vm.save("theme",it) }
        Text(tr("App language","لغة التطبيق"),fontFamily = Serif,fontSize = 22.sp,lineHeight = 34.sp)
        Language(vm)
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Setting(tr("Statistics and session reset","إحصاءات الفرز وإعادة ضبط الجلسة")) { go("stats") }
            Setting(tr("Invite friends","دعوة الأصدقاء")) { go("invite") }
            Setting(tr("Privacy policy","سياسة الخصوصية")) { context.link("https://mohamed-faroug.github.io/Farz/privacy.html") }
            LinkRow(R.drawable.ic_contact_round,tr("About & contact","عن المطوّر والتواصل")) { go("about") }
            Setting(tr("Manage photo and video access","إدارة إذن الوصول إلى الصور والفيديوهات"),settings)
        }
        Text(tr("Review decisions are saved on your device. Check the trash before confirming deletion.",
            "تُحفظ اختيارات الفرز على جهازك. يمكنك مراجعة الملفات في السلة قبل تأكيد حذفها."),
            color = MaterialTheme.colorScheme.onSurfaceVariant,fontFamily = Serif,fontSize = 16.sp)
    }
}

@Composable
fun Invite() {
    val context = LocalContext.current
    val invite = tr("I use Farz to review and organize my photos. Try it with me!","أستخدم فرز لمراجعة الصور وتنظيم الألبوم. جرّبه معي!")
    Page(24) {
        Glyph(R.drawable.ic_users,size = 54,tint = Gold)
        Text(tr("Invite friends to Farz","ادعُ أصدقاءك إلى فرز"),style = MaterialTheme.typography.headlineLarge)
        Action(tr("Share invitation","مشاركة الدعوة"),Gold) { context.share("$invite\n$project") }
    }
}

@Composable
fun About(go: (String) -> Unit) {
    val context = LocalContext.current
    Page {
        Surface(Modifier.fillMaxWidth(),shape = RoundedCornerShape(24.dp),color = BrandGreen) {
            Column(Modifier.padding(horizontal = 20.dp).padding(top = 24.dp,bottom = 20.dp),
                horizontalAlignment = Alignment.CenterHorizontally) {
                Image(painterResource(R.drawable.developer),null,Modifier.size(144.dp).clip(androidx.compose.foundation.shape.CircleShape),
                    contentScale = ContentScale.Crop)
                Spacer(Modifier.height(20.dp))
                Text(tr("Mohamed Faroug","محمد فاروق"),fontSize = 33.sp,lineHeight = 54.sp,fontFamily = Display,
                    color = Color(0xFFF8F4E8),textAlign = TextAlign.Center)
                Spacer(Modifier.height(6.dp))
                Text(tr("Software Developer & IT Infrastructure Engineer","مطوّر برمجيات ومهندس بنية تحتية لتقنية المعلومات"),
                    textAlign = TextAlign.Center,color = Color(0xFFDBECD9),lineHeight = 30.sp)
            }
        }
        Text(tr("I built Farz independently to help you review your photos and videos. Pick a month or start a random review, then swipe to keep a file or queue it for confirmation.",
            "طوّرتُ «فرز» بصورة مستقلة لتسهيل مراجعة الصور والفيديوهات. اختر شهرًا أو ابدأ جولة عشوائية، ثم اسحب للاحتفاظ بالملف أو لإضافته إلى قائمة تراجعها قبل تأكيد الحذف."),
            fontFamily = Serif,fontSize = 21.sp,lineHeight = 36.sp)
        LinkRow(R.drawable.ic_mail,tr("Contact me","تواصل معي")) { go("contact") }
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Section(tr("Find me online","حساباتي"))
            LinkRow(R.drawable.ic_message_circle,tr("WhatsApp","واتساب")) { context.link(whatsapp) }
            LinkRow(R.drawable.ic_github,"GitHub") { context.link("https://github.com/Mohamed-Faroug") }
            LinkRow(R.drawable.ic_linkedin,tr("LinkedIn","لينكدإن")) { context.link("https://www.linkedin.com/in/mohamed-faroug/") }
            LinkRow(R.drawable.ic_youtube,tr("YouTube","يوتيوب")) { context.link("https://www.youtube.com/@Mohamed-Faroug") }
            LinkRow(R.drawable.ic_x,tr("X (Twitter)","إكس (تويتر)")) { context.link("https://twitter.com/MohamedFroug") }
            LinkRow(R.drawable.ic_facebook,tr("Facebook","فيسبوك")) { context.link("https://www.facebook.com/Mohamed.Froug") }
        }
        LinkRow(R.drawable.ic_github,"Farz ${BuildConfig.VERSION_NAME} · GitHub") { context.link(project) }
    }
}

@Composable
fun Contact() {
    val context = LocalContext.current
    var draft by rememberSaveable { mutableStateOf("") }
    Page {
        Surface(Modifier.fillMaxWidth(),shape = Curve) {
            Column(Modifier.padding(20.dp),verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(tr("Mohamed Faroug","محمد فاروق"),style = MaterialTheme.typography.headlineSmall)
                LinkRow(R.drawable.ic_message_circle,tr("Message on WhatsApp","مراسلة عبر واتساب")) { context.link(whatsapp) }
            }
        }
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Section(tr("How can I help?","كيف يمكنني مساعدتك؟"))
            val icons = listOf(R.drawable.ic_mail,R.drawable.ic_bug,R.drawable.ic_lightbulb,R.drawable.ic_message_square)
            mapOf(tr("Support","الدعم") to tr("I need help with Farz.","أحتاج إلى مساعدة في فرز."),
                tr("Report a bug","الإبلاغ عن مشكلة") to tr("Steps to reproduce\n\nWhat happened\n\nExpected result","الخطوات\n\nما حدث\n\nالنتيجة المتوقعة"),
                tr("Suggest a feature","اقتراح ميزة") to tr("My suggestion for Farz","أقترح إضافة"),
                tr("General feedback","ملاحظات عامة") to tr("My feedback on Farz","رأيي في فرز")).entries.forEachIndexed { index,(name,body) ->
                LinkRow(icons[index],name) { draft = "Farz · $name\n$body" }
            }
        }
        LinkRow(R.drawable.ic_github,tr("Farz project on GitHub","مشروع فرز على GitHub")) { context.link(project) }
    }
    if (draft.isNotEmpty()) AlertDialog(onDismissRequest = { draft = "" }, text = {
        OutlinedTextField(draft,{ draft = it })
    }, confirmButton = { TextButton({ context.link("$whatsapp?text=${Uri.encode(draft)}") }) { Text("WhatsApp") } },
        dismissButton = { TextButton({ context.share(draft) }) { Text(tr("Share","مشاركة")) } })
}
