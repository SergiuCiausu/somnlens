package ro.somnlens

import android.webkit.WebView
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.core.app.ActivityScenario
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class OfflineTest {
    @Test fun bundledYamnetScoresSilence() {
        val ctx=InstrumentationRegistry.getInstrumentation().targetContext
        Yamnet(ctx).use { model ->
            val scores=model.predict(FloatArray(SIZE))
            assertEquals(521,scores.size)
            assertTrue(scores[42]<.14f && scores[38]<.22f && scores[0]<.38f)
        }
    }
    @Test fun demoOpensWithoutMicrophone() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            fun eval(code:String):String {
                val result=LinkedBlockingQueue<String>()
                scenario.onActivity { activity ->
                    val view=MainActivity::class.java.getDeclaredField("web").apply { isAccessible=true }.get(activity) as WebView
                    view.evaluateJavascript(code) { result.offer(it?:"") }
                }
                return result.poll(5,TimeUnit.SECONDS)?:""
            }
            for(i in 0..60) {
                if(eval("!!document.querySelector('[data-try]')")=="true") break
                Thread.sleep(250)
            }
            eval("document.querySelector('[data-try]').click()")
            assertEquals("3",eval("document.querySelectorAll('[data-event]').length"))
            assertTrue(eval("document.body.innerText").contains("DEMO"))
            assertFalse(Recording.running)
        }
    }
}
