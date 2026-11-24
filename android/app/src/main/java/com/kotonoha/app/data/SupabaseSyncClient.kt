package com.kotonoha.app.data

import java.net.HttpURLConnection
import java.net.URL

/** Lightweight Supabase PostgREST + RPC client outline for syncing Study Groups & `user_item_srs`. */
class SupabaseSyncClient(
    private val supabaseUrl: String? = null,
    private val supabaseAnonKey: String? = null,
) {
    val isConfigured: Boolean
        get() = !supabaseUrl.isNullOrBlank() && !supabaseAnonKey.isNullOrBlank()

    fun joinGroupByShareCode(shareCode: String, accessToken: String): String {
        val endpoint = URL("${supabaseUrl!!.trimEnd('/')}/rest/v1/rpc/join_group_by_share_code")
        val conn = (endpoint.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("apikey", supabaseAnonKey)
            setRequestProperty("Authorization", "Bearer $accessToken")
            doOutput = true
        }
        conn.outputStream.use { it.write("""{"p_share_code":"$shareCode"}""".toByteArray()) }
        return conn.inputStream.bufferedReader().readText()
    }
}
