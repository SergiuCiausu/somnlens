package ro.somnlens.wear

import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.currentTime
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class SessionTest {
    private val example = JSONObject(javaClass.getResource("/heart-batch.json")!!.readText())
    private val expected = example.getJSONObject("expected")
    private fun JSONArray.ints() = List(length()) { getInt(it) }
    private val batch = example.getJSONArray("points").let { a ->
        List(a.length()) { i ->
            val o = a.getJSONObject(i)
            PulsePoint(o.getLong("tMs"), o.getInt("bpm"), ibiMs = o.optJSONArray("ibiMs")?.ints(), ibiStatus = o.optJSONArray("ibiStatus")?.ints())
        }
    }

    @Test fun teamExampleIsCountedOnce() {
        val once = PulseLog().add(batch)
        assertEquals(expected.getInt("pulseCount"), once.validPoints)
        assertEquals(expected.getInt("validIbiCount"), once.validIbi)
        val retried = once.add(batch)
        assertEquals(expected.getInt("countAfterRetry"), retried.points)
        assertEquals(once, retried)
    }

    @Test fun partlyRepeatedBatchAddsOnlyWhatIsNew() {
        val log = PulseLog().add(batch).add(batch.drop(1) + PulsePoint(4000, 63))
        assertEquals(4, log.points)
        assertEquals(3, log.validIbi)
        assertEquals(63, log.lastValid!!.bpm)
    }

    @Test fun badBeatIntervalsAreNotCounted() {
        fun ibi(ms: List<Int>, st: List<Int>?) = PulseLog().add(listOf(PulsePoint(1000, 60, ibiMs = ms, ibiStatus = st))).validIbi
        assertEquals(1, ibi(listOf(900, 910), listOf(0, -1)))
        assertEquals("lengths differ", 0, ibi(listOf(900, 910), listOf(0)))
        assertEquals("no statuses", 0, ibi(listOf(900), null))
    }

    @Test fun lostContactKeepsTheLastValidPulse() {
        val log = PulseLog().add(batch).add(listOf(PulsePoint(4000, 0, valid = false)))
        assertEquals(64, log.lastValid!!.bpm)
        assertEquals(3000, log.lastValid!!.tMs)
        val s = SessionState.Running(0, true, log)
        assertEquals(Signal.Weak, signal(s, 5000))
        assertEquals(Signal.Lost, signal(s, 60_000))
    }

    private fun TestScope.controller(source: PulseSource = SimulatedPulse()) = SessionController(source, backgroundScope) { currentTime }

    @Test fun doubleTapStartsOneSession() = runTest {
        val c = controller()
        c.start(); runCurrent()
        val first = c.state.value
        c.start()
        assertSame(first, c.state.value)
        advanceTimeBy(9_001)
        assertEquals(9, (c.state.value as SessionState.Running).log.points)
    }

    @Test fun stopEndsItAndNothingArrivesAfter() = runTest {
        val c = controller()
        c.start(); advanceTimeBy(60_001); c.stop()
        val end = c.state.value as SessionState.Finished
        assertTrue(end.simulated)
        assertEquals(60_001, end.durationMs)
        assertEquals(60, end.log.points)
        assertTrue("contact is lost for a while", end.log.validPoints in 1..59)
        advanceTimeBy(30_000); c.stop()
        assertSame(end, c.state.value)
        c.start()
        assertEquals(0, (c.state.value as SessionState.Running).log.points)
    }

    @Test fun brokenSensorIsReported() = runTest {
        val c = controller(object : PulseSource {
            override val simulated = false
            override fun batches(elapsed: () -> Long): Flow<List<PulsePoint>> = flow { emit(batch); error("gone") }
        })
        c.start(); runCurrent()
        val s = c.state.value as SessionState.Running
        assertTrue(s.lost)
        assertFalse(s.simulated)
        assertEquals(3, s.log.points)
        assertEquals(Signal.Lost, signal(s, 3000))
    }

    @Test fun timesReadNaturally() {
        assertEquals("0:07", duration(7_900))
        assertEquals("7:05:09", duration(25_509_000))
        assertEquals("acum", age(1_000))
        assertEquals("acum 12 s", age(12_000))
        assertEquals("acum 2 min", age(125_000))
    }
}
