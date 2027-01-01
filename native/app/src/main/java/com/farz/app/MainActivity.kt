package com.farz.app

import android.content.Intent
import androidx.core.net.toUri
import android.os.Build.VERSION.SDK_INT
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.shape.CircleShape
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

import android.app.Activity
import android.os.Bundle
import android.provider.Settings
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts.*
import androidx.activity.viewModels
import androidx.navigation.compose.*
import dagger.hilt.android.AndroidEntryPoint

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    private val model: ReviewModel by viewModels()
    private val permissions = registerForActivityResult(RequestMultiplePermissions()) {
        model.resume(MediaAccess.read(this))
    }
    private val write = registerForActivityResult(RequestPermission()) { model.result(it) }
    private val consent = registerForActivityResult(StartIntentSenderForResult()) {
        model.result(it.resultCode == Activity.RESULT_OK)
    }

    override fun onResume() {
        super.onResume()
        model.resume(MediaAccess.read(this))
    }

    override fun onStop() {
        model.stop()
        super.onStop()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (SDK_INT >= 33) setRecentsScreenshotEnabled(false)
        enableEdgeToEdge()
        setContent {
            val options by model.options.collectAsStateWithLifecycle()
            val prefs = options ?: return@setContent
            val light = prefs.theme == "light" || prefs.theme == "system" && isSystemInDarkTheme().not()
            LaunchedEffect(light) {
                val style = if (light) SystemBarStyle.light(0, 0x66000000) else SystemBarStyle.dark(0)
                enableEdgeToEdge(style, style)
            }
            LaunchedEffect(Unit) {
                for (step in model.requests) {
                    try {
                        when (step) {
                            is Step.Consent -> consent.launch(IntentSenderRequest.Builder(step.sender).build())
                            Step.LegacyPermission -> write.launch(android.Manifest.permission.WRITE_EXTERNAL_STORAGE)
                            else -> Unit
                        }
                    } catch (_: Exception) { model.result(false) }
                }
            }
            LaunchedEffect(model.notice) {
                if (model.notice.isNotEmpty()) {
                    Toast.makeText(this@MainActivity, model.notice, Toast.LENGTH_LONG).show()
                    model.notice = ""
                }
            }
            val blocked = prefs.asked && model.access == Access.NONE &&
                MediaAccess.permissions.none { shouldShowRequestPermissionRationale(it) }
            FarzTheme(prefs.arabic, light) {
                Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                    if (!prefs.welcomed) Welcome(model)
                    else App(model, prefs, blocked, {
                        model.mark("asked")
                        permissions.launch(MediaAccess.permissions)
                    }, {
                        startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, "package:$packageName".toUri()))
                    })
                }
            }
        }
    }
}

val LocalArabic = staticCompositionLocalOf { false }
@Composable fun tr(en: String, ar: String) = if (LocalArabic.current) ar else en
val Mint = Color(0xFFB8EBCE)
val Gold = Color(0xFFFFBD87)
val Forest = Color(0xFF1F5142)
val Brick = Color(0xFFA74E3B)
val Curve = RoundedCornerShape(24.dp)
val SmallCurve = RoundedCornerShape(15.dp)
val Ocean = Color(0xFF355E9B)
val SummaryGreen = Color(0xFF28423F)
val BrandGreen = Color(0xFF193F35)
val Display = FontFamily(Font(R.font.display))
val Serif = FontFamily(Font(R.font.serif_regular))
val Sans = FontFamily(Font(R.font.sans))

@Composable
fun FarzTheme(ar: Boolean, light: Boolean, content: @Composable () -> Unit) {
    val colors = if (light) lightColorScheme(primary = Color(0xFF216449), background = Color(0xFFFCF8EE),
        primaryContainer = Mint, onPrimaryContainer = BrandGreen, outlineVariant = Color(0xFFDDE4D9),
        surface = Color(0xFFFFFDF6), onBackground = BrandGreen, onSurface = BrandGreen, secondaryContainer = Mint,
        onSurfaceVariant = Color(0xFF50615B), surfaceContainer = Color(0xFFFFFDF6), surfaceContainerHigh = Color(0xFFFFFDF6))
    else darkColorScheme(primary = Mint, onPrimary = BrandGreen, background = Color(0xFF121A16),
        primaryContainer = Forest, onPrimaryContainer = Mint, outlineVariant = Color(0xFF36473F),
        surface = Color(0xFF282B28), onBackground = Color.White, onSurface = Color.White,
        secondaryContainer = Forest, onSecondaryContainer = Mint, surfaceContainer = Color(0xFF282B28),
        surfaceContainerHigh = Color(0xFF282B28), onSurfaceVariant = Color(0xFFBBC1BA))
    fun type(face: FontFamily, size: Int, height: Int) = androidx.compose.ui.text.TextStyle(
        fontFamily = face, fontSize = size.sp, lineHeight = height.sp, letterSpacing = 0.sp,
        textDirection = androidx.compose.ui.text.style.TextDirection.Content)
    CompositionLocalProvider(LocalArabic provides ar, LocalLayoutDirection provides
        if (ar) LayoutDirection.Rtl else LayoutDirection.Ltr) {
        MaterialTheme(colorScheme = colors, typography = Typography(
            bodyLarge = type(Sans,17,29), bodyMedium = type(Sans,15,27), bodySmall = type(Sans,13,22),
            labelLarge = type(Display,16,27), titleLarge = type(Display,22,36), titleMedium = type(Display,18,30),
            headlineSmall = type(Display,25,42), headlineMedium = type(Display,28,48),
            headlineLarge = type(Display,38,52), displaySmall = type(Serif,30,45),
            displayLarge = type(Display,56,72), displayMedium = type(Display,44,60),
            titleSmall = type(Display,15,24), labelMedium = type(Sans,14,22), labelSmall = type(Sans,12,18)
        ), shapes = Shapes(medium = SmallCurve, large = Curve, extraLarge = RoundedCornerShape(24.dp)), content = content)
    }
}

