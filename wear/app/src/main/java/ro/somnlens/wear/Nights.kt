package ro.somnlens.wear

import org.json.JSONArray

/**
 * One night, ready to display. Every value is computed and rounded by src/v6/core.js and written to
 * nights.json by tools/export-demo.cjs. Nothing medical is calculated here.
 */
data class Night(
    val id: String,
    val date: String,
    val span: String,
    val simulated: Boolean,
    val scored: Boolean,
    val usable: String,
    val minUsable: String,
    val drops: String,
    val lowest: String,
    val backShare: String,
    val backHours: String,
    val rateBack: String,
    val rateSide: String,
    val barBack: Float,
    val barSide: Float,
    val verdict: String,
    val comparison: Comparison?,
)

data class Comparison(val against: String, val text: String, val sure: String)

fun parseNights(json: String): List<Night> {
    val all = JSONArray(json)
    return List(all.length()) { i ->
        val o = all.getJSONObject(i)
        Night(
            id = o.getString("id"),
            date = o.getString("date"),
            span = o.getString("span"),
            simulated = o.getBoolean("simulated"),
            scored = o.getBoolean("scored"),
            usable = o.getString("usable"),
            minUsable = o.getString("minUsable"),
            drops = o.getString("drops"),
            lowest = o.getString("lowest"),
            backShare = o.getString("backShare"),
            backHours = o.getString("backHours"),
            rateBack = o.getString("rateBack"),
            rateSide = o.getString("rateSide"),
            barBack = o.getDouble("barBack").toFloat(),
            barSide = o.getDouble("barSide").toFloat(),
            verdict = o.getString("verdict"),
            comparison = o.optJSONObject("comparison")?.let { Comparison(it.getString("against"), it.getString("text"), it.getString("sure")) },
        )
    }
}
