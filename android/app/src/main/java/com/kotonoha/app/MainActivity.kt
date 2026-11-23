package com.kotonoha.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.kotonoha.app.ui.KotonohaAppShell
import com.kotonoha.app.ui.theme.HoshizoraTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            HoshizoraTheme {
                KotonohaAppShell()
            }
        }
    }
}
