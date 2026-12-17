package ro.somnlens.wear

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
import androidx.wear.compose.foundation.lazy.ScalingLazyListScope
import androidx.wear.compose.foundation.lazy.ScalingLazyListState
import androidx.wear.compose.foundation.lazy.items
import androidx.wear.compose.foundation.lazy.rememberScalingLazyListState
import androidx.wear.compose.material.Chip
import androidx.wear.compose.material.ChipDefaults
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.PositionIndicator
import androidx.wear.compose.material.Scaffold
import androidx.wear.compose.material.Text
import androidx.wear.compose.material.TimeText

/** Last night at a glance, like the Azi page. */
@Composable
fun TodayScreen(n: Night, latest: Boolean, recording: Boolean, onSession: () -> Unit, onPositions: () -> Unit, onNights: () -> Unit) = Page(mountains = true) {
    item { Title(if (latest) "Azi" else "Noaptea") }
    item { Note("Noaptea de ${n.date}" + if (n.simulated) "\ndate simulate" else "") }
    if (n.scored) {
        item { Number(n.drops, "scăderi ale oxigenului", Night6.hot) }
    } else {
        item { Number("Fără scor", "${n.usable} ore utile", Night6.warn, big = false) }
        item { Body("Pentru un scor sunt necesare ${n.minUsable} ore cu semnal bun.") }
    }
    item {
        Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Kpi(n.lowest, "Cel mai mic SpO₂", Modifier.weight(1f).fillMaxHeight())
            Kpi(n.backShare, "Timp pe spate", Modifier.weight(1f).fillMaxHeight())
        }
    }
    if (!n.scored) item { Note("${n.drops} scăderi găsite în semnalul bun") }
    item { Note("SpO₂ estimat, necalibrat\n${n.span}") }
    item { Action(if (recording) "Sesiune în curs" else "Sesiune nouă", "Puls simulat", onSession, selected = recording) }
    item { Action("Poziții", "Pe spate sau pe o parte", onPositions) }
    item { Action("Nopțile mele", "Alege noaptea", onNights) }
}

/** Back against side, then the same-position comparison from the Poziții page. */
@Composable
fun PositionsScreen(n: Night) = Page {
    item { Title("Poziții") }
    item { Body(n.verdict) }
    item { Rate("Spate", n.rateBack, n.barBack, Night6.pink) }
    item { Rate("Lateral", n.rateSide, n.barSide, Night6.blue) }
    item { Note(if (n.scored) "Scăderi pe oră petrecută în acea poziție." else "Valori orientative, din prea puțin semnal.") }
    n.comparison?.let { c ->
        item { Spacer(Modifier.height(4.dp)) }
        item { Note("Față de ${c.against}") }
        item { Body(c.text) }
        item { Note(c.sure) }
    }
    item { Note("Noaptea de ${n.date}" + if (n.simulated) "\ndate simulate" else "") }
}

@Composable
fun NightsScreen(nights: List<Night>, current: Night, onPick: (Night) -> Unit) = Page {
    item { Title("Nopțile mele") }
    items(nights.asReversed(), key = { it.id }) { n ->
        Action(n.date, if (n.scored) "${n.drops} scăderi" else "semnal slab", { onPick(n) }, selected = n == current)
    }
}

/* ---------- pieces ---------- */

/** Background, clock, scroll bar and a list whose side margins keep text inside the round screen. */
@Composable
fun Page(mountains: Boolean = false, content: ScalingLazyListScope.() -> Unit) {
    val list: ScalingLazyListState = rememberScalingLazyListState(initialCenterItemIndex = 0)
    val c = LocalConfiguration.current
    val top = (c.screenHeightDp * 0.16f).dp
    val side = (c.screenWidthDp * if (c.isScreenRound) 0.085f else 0.04f).dp
    Scaffold(
        timeText = { TimeText(Modifier.leaveWithTitle(list, top)) },
        positionIndicator = { PositionIndicator(scalingLazyListState = list) },
    ) {
        Box(Modifier.fillMaxSize().background(Night6.bg)) {
            if (mountains) Mountains()
            ScalingLazyColumn(
                modifier = Modifier.fillMaxSize(),
                state = list,
                contentPadding = PaddingValues(start = side, end = side, top = top, bottom = (c.screenHeightDp * 0.25f).dp),
                autoCentering = null, // start right under the clock instead of mid-screen
                horizontalAlignment = Alignment.CenterHorizontally,
                content = content,
            )
        }
    }
}

