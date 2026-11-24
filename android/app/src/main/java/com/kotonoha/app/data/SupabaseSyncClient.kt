package com.kotonoha.app.data

import java.net.HttpURLConnection
import java.net.URL

/** Supabase PostgREST + RPC sync client wired to the Kotonoha project (`thsbeadvjfweckvnjxva`). */
class SupabaseSyncClient(
    private val supabaseUrl: String = DEFAULT_URL,
    private val publishableKey: String = DEFAULT_PUBLISHABLE_KEY,
) {
    companion object {
        const val DEFAULT_URL = "https://thsbeadvjfweckvnjxva.supabase.co"
        const val DEFAULT_PUBLISHABLE_KEY = "sb_publishable_X9jJdHarPIjMYpHysvsGAA_T1A11P9y"
    }

    /** Fetches public / subscribed `study_groups` (`apikey` header only when unauthenticated). */
    fun fetchStudyGroupsJson(accessToken: String? = null): String {
        val endpoint = URL("${supabaseUrl.trimEnd('/')}/rest/v1/study_groups?select=*")
        val conn = (endpoint.openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            setRequestProperty("apikey", publishableKey)
            if (!accessToken.isNullOrBlank()) {
                setRequestProperty("Authorization", "Bearer $accessToken")
            }
        }
        return conn.inputStream.bufferedReader().readText()
    }

    fun joinGroupByShareCode(shareCode: String, accessToken: String): String {
        val endpoint = URL("${supabaseUrl.trimEnd('/')}/rest/v1/rpc/join_group_by_share_code")
        val conn = (endpoint.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("apikey", publishableKey)
            setRequestProperty("Authorization", "Bearer $accessToken")
            doOutput = true
        }
        conn.outputStream.use { it.write("""{"p_share_code":"$shareCode"}""".toByteArray()) }
        return conn.inputStream.bufferedReader().readText()
    }
}
