package ro.somnlens

import java.io.File
import java.io.FileOutputStream
import java.time.Instant
import java.util.UUID
import org.json.JSONArray
import org.json.JSONObject

/** All calls are serialized by the service or the WebView bridge. No backup directory. */
class Journal(private val root: File) {
    private var bytes=0L
    private var limit=100_000_000L
    init { check(root.isDirectory || root.mkdirs()) }
    private fun dir(id:String)=File(root,UUID.fromString(id).toString())
    private fun audio(id:String,event:String):File {
        require(event.matches(Regex("e[0-9]+")))
        return File(dir(id),"$event.wav")
    }
    private fun atomic(dest:File,data:ByteArray) {
        dest.parentFile!!.mkdirs()
        val tmp=File(dest.parentFile,dest.name+".tmp")
        try {
            FileOutputStream(tmp).use { it.write(data); it.fd.sync() }
            check(tmp.renameTo(dest))
        } finally { tmp.delete() }
    }
    fun put(n:JSONObject)=atomic(File(dir(n.getString("sessionId")),"night.json"),n.toString().toByteArray())
    private fun read(folder:File)=JSONObject(File(folder,"night.json").readText())

    fun sessions(days:Int,mb:Int=100):JSONArray {
        val result=JSONArray()
        limit=mb.coerceIn(1,250)*1_000_000L
        bytes=0
        for(folder in root.listFiles().orEmpty().filter{it.isDirectory}) {
            val file=File(folder,"night.json")
            if(!file.exists()) { folder.deleteRecursively(); continue }
            val n=read(folder)
            val expired=Instant.parse(n.getString("startedAtUtc")).isBefore(Instant.now().minusSeconds(days.coerceIn(1,30)*86400L))
            val events=n.getJSONArray("events")
            val keep=mutableSetOf(file)
            var dirty=false
            for(i in 0 until events.length()) {
                val e=events.getJSONObject(i)
                if(!e.optBoolean("clip")) continue
                val clip=audio(folder.name,e.getString("id"))
                if(expired || !clip.exists()) { e.remove("clip"); dirty=true }
                else { keep.add(clip); bytes+=clip.length() }
            }
            if(dirty) put(n)
            for(orphan in folder.listFiles().orEmpty()) if(orphan !in keep) check(orphan.delete())
            result.put(n)
        }
        return result
    }
    fun save(id:String,event:String,pcm:ByteArray):Boolean {
        if(bytes+pcm.size>limit) return false
        return runCatching { atomic(audio(id,event),pcm); bytes+=pcm.size; true }.getOrDefault(false)
    }
    fun clip(id:String,event:String)=audio(id,event).readBytes()
    fun edit(id:String,event:String,label:String,other:Boolean,remove:Boolean):Boolean {
        val n=read(dir(id))
        val events=n.getJSONArray("events")
        for(i in 0 until events.length()) {
            val e=events.getJSONObject(i)
            if(e.getString("id")!=event) continue
            if(remove) {
                val f=audio(id,event)
                if(f.exists()) check(f.delete())
                e.remove("clip")
            } else {
                require(label in setOf("cough","speech","snore","other"))
                e.put("correction",label).put("notMe",other)
            }
            put(n)
            return true
        }
        return false
    }
    fun erase(id:String):Boolean = if(id=="all") root.listFiles().orEmpty().all { it.deleteRecursively() }
        else dir(id).deleteRecursively()
}
