package com.kotonoha.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kotonoha.app.data.KotonohaUiState
import com.kotonoha.app.ui.theme.HoshizoraColors

@Composable
fun LessonSessionScreen(
    state: KotonohaUiState,
    scopeGroupId: String?,
    onCompleteBatch: (List<String>) -> Unit,
    onClose: () -> Unit,
) {
    val batch = remember(scopeGroupId) {
        state.availableLessons(scopeGroupId).take(state.settings.lessonBatchSize)
    }
    var index by remember { mutableIntStateOf(0) }
    val current = batch.getOrNull(index)

    Column(
        modifier = Modifier.fillMaxSize().padding(20.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
            Text(
                if (batch.isEmpty()) "Lessons" else "Lesson ${index + 1} of ${batch.size}",
                color = HoshizoraColors.TierApprentice,
                fontWeight = FontWeight.SemiBold,
            )
            Spacer(Modifier.weight(1f))
            TextButton(onClick = onClose) { Text("Close", color = HoshizoraColors.Periwinkle) }
        }

        if (current != null) {
            Surface(
                color = HoshizoraColors.GlassSurface,
                shape = RoundedCornerShape(22.dp),
                border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(28.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Text(current.readings.joinToString(" / "), color = HoshizoraColors.Periwinkle, fontSize = 18.sp)
                    Text(current.word, color = HoshizoraColors.TextPrimary, fontSize = 44.sp, fontWeight = FontWeight.Medium)
                    Text(current.meanings.joinToString("; "), color = HoshizoraColors.TierApprentice, fontSize = 20.sp)
                    current.usageNote?.let {
                        Text(it, color = HoshizoraColors.StarGold, fontSize = 14.sp)
                    }
                }
            }

            Button(
                onClick = {
                    if (index + 1 < batch.size) index += 1
                    else onCompleteBatch(batch.map { it.id })
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = HoshizoraColors.TierApprentice,
                    contentColor = HoshizoraColors.CelestialCanvas,
                ),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    if (index + 1 < batch.size) "Next →" else "Unlock Apprentice I (${batch.size})",
                    fontWeight = FontWeight.SemiBold,
                )
            }
        } else {
            Text("No lessons waiting in this scope.", color = HoshizoraColors.TextSecondary)
            Spacer(Modifier.weight(1f))
        }
    }
}
