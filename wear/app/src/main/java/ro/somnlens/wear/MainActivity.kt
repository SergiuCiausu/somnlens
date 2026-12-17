package ro.somnlens.wear

import android.os.Bundle
import android.os.SystemClock
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.wear.compose.foundation.ExperimentalWearFoundationApi
import androidx.wear.compose.foundation.HierarchicalFocusCoordinator
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val nights = parseNights(assets.open("nights.json").bufferedReader().use { it.readText() })
        setContent { SomnLensTheme { App(nights, session, onExit = ::finish) } }
    }
}

/** One per process, so rotating, closing or reopening the screen finds the same session. */
private val session by lazy {
    SessionController(SimulatedPulse(), CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate), SystemClock::elapsedRealtime)
}

private enum class Over { Session, Positions, Nights }

/** Azi, with at most one page over it. Azi stays in place underneath, so it shows through while a page is swiped away. */
@OptIn(ExperimentalWearFoundationApi::class)
@Composable
fun App(nights: List<Night>, session: SessionController, onExit: () -> Unit) {
    val state by session.state.collectAsState()
    var id by rememberSaveable { mutableStateOf(nights.last().id) }
    var over by rememberSaveable { mutableStateOf<Over?>(null) }
    val night = nights.first { it.id == id }
    val close = { over = null }

    Box(Modifier.fillMaxSize()) {
        // While covered, Azi gives up the rotating crown and is hidden from screen readers.
        Box(if (over == null) Modifier else Modifier.clearAndSetSemantics {}) {
            HierarchicalFocusCoordinator({ over == null }) {
                BackSwipe(onExit, enter = false) {
                    TodayScreen(
                        night, latest = night == nights.last(), recording = state is SessionState.Running,
                        onSession = { over = Over.Session }, onPositions = { over = Over.Positions }, onNights = { over = Over.Nights },
                    )
                }
            }
        }
        over?.let { page ->
            key(page) {
                HierarchicalFocusCoordinator({ true }) {
                    BackSwipe(close, enter = true) {
                        when (page) {
                            Over.Session -> SessionScreen(state, session::start, session::stop)
                            Over.Positions -> PositionsScreen(night)
                            Over.Nights -> NightsScreen(nights, night) { id = it.id; close() }
                        }
                    }
                }
            }
        }
    }
    BackHandler(enabled = over != null, onBack = close)
}
