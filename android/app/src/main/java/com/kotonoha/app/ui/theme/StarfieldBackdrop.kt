package com.kotonoha.app.ui.theme

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset

private data class StarPoint(
    val u: Float,
    val v: Float,
    val radius: Float,
    val alpha: Float,
)

@Composable
fun StarfieldBackdrop(modifier: Modifier = Modifier) {
    val stars = remember {
        List(120) { index ->
            val u = ((index * 7919) % 10_000) / 10_000f
            val v = ((index * 6271 + 131) % 10_000) / 10_000f
            val s = ((index * 3571 + 47) % 100) / 100f
            StarPoint(
                u = u,
                v = v,
                radius = 1.2f + s * 2.8f,
                alpha = 0.15f + s * 0.65f,
            )
        }
    }

    Box(modifier = modifier.fillMaxSize().background(HoshizoraColors.CelestialCanvas)) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            for (star in stars) {
                drawCircle(
                    color = HoshizoraColors.StarGold.copy(alpha = star.alpha),
                    radius = star.radius,
                    center = Offset(star.u * size.width, star.v * size.height),
                )
            }
        }
    }
}
