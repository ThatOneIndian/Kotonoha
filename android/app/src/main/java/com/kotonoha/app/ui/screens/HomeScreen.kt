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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kotonoha.app.data.KotonohaUiState
import com.kotonoha.app.ui.theme.HoshizoraColors

@Composable
fun HomeScreen(
    state: KotonohaUiState,
    onStartStudy: (String) -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text(
            text = "Kotonoha • 言の葉",
            color = HoshizoraColors.Periwinkle,
            fontSize = 13.sp,
            fontWeight = FontWeight.Medium,
        )
        Text(
            text = "Konbanwa, ${state.settings.userName}",
            color = HoshizoraColors.TextPrimary,
            fontFamily = FontFamily.Serif,
            fontSize = 30.sp,
            fontWeight = FontWeight.SemiBold,
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            MetricTile(Modifier.weight(1f), "DUE NOW", "${state.totalDueCount}")
            MetricTile(Modifier.weight(1f), "CARDS", "${state.cards.size}")
            MetricTile(Modifier.weight(1f), "REVIEWS", "${state.totalReviews}")
        }

        Surface(
            color = HoshizoraColors.GlassSurface,
            shape = RoundedCornerShape(18.dp),
            border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(18.dp)) {
                Text(
                    text = "Daily Study Queue",
                    color = HoshizoraColors.TextPrimary,
                    fontFamily = FontFamily.Serif,
                    fontSize = 22.sp,
                    fontWeight = FontWeight.SemiBold,
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    text = "Review due Japanese flashcards across ${state.decks.size} decks.",
                    color = HoshizoraColors.TextSecondary,
                    fontSize = 14.sp,
                )
                Spacer(Modifier.height(14.dp))
                Button(
                    onClick = { onStartStudy("all") },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = HoshizoraColors.Periwinkle,
                        contentColor = HoshizoraColors.CelestialCanvas,
                    ),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Study All Due (${state.totalDueCount})", fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }
}

@Composable
private fun MetricTile(modifier: Modifier, label: String, value: String) {
    Surface(
        modifier = modifier,
        color = HoshizoraColors.GlassSurface,
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Text(value, color = HoshizoraColors.TextPrimary, fontSize = 22.sp, fontWeight = FontWeight.SemiBold)
            Text(label, color = HoshizoraColors.TextMuted, fontSize = 11.sp)
        }
    }
}
