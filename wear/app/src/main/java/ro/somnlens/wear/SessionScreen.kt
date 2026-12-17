package ro.somnlens.wear

import android.os.SystemClock
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalConfiguration
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.delay

@Composable
fun SessionScreen(state: SessionState, onStart: () -> Unit, onStop: () -> Unit) = when (state) {
    is SessionState.Idle -> IdleSession(onStart)
    is SessionState.Running -> RunningSession(state, onStop)
    is SessionState.Finished -> FinishedSession(state, onStart)
}

@Composable
private fun IdleSession(onStart: () -> Unit) = Page(mountains = true) {
    item { Title("Pregătit pentru noapte") }
    item { Demo() }
    item { Body("Pulsul de aici este inventat, pentru probă.") }
    item { Primary("Începe", onStart) }
    item { Note("Telefon neconectat") }
}

@Composable
private fun RunningSession(s: SessionState.Running, onStop: () -> Unit) {
    val elapsed = elapsedSince(s.startedAt)
    val signal = signal(s, elapsed)
    val last = s.log.lastValid
    // Small watch or large text: Stop moves up, so it is visible without scrolling.
    val c = LocalConfiguration.current
    val tight = c.screenHeightDp / c.fontScale < 190
    val status: @Composable () -> Unit = { Note(signal.text, if (signal == Signal.Weak || signal == Signal.Lost) Night6.warn else Night6.muted) }
    Page {
        item { Title(if (tight) duration(elapsed) else "Sesiune · ${duration(elapsed)}") }
        if (s.simulated) item { Demo() }
        item {
            Number(
                last?.bpm?.toString() ?: "–",
                if (last == null) "bpm" else "bpm, ${age(elapsed - last.tMs)}",
                if (signal == Signal.Good) Night6.hot else Night6.muted,
                big = !tight,
            )
        }
        if (!tight) item { status() }
        // A second tap meant for "Începe" lands here, so Stop wakes up a moment later.
        item { Primary("Oprește", onStop, enabled = elapsed >= 1000) }
        if (tight) item { status() }
        item { Note("Telefon neconectat") }
    }
}

@Composable
private fun FinishedSession(s: SessionState.Finished, onStart: () -> Unit) = Page(mountains = true) {
    item { Title("Sesiune oprită") }
    if (s.simulated) item { Demo() }
    item { Number(duration(s.durationMs), "durată", Night6.text, big = false) }
    item { Body("${s.log.validPoints} din ${s.log.points} valori de puls cu contact bun") }
    item { Note("Intervale între bătăi: ${s.log.validIbi}") }
    item { Note("Sesiunea demo nu se salvează.") }
    item { Primary("Începe din nou", onStart) }
}

/** Ticks once a second, and only while the screen is visible. */
@Composable
private fun elapsedSince(startedAt: Long): Long {
    val owner = LocalLifecycleOwner.current
    var now by remember(startedAt) { mutableLongStateOf(SystemClock.elapsedRealtime()) }
    LaunchedEffect(startedAt, owner) {
        owner.lifecycle.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            while (true) {
                now = SystemClock.elapsedRealtime()
                delay(1000 - (now - startedAt) % 1000)
            }
        }
    }
    return now - startedAt
}
