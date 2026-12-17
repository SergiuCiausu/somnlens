package ro.somnlens

import android.Manifest.permission.*
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager.PERMISSION_GRANTED
import android.os.Build
import android.os.Bundle
import android.util.Base64
import android.webkit.*
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.fillMaxSize
import androidx.core.view.WindowCompat
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import org.json.JSONObject

class MainActivity: ComponentActivity() {
    private lateinit var web: WebView
    private var request:Intent?=null
    private var export:String?=null
    private val permissions=registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if(checkSelfPermission(RECORD_AUDIO)!=PERMISSION_GRANTED) {
            request=null
            Recording.finish("Microfon blocat. Permite accesul din setările aplicației sau încearcă demo-ul.")
        } else web.post { startIfVisible() }
    }
    private val saveJson=registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri->
        val data=export
        export=null
        if(uri!=null && data!=null) runCatching {
            checkNotNull(contentResolver.openOutputStream(uri)).bufferedWriter().use { it.write(data) }
        }.onFailure { web.evaluateJavascript("toast('Exportul a eșuat.')",null) }
    }
    private fun startIfVisible() {
        val intent=request ?: return
        if(!lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
            request=null
            Recording.finish("Deschide aplicația pentru a porni microfonul.")
            return
        }
        request=null
        try { startForegroundService(intent) }
        catch (_:Exception) { Recording.finish("Serviciul de microfon nu a putut porni.") }
    }
    private inner class Host {
        @JavascriptInterface fun state()=Recording.state.toString()
        @JavascriptInterface fun start(save:Boolean,test:Boolean,days:Int,limit:Int) {
            if(Recording.running) return
            Recording.state=JSONObject().put("running",true).put("pending",true).put("test",test)
            runOnUiThread {
                if(!lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
                    Recording.finish("Deschide aplicația pentru a porni microfonul.")
                    return@runOnUiThread
                }
                request=Intent(this@MainActivity,NightService::class.java).setAction("start")
                    .putExtra("save",save).putExtra("test",test).putExtra("days",days).putExtra("limit",limit)
                val missing=mutableListOf<String>()
                if(checkSelfPermission(RECORD_AUDIO)!=PERMISSION_GRANTED) missing.add(RECORD_AUDIO)
                if(Build.VERSION.SDK_INT>=33 && !test && checkSelfPermission(POST_NOTIFICATIONS)!=PERMISSION_GRANTED)
                    missing.add(POST_NOTIFICATIONS)
                if(missing.isEmpty()) startIfVisible() else permissions.launch(missing.toTypedArray())
            }
        }
        @JavascriptInterface fun stop() {
            runOnUiThread {
                if(request!=null) { request=null; Recording.finish() }
                else if(Recording.running) startService(Intent(this@MainActivity,NightService::class.java).setAction("stop"))
            }
        }
        @JavascriptInterface fun sessions(days:Int)=if(Recording.running) "[]" else
            runCatching { journal().sessions(days).toString() }.getOrDefault("null")
        @JavascriptInterface fun clip(id:String,event:String)=runCatching {
            Base64.encodeToString(journal().clip(id,event),Base64.NO_WRAP)
        }.getOrDefault("")
        @JavascriptInterface fun edit(id:String,event:String,label:String,other:Boolean,remove:Boolean)=
            !Recording.running && runCatching { journal().edit(id,event,label,other,remove) }.getOrDefault(false)
        @JavascriptInterface fun erase(id:String)=!Recording.running && runCatching { journal().erase(id) }.getOrDefault(false)
        @JavascriptInterface fun exportJson(data:String) {
            runOnUiThread { export=data; saveJson.launch("somnlens-audio.json") }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState:Bundle?) {
        super.onCreate(savedInstanceState)
        window.setBackgroundDrawable(android.graphics.drawable.ColorDrawable(0xff080917.toInt()))
        WindowCompat.getInsetsController(window,window.decorView).apply {
            isAppearanceLightStatusBars=false
            isAppearanceLightNavigationBars=false
        }
        val local="https://somnlens.invalid/"
        web=WebView(this).apply {
            settings.javaScriptEnabled=true
            settings.domStorageEnabled=true
            settings.allowFileAccess=false
            settings.allowContentAccess=false
            settings.blockNetworkLoads=true
            webViewClient=object:WebViewClient() {
                override fun shouldOverrideUrlLoading(view:WebView,req:WebResourceRequest)=
                    req.url.toString().substringBefore('#')!=local
                override fun shouldInterceptRequest(view:WebView,req:WebResourceRequest):WebResourceResponse {
                    if(req.isForMainFrame && req.url.toString().substringBefore('#')==local)
                        return WebResourceResponse("text/html","utf-8",assets.open("index.html"))
                    return WebResourceResponse("text/plain","utf-8",null)
                }
            }
            addJavascriptInterface(Host(),"SomnHost")
            loadUrl(local+"#sunete")
        }
        setContent {
            BackHandler { if(web.canGoBack()) web.goBack() else moveTaskToBack(true) }
            AndroidView(factory={web},modifier=Modifier.fillMaxSize().safeDrawingPadding())
        }
    }
    override fun onDestroy() {
        if(request!=null) Recording.finish("Pornirea a fost anulată.")
        web.destroy()
        super.onDestroy()
    }
}
