package com.kotonoha.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kotonoha.app.data.KotonohaUiState
import com.kotonoha.app.domain.SrsStage
import com.kotonoha.app.ui.theme.HoshizoraColors

@Composable
fun LevelsScreen(state: KotonohaUiState) {
    val levels = state.items.map { it.level }.distinct().sorted()

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            Text(
                "Levels",
                color = HoshizoraColors.TextPrimary,
                fontFamily = FontFamily.Serif,
                fontSize = 30.sp,
                fontWeight = FontWeight.SemiBold,
            )
        }

        items(levels) { level ->
            val levelItems = state.items.filter { it.level == level }
            val unlocked = levelItems.any { it.unlocked }
            val guruCount = levelItems.count { it.srsStage.code >= SrsStage.GURU_1.code }

            Surface(
                color = HoshizoraColors.GlassSurface,
                shape = RoundedCornerShape(18.dp),
                border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            if (unlocked) "Level $level" else "Level $level • Locked",
                            color = HoshizoraColors.TextPrimary,
                            fontFamily = FontFamily.Serif,
                            fontSize = 22.sp,
                        )
                        Spacer(Modifier.weight(1f))
                        Text("$guruCount/${levelItems.size} Guru+", color = HoshizoraColors.TextSecondary, fontSize = 13.sp)
                    }

                    levelItems.forEach { item ->
                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                            Text(
                                "${item.word} (${item.readings.joinToString()}) — ${item.meanings.joinToString()}",
                                color = HoshizoraColors.TextPrimary,
                                fontSize = 14.sp,
                                modifier = Modifier.weight(1f),
                            )
                            Text(
                                if (item.unlocked) item.srsStage.label else "Locked",
                                color = HoshizoraColors.forTier(item.tier),
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                    }
                }
            }
        }
    }
}
