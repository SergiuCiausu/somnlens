package ro.somnlens

import android.media.MediaPlayer
import android.util.Log
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class PublicSamplesTest {
    @Test fun offlineFixtures() {
        val instrumentation=InstrumentationRegistry.getInstrumentation()
        val assets=instrumentation.context.assets
        val names=assets.list("")!!.filter { it.endsWith(".wav.pcm") }.sorted()
        assumeTrue("Optional samples, see docs/audio-reference.md",names.isNotEmpty())
        val ctx=instrumentation.targetContext
        val folder=File(ctx.cacheDir,"audio-fixtures")
        val store=Journal(folder)
        try {
            for(name in names) {
                val data=assets.open(name).use { it.readBytes() }
                val samples=ShortArray(data.size/2)
                ByteBuffer.wrap(data).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(samples)
                val engine=Engine(Yamnet(ctx),true,store::save)
                for(i in samples.indices step 1920) engine.push(samples.copyOfRange(i,minOf(i+1920,samples.size)))
                val n=engine.stop()
                assertFalse(n.getBoolean("fallback"))
                val events=engine.events
                Log.i("SomnLensSample","$name $events")
                store.put(n)
                if(name.contains("1-19111-A-24")) {
                    val event=events.getJSONObject(0)
                    assertEquals("cough",event.getString("label"))
                    val restart=Journal(folder)
                    val key=event.getString("id")
                    val clip=restart.clip(engine.id,key)
                    val decoded=ShortArray((clip.size-44)/2)
                    ByteBuffer.wrap(clip,44,clip.size-44).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(decoded)
                    assertArrayEquals(samples.copyOf(decoded.size),decoded)
                    val player=MediaPlayer()
                    try {
                        player.setDataSource(File(folder,"${engine.id}/$key.wav").path)
                        player.prepare()
                        assertTrue(player.duration>900)
                        player.start()
                        Thread.sleep(300)
                        assertTrue(player.currentPosition>0)
                    } finally { player.release() }
                    assertTrue(restart.edit(engine.id,key,"",false,true))
                    assertFalse(File(folder,"${engine.id}/$key.wav").exists())
                }
                assertTrue(store.erase(engine.id))
            }
        } finally { folder.deleteRecursively() }
    }
}