/** Moves the clock up together with the title. The library scrollAway assumes auto-centring, which this list does not use. */
private fun Modifier.leaveWithTitle(list: ScalingLazyListState, top: Dp) = graphicsLayer {
    val info = list.layoutInfo
    val title = info.visibleItemsInfo.firstOrNull { it.index == 0 }
    if (title == null) {
        alpha = if (info.totalItemsCount == 0) 1f else 0f
    } else {
        val y = title.unadjustedOffset - title.unadjustedSize / 2f + info.viewportSize.height / 2f
        translationY = (y - top.toPx()).coerceAtMost(0f)
    }
}

@Composable
private fun Mountains() = Box(Modifier.fillMaxSize()) {
    Image(painterResource(R.drawable.mountains), null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
    // Dark towards the bottom so text over the slopes stays readable.
    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(0f to Night6.bg.copy(alpha = .35f), .45f to Night6.bg.copy(alpha = .6f), 1f to Night6.bg.copy(alpha = .92f))))
}

@Composable
fun Title(s: String) = Text(s, Modifier.semantics { heading() }, style = MaterialTheme.typography.title3, textAlign = TextAlign.Center)

@Composable
fun Body(s: String) = Text(s, Modifier.fillMaxWidth(), style = MaterialTheme.typography.body1, textAlign = TextAlign.Center)

@Composable
fun Note(s: String, color: Color = Night6.muted) = Text(s, Modifier.fillMaxWidth(), color = color, style = MaterialTheme.typography.caption1, textAlign = TextAlign.Center)

@Composable
fun Number(value: String, label: String, color: Color, big: Boolean = true) =
    Column(Modifier.semantics(mergeDescendants = true) {}, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, color = color, style = if (big) BigNumber else MidNumber)
        Text(label, style = MaterialTheme.typography.body2, textAlign = TextAlign.Center)
    }

@Composable
private fun Kpi(value: String, label: String, modifier: Modifier) =
    Column(
        modifier.clip(RoundedCornerShape(18.dp)).background(Night6.panel).padding(horizontal = 6.dp, vertical = 8.dp).semantics(mergeDescendants = true) {},
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(value, style = MidNumber)
        Text(label, color = Night6.muted, style = MaterialTheme.typography.caption2, textAlign = TextAlign.Center)
    }

@Composable
private fun Rate(label: String, value: String, part: Float, color: Color) =
    Column(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 3.dp).semantics(mergeDescendants = true) {}) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.Bottom) {
            Text(label, style = MaterialTheme.typography.body2)
            Text("$value/h", style = MidNumber)
        }
        Box(Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)).background(Night6.track)) {
            Box(Modifier.fillMaxWidth(part).height(8.dp).clip(RoundedCornerShape(4.dp)).background(color))
        }
    }

/** The label every simulated signal carries. */
@Composable
fun Demo() = Note("DEMO · date simulate", Night6.warn)

/** The one main button of a screen: light with dark text, like .btn.pri at night in style.css. */
@Composable
fun Primary(label: String, onClick: () -> Unit, enabled: Boolean = true) =
    Chip(
        onClick = onClick,
        enabled = enabled,
        label = { Text(label, Modifier.fillMaxWidth(), textAlign = TextAlign.Center) },
        modifier = Modifier.fillMaxWidth(),
        colors = ChipDefaults.chipColors(backgroundColor = Night6.text, contentColor = Color(0xFF14152E)),
    )

@Composable
private fun Action(label: String, detail: String, onClick: () -> Unit, selected: Boolean = false) =
    Chip(
        onClick = onClick,
        label = { Text(label) },
        secondaryLabel = { Text(detail, style = MaterialTheme.typography.caption1) },
        modifier = Modifier.fillMaxWidth(),
        colors = if (selected) ChipDefaults.chipColors(backgroundColor = Color(0xFF34407F), contentColor = Night6.text, secondaryContentColor = Night6.text)
        else ChipDefaults.chipColors(backgroundColor = Night6.panel, contentColor = Night6.text, secondaryContentColor = Night6.muted),
    )
