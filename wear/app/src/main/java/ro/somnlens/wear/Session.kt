package ro.somnlens.wear

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.launch

sealed interface SessionState {
    data object Idle : SessionState
    data class Running(val startedAt: Long, val simulated: Boolean, val log: PulseLog = PulseLog(), val lost: Boolean = false) : SessionState
    data class Finished(val durationMs: Long, val simulated: Boolean, val log: PulseLog) : SessionState
}

/**
 * Owns the one session that can exist. It lives for as long as the app process, so closing the screen does not stop it.
 * Recording through the night with the screen off still needs a foreground service, which comes with the real sensor.
 * [clock] is monotonic, in milliseconds.
 */
class SessionController(private val source: PulseSource, private val scope: CoroutineScope, private val clock: () -> Long) {
    private val mutable = MutableStateFlow<SessionState>(SessionState.Idle)
    val state: StateFlow<SessionState> = mutable.asStateFlow()
    private var job: Job? = null

    /** Called only from a tap. Does nothing if a session is already running, so a double tap starts one session. */
    fun start() {
        if (mutable.value is SessionState.Running) return
        val t0 = clock()
        mutable.value = SessionState.Running(t0, source.simulated)
        job = scope.launch {
            source.batches { clock() - t0 }
                .catch { update { it.copy(lost = true) } }
                .collect { batch -> update { it.copy(log = it.log.add(batch)) } }
        }
    }

    fun stop() {
        val now = mutable.value as? SessionState.Running ?: return
        job?.cancel()
        mutable.value = SessionState.Finished(clock() - now.startedAt, now.simulated, now.log)
    }

    private fun update(change: (SessionState.Running) -> SessionState.Running) {
        (mutable.value as? SessionState.Running)?.let { mutable.value = change(it) }
    }
}

/** 0:07, 12:30, 7:05:09 */
fun duration(ms: Long): String {
    val s = ms.coerceAtLeast(0) / 1000
    val mmss = "%d:%02d".format(s / 60 % 60, s % 60)
    return if (s >= 3600) "%d:%02d:%02d".format(s / 3600, s / 60 % 60, s % 60) else mmss
}

/** How old the last valid pulse is, in words. */
fun age(ms: Long): String {
    val s = ms.coerceAtLeast(0) / 1000
    return when {
        s < 2 -> "acum"
        s < 60 -> "acum $s s"
        else -> "acum ${s / 60} min"
    }
}

enum class Signal(val text: String) {
    Searching("Caut pulsul"), Good("Puls activ"), Weak("Contact slab"), Lost("Senzor deconectat")
}

fun signal(s: SessionState.Running, elapsedMs: Long): Signal {
    val latest = s.log.latest
    return when {
        s.lost -> Signal.Lost
        latest == null -> if (elapsedMs > SILENT_MS) Signal.Lost else Signal.Searching
        elapsedMs - latest.tMs > SILENT_MS -> Signal.Lost
        !latest.valid -> Signal.Weak
        else -> Signal.Good
    }
}

/** No batch for this long means the source went quiet. Display only. */
private const val SILENT_MS = 15_000L
