package com.kotonoha.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import com.kotonoha.app.domain.SrsTier

object HoshizoraColors {
    val CelestialCanvas = Color(0xFF0B0C1A)
    val GlassSurface = Color(0xFF12132A)
    val ElevatedSurface = Color(0xFF161836)
    val SubtleBorder = Color(0x14FFFFFF)
    val StarGold = Color(0xFFF5E9C9)

    // WaniKani 5-Tier SRS Colors
    val TierLocked = Color(0x47FFFFFF)
    val TierApprentice = Color(0xFFF472B6)
    val TierGuru = Color(0xFFA855F7)
    val TierMaster = Color(0xFF7C9EF8)
    val TierEnlightened = Color(0xFF38BDF8)
    val TierBurned = StarGold

    val Periwinkle = TierMaster
    val StatusCorrect = Color(0xFF34C759)
    val StatusWrong = Color(0xFFFF3B30)

    val TextPrimary = Color(0xFFF5F6FA)
    val TextSecondary = Color(0xB3F5F6FA)
    val TextMuted = Color(0x6BF5F6FA)

    fun forTier(tier: SrsTier): Color = when (tier) {
        SrsTier.LOCKED -> TierLocked
        SrsTier.LESSON, SrsTier.APPRENTICE -> TierApprentice
        SrsTier.GURU -> TierGuru
        SrsTier.MASTER -> TierMaster
        SrsTier.ENLIGHTENED -> TierEnlightened
        SrsTier.BURNED -> TierBurned
    }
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
    error = HoshizoraColors.StatusWrong,
)

@Composable
fun HoshizoraTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = HoshizoraColorScheme,
        content = content,
    )
}
