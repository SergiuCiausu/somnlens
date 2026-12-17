package ro.somnlens.wear

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** The expected values are the example nights checked in src/v6/core.test.js. */
class NightsTest {
    private val nights = parseNights(File("src/main/assets/nights.json").readText())

    @Test fun readsAllDemoNights() {
        assertEquals(14, nights.size)
        assertEquals(14, nights.map { it.id }.toSet().size)
        assertTrue(nights.all { it.simulated })
    }

    @Test fun latestNightMatchesTheEngine() = with(nights.last()) {
        assertEquals("15 decembrie", date)
        assertEquals("6", odi)
        assertEquals("86%", lowest)
        assertEquals("17%", backShare)
        assertEquals("15", rateBack)
        assertEquals("4,2", rateSide)
        assertTrue(comparison!!.text.contains("27% mai multe"))
    }

    @Test fun looseSensorNightHasNoScore() {
        val weak = nights.single { !it.scored }
        assertEquals("8 decembrie", weak.date)
        assertEquals("–", weak.odi)
        assertNull(weak.comparison)
        assertFalse(weak.verdict.isBlank())
    }
}