@Composable
fun Glyph(id: Int, label: String? = null, size: Int = 22, tint: Color = LocalContentColor.current) {
    Icon(androidx.compose.ui.res.painterResource(id), label, Modifier.size(size.dp), tint)
}

@Composable
fun Forward(size: Int = 17) = Glyph(if (LocalArabic.current) R.drawable.ic_arrow_up_left
    else R.drawable.ic_arrow_up_right, size = size)

@Composable
fun BackButton(back: () -> Unit) {
    IconButton(back, Modifier.size(48.dp)) {
        Box(Modifier.size(44.dp).background(MaterialTheme.colorScheme.surface, androidx.compose.foundation.shape.CircleShape),
            contentAlignment = Alignment.Center) {
            Glyph(if (LocalArabic.current) R.drawable.ic_arrow_right else R.drawable.ic_arrow_left, tr("Back","رجوع"))
        }
    }
}

@Composable
fun Center(content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(16.dp, Alignment.CenterVertically), content = content)
}

@Composable
fun Action(label: String, color: Color, enabled: Boolean = true, onClick: () -> Unit) {
    Button(onClick, Modifier.fillMaxWidth().heightIn(min = 56.dp), enabled, shape = CircleShape,
        colors = ButtonDefaults.buttonColors(color, if (color == Gold) BrandGreen else Color.White)) {
        Text(label, style = MaterialTheme.typography.titleMedium)
    }
}

@Composable
fun Welcome(vm: ReviewModel) {
    Column(Modifier.windowInsetsPadding(WindowInsets.safeDrawing).widthIn(max = 620.dp).fillMaxSize()
        .padding(horizontal = 24.dp, vertical = 20.dp)) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(20.dp, Alignment.CenterVertically)) {
            Text(tr("Farz","فرز"),style = MaterialTheme.typography.headlineLarge)
            Text(tr("Review your library one swipe at a time.","رتّب مكتبة صورك بالسحب، واختر ما تريد الاحتفاظ به."),
                fontFamily = Serif, fontSize = 18.sp, lineHeight = 32.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            listOf(R.drawable.ic_check to tr("Swipe right to keep","اسحب يمينًا للاحتفاظ بالصورة"),
                R.drawable.ic_trash_2 to tr("Swipe left to queue for deletion","اسحب يسارًا لإضافتها إلى قائمة الحذف"),
                R.drawable.ic_sparkles to tr("Review one photo at a time","راجع صورة واحدة في كل مرة")).forEach { (icon,label) ->
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Surface(shape = CircleShape, color = MaterialTheme.colorScheme.primaryContainer) {
                        Box(Modifier.size(44.dp),contentAlignment = Alignment.Center) { Glyph(icon) }
                    }
                    Text(label, style = MaterialTheme.typography.bodyLarge)
                }
            }
            Language(vm)
            Spacer(Modifier.height(4.dp))
        }
        Action(tr("Get started","ابدأ الآن"), Gold) { vm.mark("welcome") }
    }
}

