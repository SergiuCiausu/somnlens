package ro.somnlens

import android.Manifest
import android.annotation.SuppressLint
import android.app.*
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.media.*
import android.os.*
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.MessageDigest
import kotlin.math.*
import kotlinx.coroutines.*
import kotlinx.coroutines.channels.Channel
import org.json.JSONObject
import org.tensorflow.lite.Interpreter

class Yamnet(context:Context):Classifier {
    private val runner:Interpreter
    private val output=Array(1){FloatArray(521)}
    init {
        val bytes=context.assets.open("yamnet.tflite").use { it.readBytes() }
        val sum=MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }
        check(sum=="4d8b4a53282dc83ef04e3e7dbc4fbc98082e34e44ed798e16c3a0cdd4c584faf")
        val buffer=ByteBuffer.allocateDirect(bytes.size).order(ByteOrder.nativeOrder())
        buffer.put(bytes).rewind()
        runner=Interpreter(buffer,Interpreter.Options().setNumThreads(1))
        check(runner.getInputTensor(0).shape().contentEquals(intArrayOf(SIZE)))
        check(runner.getOutputTensor(0).shape().contentEquals(intArrayOf(1,521)))
    }
    override fun predict(input:FloatArray):FloatArray {
        runner.run(input,output)
        return output[0]
    }
    override fun close()=runner.close()
}

fun Context.journal()=Journal(File(noBackupFilesDir,"nights"))

object Recording {
    @Volatile var state=JSONObject().put("running",false)
    val running get()=state.optBoolean("running")
    fun finish(error:String?=null,id:String?=null) {
        state=JSONObject().put("running",false).put("error",error).put("id",id)
    }
}

private data class Block(val start:Long,val pcm:ShortArray,val reason:String)

class NightService:Service() {
    private val scope=CoroutineScope(SupervisorJob()+Dispatchers.IO)
    @Volatile private var stopRequested=false
    private var active=false
    override fun onBind(intent:Intent?)=null
    override fun onStartCommand(intent:Intent?,flags:Int,startId:Int):Int {
        if(intent?.action!="start") {
            stopRequested=true
            if(!active) stopSelf()
            return START_NOT_STICKY
        }
        if(active) return START_NOT_STICKY
        active=true
        val nm=getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("audio","Analiză audio",NotificationManager.IMPORTANCE_LOW))
        val pi=PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        val launch=PendingIntent.getActivity(this,0,Intent(this,MainActivity::class.java),pi)
        val stop=PendingIntent.getService(this,1,Intent(this,NightService::class.java).setAction("stop"),pi)
        val notification=Notification.Builder(this,"audio").setContentTitle("SomnLens · Microfon activ")
            .setContentText("Analiză locală").setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true).setContentIntent(launch)
            .addAction(Notification.Action.Builder(null,"Oprește",stop).build()).build()
        try {
            startForeground(1,notification,ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
        } catch (_:Exception) {
            Recording.finish("Accesul la microfon a fost revocat.")
            stopSelf()
            return START_NOT_STICKY
        }
        scope.launch {
            val wake=getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"SomnLens:audio")
            var error:String?=null
            var id:String?=null
            try {
                wake.acquire(12*3600_000L)
                id=capture(intent,nm.areNotificationsEnabled())
            } catch (_:SecurityException) { error="Accesul la microfon a fost revocat." }
              catch (_:Exception) { error="Analiză întreruptă. Verifică microfonul, stocarea și jurnalul." }
            finally {
                if(wake.isHeld) wake.release()
                withContext(NonCancellable+Dispatchers.Main) {
                    stopForeground(STOP_FOREGROUND_REMOVE)
                    stopSelf()
                    Recording.finish(error,id)
                }
            }
        }
        return START_NOT_STICKY
    }

    @SuppressLint("MissingPermission")
    private suspend fun capture(options:Intent,notifications:Boolean):String?=coroutineScope {
        val test=options.getBooleanExtra("test",false)
        val save=!test && options.getBooleanExtra("save",false)
        val store=journal()
        if(!test) store.sessions(options.getIntExtra("days",7),options.getIntExtra("limit",100))
        val channel=Channel<Block>(24)
        val mono=AudioFormat.CHANNEL_IN_MONO
        val format=AudioFormat.ENCODING_PCM_16BIT
        val rec=AudioRecord(MediaRecorder.AudioSource.MIC,RATE,mono,format,
            max(32000,AudioRecord.getMinBufferSize(RATE,mono,format)*4))
        try {
            check(rec.state==AudioRecord.STATE_INITIALIZED && rec.sampleRate==RATE)
            val model=if(test) null else runCatching { Yamnet(this@NightService) }.getOrNull()
            val engine=if(test) null else Engine(model,save,store::save)
            val t0=SystemClock.elapsedRealtime()
            fun elapsed()=SystemClock.elapsedRealtime()-t0
            var issue:String?=null
            var lastEnd=0L
            val consumer=launch(Dispatchers.Default) {
                if(engine==null) return@launch
                var checkpoint=0L
                store.put(engine.night)
                for(block in channel) {
                    engine.gap(block.start,block.reason)
                    engine.push(block.pcm)
                    if(engine.duration-checkpoint>=10000) {
                        store.put(engine.night)
                        checkpoint=engine.duration
                    }
                }
            }
            try {
                rec.startRecording()
                check(rec.recordingState==AudioRecord.RECORDSTATE_RECORDING)
                var reason="input_lost"
                while(isActive && !stopRequested && (!test || elapsed()<4000)) {
                    val samples=ShortArray(1920)
                    val read=rec.read(samples,0,samples.size)
                    val now=elapsed()
                    if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED) {
                        issue="Accesul la microfon a fost revocat."
                        break
                    }
                    if(read<=0) { issue="Microfon deconectat. Sesiune întreruptă."; break }
                    val silenced=rec.activeRecordingConfiguration?.isClientSilenced==true ||
                        getSystemService(AudioManager::class.java).isMicrophoneMute
                    val rms=sqrt(samples.sumOf { it.toDouble()*it }/read)/32768
                    if(silenced) reason="input_lost"
                    if(!test && !silenced) {
                        val candidate=now-read/16
                        val start=if(reason!="ok" || candidate-lastEnd>250) max(lastEnd,candidate) else lastEnd
                        val block=Block(start,if(read==samples.size) samples else samples.copyOf(read),
                            if(reason=="dropped") reason else "input_lost")
                        if(channel.trySend(block).isSuccess) { lastEnd=start+read/16; reason="ok" }
                        else reason="dropped"
                    }
                    Recording.state=JSONObject().put("running",true).put("test",test).put("saving",save)
                        .put("paused",silenced).put("durationMs",now).put("level",rms)
                        .put("full",engine?.night?.optBoolean("full")?:false)
                        .put("fallback",engine?.night?.optBoolean("fallback")?:false)
                        .put("notice",if(notifications) "" else "Notificări oprite. Oprește din aplicație.")
                }
            } finally {
                runCatching { rec.stop() }
                channel.close()
                withContext(NonCancellable) {
                    consumer.join()
                    if(engine!=null) {
                        val end=elapsed()
                        if(end-engine.duration>250) engine.gap(end,"input_lost")
                        store.put(engine.stop().put("issue",issue))
                    }
                }
            }
            engine?.id
        } finally { rec.release() }
    }
    override fun onDestroy() {
        stopRequested=true
        scope.cancel()
        super.onDestroy()
    }
}
