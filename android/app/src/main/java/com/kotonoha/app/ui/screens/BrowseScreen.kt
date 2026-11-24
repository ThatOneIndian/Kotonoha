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
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kotonoha.app.data.KotonohaUiState
import com.kotonoha.app.ui.theme.HoshizoraColors

@Composable
fun BrowseScreen(state: KotonohaUiState) {
    var query by rememberSaveable { mutableStateOf("") }
    val filtered = state.items.filter { item ->
        val q = query.trim()
        q.isEmpty() ||
            item.word.contains(q, ignoreCase = true) ||
            item.readings.any { it.contains(q, ignoreCase = true) } ||
            item.meanings.any { it.contains(q, ignoreCase = true) }
    }

    Column(
        modifier = Modifier.fillMaxSize().padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            "Vocabulary",
            color = HoshizoraColors.TextPrimary,
            fontFamily = FontFamily.Serif,
            fontSize = 30.sp,
            fontWeight = FontWeight.SemiBold,
        )

        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Search word, reading, or meaning") },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
        )

        LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(filtered, key = { it.id }) { item ->
                Surface(
                    color = HoshizoraColors.GlassSurface,
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text(item.readings.joinToString(" / "), color = HoshizoraColors.Periwinkle, fontSize = 12.sp)
                            Text(item.word, color = HoshizoraColors.TextPrimary, fontSize = 22.sp, fontWeight = FontWeight.Medium)
                            Text(item.meanings.joinToString(", "), color = HoshizoraColors.TextSecondary, fontSize = 14.sp)
                        }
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
