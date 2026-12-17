package ro.somnlens

import java.io.File
import java.time.Instant
import org.junit.Assert.*
import org.junit.Test
import org.junit.Rule
import org.junit.rules.TemporaryFolder

class EngineTest {
    @get:Rule val folder=TemporaryFolder()
    private val quiet=ShortArray(SIZE)
    private fun fixed(vararg categories:Int)=Classifier { FloatArray(521).apply { categories.forEach { this[it]=.8f } } }
    private fun noWrite(id:String,key:String,bytes:ByteArray):Boolean=error("Unexpected clip $id/$key: ${bytes.size}")

    @Test fun threeWindowsMergeButGapSplits() {
        val engine=Engine(fixed(38),false,::noWrite)
        engine.push(ShortArray(SIZE+2*7680))
        assertEquals(1,engine.events.length())
        assertEquals(1935,engine.events.getJSONObject(0).getInt("activeMs"))
        engine.gap(2040,"dropped")
        engine.push(quiet)
        val n=engine.stop()
        assertEquals(2,engine.events.length())
        assertEquals(2910,n.getInt("validAudioMs"))
        assertEquals(3015,n.getInt("durationMs"))
    }
    @Test fun shortCoughAndOverlapAndStop() {
        val clips=mutableListOf<ByteArray>()
        val engine=Engine(fixed(42,0),true,{_,_,bytes->clips.add(bytes)})
        engine.push(ShortArray(4000))
        engine.stop()
        engine.stop()
        assertEquals(2,clips.size)
        assertEquals("cough",engine.events.getJSONObject(0).getString("label"))
        assertEquals("speech",engine.events.getJSONObject(1).getString("label"))
        assertEquals(8044,clips.first().size)
        assertEquals("RIFF",String(clips.first(),0,4))
    }
    @Test fun continuousAndSilence() {
        for(level in listOf(0,2000)) {
            val engine=Engine(null,false,::noWrite)
            repeat(10) { engine.push(ShortArray(16000) { level.toShort() }) }
            assertTrue(engine.stop().getBoolean("fallback"))
            assertEquals(0,engine.events.length())
        }
    }
    @Test fun relativeEnergyIsNeverCough() {
        val engine=Engine(null,false,::noWrite)
        engine.push(quiet); engine.push(ShortArray(SIZE){2000})
        engine.stop()
        assertEquals("other",engine.events.getJSONObject(0).getString("label"))
        assertTrue(engine.events.getJSONObject(0).isNull("score"))
    }
    @Test fun longEpisodeBounded() {
        var count=0
        val engine=Engine(fixed(38),true,{_,_,bytes->count++; assertEquals(640044,bytes.size); true})
        repeat(75) { engine.push(ShortArray(16000)) }
        engine.stop()
        assertEquals(1,count)
        assertTrue(engine.events.getJSONObject(0).getInt("endMs")>74000)
    }
    @Test fun quotaAndRecovery() {
        val root=folder.newFolder()
        val journal=Journal(root)
        journal.sessions(7,1)
        val engine=Engine(fixed(38,42),true,journal::save)
        repeat(25) { engine.push(ShortArray(16000)) }
        journal.put(engine.night)
        val restart=Journal(root)
        val n=restart.sessions(7).getJSONObject(0)
        assertTrue(n.getBoolean("open"))
        assertTrue(n.getBoolean("full"))
        assertEquals(2,n.getJSONArray("events").length())
        assertEquals(640044,restart.clip(engine.id,"e1").size)
        assertTrue(restart.edit(engine.id,"e1","speech",true,false))
        val e=restart.sessions(7).getJSONObject(0).getJSONArray("events").getJSONObject(0)
        assertEquals("cough",e.getString("label"))
        assertEquals("speech",e.getString("correction"))
        assertTrue(restart.edit(engine.id,"e1","",false,true))
        assertFalse(File(root,"${engine.id}/e1.wav").exists())
        assertTrue(restart.erase(engine.id))
        assertEquals(0,root.listFiles()!!.size)
    }
    @Test fun expiryAndOrphanCleanup() {
        val root=folder.newFolder()
        val store=Journal(root)
        val engine=Engine(fixed(38),true,store::save)
        engine.push(quiet)
        store.put(engine.stop().put("startedAtUtc",Instant.EPOCH.toString()))
        File(root,"${engine.id}/orphan.tmp").writeText("test")
        val n=store.sessions(7).getJSONObject(0)
        assertFalse(n.getJSONArray("events").getJSONObject(0).has("clip"))
        assertEquals(1,File(root,engine.id).listFiles()!!.size)
    }
    @Test fun eightHoursAccelerated() {
        val root=folder.newFolder()
        val store=Journal(root)
        var v=0
        val scores=FloatArray(521)
        val engine=Engine(Classifier { scores[42]=if(v++%125==0) .7f else 0f; scores },false,::noWrite)
        val block=ShortArray(16000)
        repeat(8*3600) {
            engine.push(block)
            if(it%600==0) store.put(engine.night)
        }
        store.put(engine.stop())
        val n=Journal(root).sessions(7).getJSONObject(0)
        assertEquals(28800000,n.getInt("validAudioMs"))
        assertEquals(480,n.getJSONArray("events").length())
        assertEquals(1,File(root,engine.id).listFiles()!!.size)
    }
}
