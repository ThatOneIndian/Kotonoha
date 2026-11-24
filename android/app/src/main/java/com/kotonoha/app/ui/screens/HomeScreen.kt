package com.kotonoha.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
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
import com.kotonoha.app.ui.theme.HoshizoraColors

@Composable
fun HomeScreen(
    state: KotonohaUiState,
    onStartLessons: (String?) -> Unit,
    onStartReviews: (String?) -> Unit,
    onOpenImport: () -> Unit,
) {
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
            OutlinedButton(onClick = onOpenImport) {
                Text("Import", color = HoshizoraColors.Periwinkle)
            }
        }

        // Combined Active Queue
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            QueueHeroCard(
                modifier = Modifier.weight(1f),
                title = "Lessons",
                count = state.availableLessons(null).size,
                accent = HoshizoraColors.TierApprentice,
                onClick = { onStartLessons(null) },
            )
            QueueHeroCard(
                modifier = Modifier.weight(1f),
                title = "Reviews",
                count = state.dueReviews(null).size,
                accent = HoshizoraColors.Periwinkle,
                onClick = { onStartReviews(null) },
            )
        }

        Text(
            "Your Study Groups (${state.groups.size})",
            color = HoshizoraColors.TextPrimary,
            fontFamily = FontFamily.Serif,
            fontSize = 22.sp,
            fontWeight = FontWeight.SemiBold,
        )

        state.groups.forEach { group ->
            val groupLessons = state.availableLessons(group.id).size
            val groupReviews = state.dueReviews(group.id).size
            val groupTotal = state.scopedItems(group.id).size

            Surface(
                color = HoshizoraColors.GlassSurface,
                shape = RoundedCornerShape(18.dp),
                border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            "${group.jlptBadge ?: group.category.label} • ${group.progressionMode.label}",
                            color = HoshizoraColors.Periwinkle,
                            fontSize = 11.sp,
                        )
                        Spacer(Modifier.weight(1f))
                        group.shareCode?.let {
                            Text("#$it", color = HoshizoraColors.StarGold, fontSize = 11.sp)
                        }
                    }

                    Text(
                        group.name,
                        color = HoshizoraColors.TextPrimary,
                        fontFamily = FontFamily.Serif,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Text("${group.jpSubtitle} • $groupTotal words", color = HoshizoraColors.TextSecondary, fontSize = 12.sp)

                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                        Button(
                            onClick = { onStartLessons(group.id) },
                            enabled = groupLessons > 0,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = HoshizoraColors.TierApprentice,
                                contentColor = HoshizoraColors.CelestialCanvas,
                            ),
                            modifier = Modifier.weight(1f),
                        ) {
                            Text("Lessons ($groupLessons)", fontWeight = FontWeight.SemiBold)
                        }
                        Button(
                            onClick = { onStartReviews(group.id) },
                            enabled = groupReviews > 0,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = HoshizoraColors.Periwinkle,
                                contentColor = HoshizoraColors.CelestialCanvas,
                            ),
                            modifier = Modifier.weight(1f),
                        ) {
                            Text("Reviews ($groupReviews)", fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }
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
                Text("Combined", fontWeight = FontWeight.SemiBold)
            }
        }
    }
}
