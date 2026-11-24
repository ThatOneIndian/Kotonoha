package com.kotonoha.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kotonoha.app.data.KotonohaUiState
import com.kotonoha.app.domain.SrsStage
import com.kotonoha.app.domain.SrsTier
import com.kotonoha.app.ui.theme.HoshizoraColors

@Composable
fun HomeScreen(
    state: KotonohaUiState,
    onStartLessons: () -> Unit,
    onStartReviews: () -> Unit,
    onOpenAnki: () -> Unit,
) {
    val level1 = state.items.filter { it.level == 1 }
    val guruCount = level1.count { it.srsStage.code >= SrsStage.GURU_1.code }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text("Kotonoha • 言の葉", color = HoshizoraColors.Periwinkle, fontSize = 13.sp)
                Text(
                    "Konbanwa, ${state.settings.userName}",
                    color = HoshizoraColors.TextPrimary,
                    fontFamily = FontFamily.Serif,
                    fontSize = 28.sp,
                    fontWeight = FontWeight.SemiBold,
                )
            }
            OutlinedButton(onClick = onOpenAnki) {
                Text("Anki Import", color = HoshizoraColors.Periwinkle)
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            QueueHeroCard(
                modifier = Modifier.weight(1f),
                title = "Lessons",
                count = state.availableLessons.size,
                accent = HoshizoraColors.TierApprentice,
                onClick = onStartLessons,
            )
            QueueHeroCard(
                modifier = Modifier.weight(1f),
                title = "Reviews",
                count = state.dueReviews.size,
                accent = HoshizoraColors.Periwinkle,
                onClick = onStartReviews,
            )
        }

        Surface(
            color = HoshizoraColors.GlassSurface,
            shape = RoundedCornerShape(18.dp),
            border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row {
                    Text("Level 1 Progress", color = HoshizoraColors.TextPrimary, fontFamily = FontFamily.Serif, fontSize = 20.sp)
                    Spacer(Modifier.weight(1f))
                    Text("$guruCount/${level1.size} Guru+", color = HoshizoraColors.TextSecondary, fontSize = 13.sp)
                }
                LinearProgressIndicator(
                    progress = { if (level1.isEmpty()) 0f else guruCount.toFloat() / level1.size },
                    color = HoshizoraColors.TierGuru,
                    trackColor = HoshizoraColors.ElevatedSurface,
                    modifier = Modifier.fillMaxWidth().height(8.dp),
                )
                Text(
                    "Guru ${(state.settings.guruUnlockThreshold * 100).toInt()}% of Level 1 vocabulary to unlock Level 2.",
                    color = HoshizoraColors.TextMuted,
                    fontSize = 12.sp,
                )
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            SrsSpreadChip(Modifier.weight(1f), "Apprentice", state.tierCount(SrsTier.APPRENTICE), HoshizoraColors.TierApprentice)
            SrsSpreadChip(Modifier.weight(1f), "Guru", state.tierCount(SrsTier.GURU), HoshizoraColors.TierGuru)
            SrsSpreadChip(Modifier.weight(1f), "Master", state.tierCount(SrsTier.MASTER), HoshizoraColors.TierMaster)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            SrsSpreadChip(Modifier.weight(1f), "Enlightened", state.tierCount(SrsTier.ENLIGHTENED), HoshizoraColors.TierEnlightened)
            SrsSpreadChip(Modifier.weight(1f), "Burned", state.tierCount(SrsTier.BURNED), HoshizoraColors.TierBurned)
        }
    }
}

@Composable
private fun QueueHeroCard(
    modifier: Modifier,
    title: String,
    count: Int,
    accent: Color,
    onClick: () -> Unit,
) {
    Surface(
        modifier = modifier,
        color = HoshizoraColors.GlassSurface,
        shape = RoundedCornerShape(18.dp),
        border = BorderStroke(1.dp, accent.copy(alpha = 0.4f)),
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.Bottom) {
                Text(title, color = HoshizoraColors.TextPrimary, fontFamily = FontFamily.Serif, fontSize = 20.sp)
                Spacer(Modifier.weight(1f))
                Text("$count", color = HoshizoraColors.TextPrimary, fontSize = 24.sp, fontWeight = FontWeight.Bold)
            }
            Button(
                onClick = onClick,
                enabled = count > 0,
                colors = ButtonDefaults.buttonColors(
                    containerColor = accent,
                    contentColor = HoshizoraColors.CelestialCanvas,
                ),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Start", fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@Composable
private fun SrsSpreadChip(modifier: Modifier, label: String, count: Int, color: Color) {
    Surface(
        modifier = modifier,
        color = HoshizoraColors.GlassSurface,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Text("$count", color = HoshizoraColors.TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.Bold)
            Text(label, color = color, fontSize = 12.sp, fontWeight = FontWeight.Medium)
        }
    }
}
