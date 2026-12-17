package ro.somnlens.wear

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BackSwipeTest {
    @Test fun diagonalSwipesStillGoBack() {
        assertEquals(Drag.Back, classify(100f, 0f, 16f))
        assertEquals(Drag.Back, classify(100f, 40f, 16f))
        assertEquals(Drag.Back, classify(100f, -90f, 16f))
    }

    @Test fun scrollingAndTapsAreLeftAlone() {
        assertEquals(Drag.Other, classify(5f, 60f, 16f))
        assertEquals(Drag.Other, classify(40f, -60f, 16f))
        assertEquals(Drag.Other, classify(-60f, 0f, 16f))
        assertEquals(Drag.Undecided, classify(6f, 8f, 16f))
    }

    @Test fun releaseDecides() {
        assertTrue("past a third, held still", goesBack(200f, 0f, 454f, 250f))
        assertTrue("short flick", goesBack(60f, 900f, 454f, 250f))
        assertFalse("too short", goesBack(100f, 0f, 454f, 250f))
        assertFalse("changed their mind", goesBack(300f, -900f, 454f, 250f))
    }
}
