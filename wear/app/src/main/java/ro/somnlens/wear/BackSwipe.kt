package ro.somnlens.wear

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.systemGestureExclusion
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerInputChange
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChange
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.input.pointer.util.addPointerInputChange
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import kotlinx.coroutines.launch

enum class Drag { Undecided, Back, Other }

/**
 * Which gesture a drag is, from its total movement in pixels. Anything more to the right than up or down is "back",
 * so a slightly diagonal swipe still counts.
 */
fun classify(dx: Float, dy: Float, slop: Float): Drag = when {
    dx > slop && dx > abs(dy) -> Drag.Back
    abs(dy) > slop || dx < -slop -> Drag.Other
    else -> Drag.Undecided
}

/** Whether letting go now goes back: past a third of the screen, or a flick to the right. A flick to the left cancels. */
fun goesBack(dx: Float, velocity: Float, width: Float, flick: Float): Boolean =
    velocity > flick || (dx > width / 3 && velocity > -flick)

/**
 * A page that leaves when it is swiped to the right.
 *
 * The library's SwipeDismissableNavHost let the vertical list inside it win slightly diagonal swipes, so going back
 * often did nothing. This one looks at each movement before its children do (PointerEventPass.Initial).
 */
@Composable
fun BackSwipe(onBack: () -> Unit, enter: Boolean, content: @Composable () -> Unit) {
    val back by rememberUpdatedState(onBack)
    val scope = rememberCoroutineScope()
    val config = LocalConfiguration.current
    val width = with(LocalDensity.current) { config.screenWidthDp.dp.toPx() }
    val offset = remember { Animatable(if (enter) width else 0f) }
    LaunchedEffect(Unit) { if (enter) offset.animateTo(0f, tween(220)) }

    Box(
        Modifier
            .fillMaxSize()
            .systemGestureExclusion()
            .pointerInput(width) {
                awaitEachGesture {
                    val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                    val speed = VelocityTracker().apply { addPointerInputChange(down) }
                    var drag = Drag.Undecided
                    var dx = 0f
                    var dy = 0f
                    var last: PointerInputChange? = down
                    while (last != null && last.pressed && drag != Drag.Other) {
                        last = awaitPointerEvent(PointerEventPass.Initial).changes.firstOrNull { it.id == down.id } ?: break
                        speed.addPointerInputChange(last)
                        dx += last.positionChange().x
                        dy += last.positionChange().y
                        if (drag == Drag.Undecided) drag = classify(dx, dy, viewConfiguration.touchSlop)
                        if (drag == Drag.Back) {
                            last.consume() // the list and the buttons underneath no longer see this finger
                            val x = dx.coerceIn(0f, width)
                            scope.launch { offset.snapTo(x) }
                        }
                    }
                    if (drag == Drag.Back) {
                        val leave = goesBack(dx, speed.calculateVelocity().x, width, flick = 125.dp.toPx())
                        scope.launch {
                            offset.animateTo(if (leave) width else 0f, tween(160))
                            if (leave) back()
                        }
                    }
                }
            }
            .graphicsLayer {
                translationX = offset.value
                clip = offset.value > 0f
                shape = if (config.isScreenRound) CircleShape else RectangleShape
            },
    ) { content() }
}
