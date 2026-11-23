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
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kotonoha.app.data.KotonohaUiState
import com.kotonoha.app.domain.StudySettings
import com.kotonoha.app.ui.theme.HoshizoraColors

@Composable
fun SettingsScreen(
    state: KotonohaUiState,
    onUpdateSettings: ((StudySettings) -> StudySettings) -> Unit,
    onReset: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text(
            text = "Settings",
            color = HoshizoraColors.TextPrimary,
            fontFamily = FontFamily.Serif,
            fontSize = 30.sp,
            fontWeight = FontWeight.SemiBold,
        )

        Surface(
            color = HoshizoraColors.GlassSurface,
            shape = RoundedCornerShape(18.dp),
            border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Show Furigana on Front", color = HoshizoraColors.TextPrimary)
                    Spacer(Modifier.weight(1f))
                    Switch(
                        checked = state.settings.showFuriganaOnFront,
                        onCheckedChange = { checked ->
                            onUpdateSettings { it.copy(showFuriganaOnFront = checked) }
                        },
                    )
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Show Romaji on Back", color = HoshizoraColors.TextPrimary)
                    Spacer(Modifier.weight(1f))
                    Switch(
                        checked = state.settings.showRomaji,
                        onCheckedChange = { checked ->
                            onUpdateSettings { it.copy(showRomaji = checked) }
                        },
                    )
                }

                OutlinedButton(
                    onClick = onReset,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Reset to Seed Decks", color = HoshizoraColors.RatingAgain)
                }
            }
        }
    }
}
