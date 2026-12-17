package ro.somnlens.wear

import android.os.Bundle
import android.os.SystemClock
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.wear.compose.navigation.SwipeDismissableNavHost
import androidx.wear.compose.navigation.composable
import androidx.wear.compose.navigation.rememberSwipeDismissableNavController
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val nights = parseNights(assets.open("nights.json").bufferedReader().use { it.readText() })
        setContent { SomnLensTheme { App(nights, session) } }
    }
}

/** One per process, so rotating, closing or reopening the screen finds the same session. */
private val session by lazy {
    SessionController(SimulatedPulse(), CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate), SystemClock::elapsedRealtime)
}

@Composable
fun App(nights: List<Night>, session: SessionController) {
    val state by session.state.collectAsState()
    val nav = rememberSwipeDismissableNavController()
    var id by rememberSaveable { mutableStateOf(nights.last().id) }
    val night = nights.first { it.id == id }
    SwipeDismissableNavHost(nav, startDestination = "azi") {
        composable("azi") {
            TodayScreen(night, latest = night == nights.last(), recording = state is SessionState.Running,
                onSession = { nav.navigate("sesiune") }, onPositions = { nav.navigate("pozitii") }, onNights = { nav.navigate("nopti") })
        }
        composable("sesiune") { SessionScreen(state, session::start, session::stop) }
        composable("pozitii") { PositionsScreen(night) }
        composable("nopti") {
            NightsScreen(nights, night) { id = it.id; nav.popBackStack() }
        }
    }
}