@Composable
fun Permission(blocked: Boolean, request: () -> Unit, settings: () -> Unit) = Center {
    Box(Modifier.size(120.dp).background(Color(0xFF29B571),androidx.compose.foundation.shape.CircleShape),
        contentAlignment = Alignment.Center) { Glyph(R.drawable.ic_images,size = 54,tint = BrandGreen) }
    Text(tr("Choose your photos", "اختر صورك"), style = MaterialTheme.typography.headlineSmall,
        textAlign = androidx.compose.ui.text.style.TextAlign.Center)
    Text(tr("Farz needs access to display and organize photos and videos on this device. Reviews stay on your device.",
        "يحتاج فرز إلى الإذن لعرض وتنظيم الصور والفيديوهات. تبقى قراراتك على جهازك."),
        color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
    if (blocked) Text(tr("If the prompt no longer appears, allow access in Settings.", "إذا لم يظهر الطلب، فعّل الإذن من الإعدادات."))
    Action(tr("Allow access","السماح بالوصول"),Color(0xFF26624F),onClick = request)
    TextButton(settings) { Text(tr("Open settings", "فتح الإعدادات")) }
}

@Composable
fun Header(route: String, title: String, go: (String) -> Unit, back: () -> Unit) {
    if (route == "home") {
        Row(Modifier.fillMaxWidth().padding(top = 16.dp, bottom = 13.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(tr("Farz","فرز"), Modifier.weight(1f), style = MaterialTheme.typography.headlineLarge,
                maxLines = 1, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis)
            Surface(color = MaterialTheme.colorScheme.surface, shape = CircleShape,
                border = BorderStroke(1.dp,MaterialTheme.colorScheme.outlineVariant)) {
                Row {
                    IconButton({ go("stats") }) { Glyph(R.drawable.ic_chart_column,tr("Statistics","الإحصاءات")) }
                    IconButton({ go("invite") }) { Glyph(R.drawable.ic_user_plus,tr("Invite","دعوة")) }
                    IconButton({ go("settings") }) { Glyph(R.drawable.ic_settings,tr("Settings","الإعدادات")) }
                }
            }
        }
    } else {
        Row(Modifier.fillMaxWidth().padding(top = 8.dp,bottom = 16.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            BackButton(back)
            Text(title,Modifier.weight(1f),style = MaterialTheme.typography.headlineMedium)
        }
    }
}

@Composable
fun App(vm: ReviewModel, prefs: Options, blocked: Boolean, request: () -> Unit, settings: () -> Unit) {
    val nav = rememberNavController()
    val current by nav.currentBackStackEntryAsState()
    val route = current?.destination?.route ?: "home"
    val stats by vm.totals.collectAsStateWithLifecycle()
    val titles = mapOf("trash" to tr("Trash","السلة"), "stats" to tr("Session statistics","إحصائيات الجلسة"),
        "settings" to tr("Settings","الإعدادات"), "about" to tr("About Farz and its developer","عن فرز ومطوّره"),
        "albums" to tr("Albums","الألبومات"), "months" to tr("Archive","الأرشيف"),
        "bin" to tr("Device trash","سلة الجهاز"), "review" to vm.title.ifBlank { tr("Review","الفرز") },
        "duplicates" to tr("Duplicates","النسخ المتطابقة"), "similar" to tr("Similar shots","لقطات متشابهة"),
        "invite" to tr("Invite friends","دعوة الأصدقاء"), "streak" to tr("Review streak","أيام الفرز"),
        "contact" to tr("Contact","تواصل معي"))
    val go: (String) -> Unit = { dest ->
        nav.navigate(dest) {
            launchSingleTop = true
            if (dest == "home") popUpTo("home")
        }
    }
    val inset = when (route) {
        "home" -> 18.dp
        "stats","settings","streak" -> 24.dp
        "months","review" -> 16.dp
        else -> 20.dp
    }
    Box(Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.safeDrawing), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.widthIn(max = 620.dp).fillMaxSize().padding(horizontal = inset)) {
            if (route != "review" || !vm.ready || vm.failed) Header(route,titles[route].orEmpty(),go) { nav.popBackStack() }
            if (vm.access == Access.LIMITED && route in listOf("home","trash","albums","review")) {
                TextButton(request) { Text(tr("Limited access · Select more", "وصول محدود · اختر المزيد")) }
            }
            NavHost(nav, "home", Modifier.weight(1f)) {
                for (name in listOf("home","review","albums","months","duplicates","similar","bin")) {
                    composable(name) {
                        when {
                            vm.access == Access.NONE -> Permission(blocked, request, settings)
                            vm.failed -> Center { Button({ vm.resume(vm.access) }) { Text(tr("Library unavailable · Retry","تعذّر التحميل · أعد المحاولة")) } }
                            !vm.ready -> Center {
                                CircularProgressIndicator()
                                Text(tr("Preparing your library","جارٍ تجهيز المكتبة"),
                                    style = MaterialTheme.typography.titleMedium)
                            }
                            name == "home" -> Home(vm, go)
                            name == "review" -> Review(vm, go) { nav.popBackStack() }
                            name == "albums" || name == "months" -> Collections(vm, name == "months", go)
                            name == "bin" -> DeviceBin(vm)
                            else -> Scan(vm, name == "similar", go)
                        }
                    }
                }
                composable("trash") { Trash(vm, stats, settings) }
                composable("stats") { Statistics(vm, stats, go) }
                composable("settings") { SettingsScreen(vm, prefs, stats, settings, go) }
                composable("about") { About(go) }
                composable("invite") { Invite() }
                composable("streak") { Streak(vm) }
                composable("contact") { Contact() }
            }
        }
    }
}
