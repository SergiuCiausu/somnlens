package ro.somnlens

import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.time.Instant
import java.time.ZoneId
import java.util.UUID
import kotlin.math.*
import org.json.JSONArray
import org.json.JSONObject

fun interface Classifier : AutoCloseable {
    fun predict(input: FloatArray): FloatArray
    override fun close() {}
}

interface SleepStageEstimator {
    fun estimate(): String = "unavailable"
}

const val MODEL = "yamnet-1-4d8b4a53"
const val RATE = 16000
const val SIZE = 15600
private const val HOP = 7680

fun wav(pcm: ShortArray): ByteArray {
    val buf = ByteBuffer.allocate(44 + 2 * pcm.size).order(ByteOrder.LITTLE_ENDIAN)
    buf.put("RIFF".toByteArray()).putInt(buf.capacity()-8).put("WAVEfmt ".toByteArray())
    buf.putInt(16).putShort(1).putShort(1).putInt(RATE).putInt(RATE*2).putShort(2).putShort(16)
    buf.put("data".toByteArray()).putInt(pcm.size*2)
    buf.asShortBuffer().put(pcm)
    return buf.array()
}

data class Gate(val label:String, val index:Int, val on:Float, val off:Float)

class Engine(
    private var classifier: Classifier?,
    private val save: Boolean,
    private val write: (String,String,ByteArray)->Boolean,
    private val gates: List<Gate> = listOf(
        Gate("cough",42,.14f,.07f), Gate("snore",38,.22f,.10f), Gate("speech",0,.38f,.22f)
    )
) {
    val id = UUID.randomUUID().toString()
    val events = JSONArray()
    private val gaps = JSONArray()
    val night = JSONObject().put("schemaVersion",1).put("sessionId",id).put("source","phone_mic")
        .put("startedAtUtc",Instant.now().toString()).put("timeZone",ZoneId.systemDefault().id)
        .put("durationMs",0).put("validAudioMs",0).put("gaps",gaps).put("events",events)
        .put("fallback",classifier==null).put("open",true)
    private val open = mutableMapOf<String,JSONObject>()
    private val pending = mutableMapOf<String,JSONObject>()
    private val ring = ShortArray(if(save) RATE*22 else SIZE)
    private val input = FloatArray(SIZE)
    private var floor = -1.0
    private var origin = 0L
    private var count = 0L
    private var next = SIZE.toLong()
    private var last = 0L
    private var stopped = false
    var duration = 0L
        private set

    private fun hit(label:String, score:Float?, start:Long, end:Long) {
        var e = open[label]
        if(e == null || start-e.getLong("endMs")>1500) {
            e = JSONObject().put("id","e"+(events.length()+1)).put("label",label).put("startMs",start)
                .put("endMs",end).put("activeMs",end-start).put("score",score?:JSONObject.NULL)
                .put("model",if(score==null) "energy-1" else MODEL)
            open[label]=e
            events.put(e)
            if(save && !night.optBoolean("full")) pending[e.getString("id")]=e
        } else {
            e.put("activeMs",e.getLong("activeMs")+max(0L,end-max(start,e.getLong("endMs"))))
            e.put("endMs",end)
            if(score!=null) e.put("score",max(score.toDouble(),e.getDouble("score")))
        }
    }

    private fun window() {
        val from = max(0,count-SIZE)
        val start = origin+from/16
        val end = origin+count/16
        var power = 0.0
        input.fill(0f)
        for(i in from until count) {
            val x = ring[(i%ring.size).toInt()]/32768f
            input[(i-from).toInt()] = x
            power += x*x
        }
        val rms = sqrt(power/(count-from))
        val energy = floor>=0 && rms>max(.003,floor*2.7)
        floor = if(floor<0) rms else floor+(rms-floor)*if(rms>floor) .035 else .3
        val scores = try { classifier?.predict(input) } catch (_:Exception) {
            night.put("fallback",true)
            classifier?.close()
            classifier=null
            null
        }
        var found=false
        if(scores!=null) for(g in gates) {
            val threshold = if((open[g.label]?.getLong("endMs") ?: -1L)>=start) g.off else g.on
            if(scores[g.index]>=threshold) { hit(g.label,scores[g.index],start,end); found=true }
        }
        if(!found && energy) hit("other",null,start,end)
        last=count
    }

    private fun flush(final:Boolean) {
        val it=pending.iterator()
        while(it.hasNext()) {
            val (key,e)=it.next()
            val from=max(origin,e.getLong("startMs")-2000)
            val to=min(from+20000,e.getLong("endMs")+3000)
            if(!final && origin+count/16<to) continue
            it.remove()
            val first=(from-origin)*16
            val samples=ShortArray((min(count,(to-origin)*16)-first).toInt()) {
                ring[((first+it)%ring.size).toInt()]
            }
            if(write(id,key,wav(samples))) e.put("clip",true) else night.put("full",true)
        }
    }
    private fun finishPart() {
        if(count>=1600 && count-last>=1600) window()
        flush(true)
        ring.fill(0)
        input.fill(0f)
        open.clear()
        count=0; last=0; next=SIZE.toLong(); floor=-1.0
    }
    fun gap(end:Long, reason:String) {
        if(stopped || duration>=end) return
        finishPart()
        gaps.put(JSONObject().put("startMs",duration).put("endMs",end).put("reason",reason))
        origin=end; duration=end
        night.put("durationMs",end)
    }
    fun push(pcm:ShortArray) {
        if(stopped) return
        for(sample in pcm) {
            ring[(count%ring.size).toInt()]=sample
            count++
            if(count==next) { window(); next+=HOP }
        }
        val end=origin+count/16
        night.put("validAudioMs",night.getLong("validAudioMs")+end-duration).put("durationMs",end)
        duration=end
        flush(false)
    }
    fun stop():JSONObject {
        if(!stopped) {
            stopped=true
            try { finishPart(); night.put("open",false) } finally { classifier?.close() }
        }
        return night
    }
}
