package ro.somnlens.wear

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material.Colors
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.Typography

/** The colours of `body.night` in src/v6/style.css. */
object Night6 {
    val bg = Color(0xFF080917)
    val text = Color(0xFFF1F1FB)
    val muted = Color(0xFFA6AACB)
    val panel = Color(0xE61A1C40)
    val track = Color(0xFF2A2D55)
    val blue = Color(0xFF5B7CFA)
    val pink = Color(0xFFE0568F)
    val hot = Color(0xFFFF8FB8)
    val warn = Color(0xFFF3BD72)
}

@OptIn(ExperimentalTextApi::class)
private fun family(res: Int) = FontFamily(
    listOf(FontWeight.Normal, FontWeight.Medium, FontWeight.SemiBold).map {
        Font(res, it, variationSettings = FontVariation.Settings(FontVariation.weight(it.weight)))
    },
)

private val sans = family(R.font.zalando_sans)
private val expanded = family(R.font.zalando_sans_expanded)

val BigNumber = TextStyle(fontFamily = expanded, fontWeight = FontWeight.Medium, fontSize = 46.sp, lineHeight = 48.sp, letterSpacing = (-0.05).em)
val MidNumber = TextStyle(fontFamily = expanded, fontWeight = FontWeight.Medium, fontSize = 22.sp, lineHeight = 26.sp, letterSpacing = (-0.05).em)

@Composable
fun SomnLensTheme(content: @Composable () -> Unit) = MaterialTheme(
    colors = Colors(
        primary = Night6.blue, secondary = Night6.pink, background = Night6.bg, surface = Night6.panel,
        onPrimary = Night6.text, onSecondary = Night6.text, onBackground = Night6.text,
        onSurface = Night6.text, onSurfaceVariant = Night6.muted,
    ),
    typography = Typography(
        defaultFontFamily = sans,
        title3 = TextStyle(fontFamily = expanded, fontWeight = FontWeight.Medium, fontSize = 16.sp, lineHeight = 20.sp, letterSpacing = (-0.04).em),
        body1 = TextStyle(fontFamily = sans, fontSize = 15.sp, lineHeight = 20.sp),
        body2 = TextStyle(fontFamily = sans, fontSize = 14.sp, lineHeight = 18.sp),
        button = TextStyle(fontFamily = sans, fontWeight = FontWeight.Medium, fontSize = 15.sp, lineHeight = 19.sp),
        caption1 = TextStyle(fontFamily = sans, fontSize = 13.sp, lineHeight = 17.sp),
        caption2 = TextStyle(fontFamily = sans, fontSize = 12.sp, lineHeight = 16.sp),
    ),
    content = content,
)
