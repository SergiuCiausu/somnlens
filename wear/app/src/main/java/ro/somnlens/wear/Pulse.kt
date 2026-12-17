package ro.somnlens.wear

import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * One reading. [tMs] is when it was measured, from the start of the session, not when its batch arrived.
 * [valid] is the source's own verdict (contact, movement). Adapters translate the sensor's status codes into it.
 */
data class PulsePoint(
    val tMs: Long,
    val bpm: Int,
    val valid: Boolean = true,
    val ibiMs: List<Int>? = null,
    val ibiStatus: List<Int>? = null,
)

/** Where pulse comes from. The real watch sensor will be a second implementation of this. */
interface PulseSource {
    val simulated: Boolean

    /** Batches for one session. [elapsed] is monotonic time since its start. Cancelling the collector stops the sensor. */
    fun batches(elapsed: () -> Long): Flow<List<PulsePoint>>
}

/** Made-up pulse for the demo: 1 Hz, in batches of three, with a short loss of contact every 45 seconds. */
class SimulatedPulse : PulseSource {
    override val simulated = true

    override fun batches(elapsed: () -> Long): Flow<List<PulsePoint>> = flow {
        while (true) {
            delay(BATCH_MS)
            val end = elapsed() / 1000 * 1000
            emit(batch(end))
        }
    }

    fun batch(endMs: Long): List<PulsePoint> {
        val points = listOf(endMs - 2000, endMs - 1000, endMs).filter { it > 0 }.map { t ->
            val s = t / 1000
            PulsePoint(t, bpm = (58 + 4 * sin(s / 17.0) + 1.6 * sin(s / 5.0)).roundToInt(), valid = s % 45 !in 30..37)
        }
        val first = points.firstOrNull() ?: return points
        if (!first.valid) return points
        val beats = List(3) { 60_000 / first.bpm + (it - 1) * 12 }
        return listOf(first.copy(ibiMs = beats, ibiStatus = beats.map { IBI_OK })) + points.drop(1)
    }

    private companion object { const val BATCH_MS = 3000L }
}

const val IBI_OK = 0

/** What a session has received so far. Immutable, so the screen can simply watch the latest one. */
data class PulseLog(
    val points: Int = 0,
    val validPoints: Int = 0,
    val validIbi: Int = 0,
    val latest: PulsePoint? = null,
    val lastValid: PulsePoint? = null,
) {
    /**
     * Adds a batch. Readings not newer than the latest one are repeats of a batch already received and are ignored.
     * Beat intervals are read once, from the first point, and only if every interval has its status.
     */
    fun add(batch: List<PulsePoint>): PulseLog {
        val fresh = batch.filter { latest == null || it.tMs > latest.tMs }.distinctBy { it.tMs }.sortedBy { it.tMs }
        if (fresh.isEmpty()) return this
        val head = batch.first()
        val beats = head.ibiMs.orEmpty()
        val status = head.ibiStatus.orEmpty()
        val okBeats = if (head in fresh && beats.size == status.size) status.count { it == IBI_OK } else 0
        return PulseLog(
            points = points + fresh.size,
            validPoints = validPoints + fresh.count { it.valid },
            validIbi = validIbi + okBeats,
            latest = fresh.last(),
            lastValid = fresh.lastOrNull { it.valid } ?: lastValid,
        )
    }
}
