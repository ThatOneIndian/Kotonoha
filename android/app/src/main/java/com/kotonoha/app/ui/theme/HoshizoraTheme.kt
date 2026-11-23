package com.kotonoha.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

object HoshizoraColors {
    val CelestialCanvas = Color(0xFF0B0C1A)
    val GlassSurface = Color(0xFF12132A)
    val ElevatedSurface = Color(0xFF161836)
    val SubtleBorder = Color(0x12FFFFFF)
    val StarGold = Color(0xFFF5E9C9)

    val Periwinkle = Color(0xFF7C9EF8)
    val RatingAgain = Color(0xFFFF3B30)
    val RatingHard = Color(0xFFFF9F0A)
    val RatingGood = Periwinkle
    val RatingEasy = Color(0xFF34C759)

    val TextPrimary = Color(0xFFF5F6FA)
    val TextSecondary = Color(0xADF5F6FA)
    val TextMuted = Color(0x66F5F6FA)
}

private val HoshizoraColorScheme = darkColorScheme(
    primary = HoshizoraColors.Periwinkle,
    onPrimary = HoshizoraColors.CelestialCanvas,
    background = HoshizoraColors.CelestialCanvas,
    onBackground = HoshizoraColors.TextPrimary,
    surface = HoshizoraColors.GlassSurface,
    onSurface = HoshizoraColors.TextPrimary,
    surfaceVariant = HoshizoraColors.ElevatedSurface,
    onSurfaceVariant = HoshizoraColors.TextSecondary,
    error = HoshizoraColors.RatingAgain,
)

@Composable
fun HoshizoraTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = HoshizoraColorScheme,
        content = content,
    )
}
