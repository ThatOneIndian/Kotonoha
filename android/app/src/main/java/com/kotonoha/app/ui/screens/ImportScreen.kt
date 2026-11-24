package com.kotonoha.app.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.material3.FilterChip
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kotonoha.app.data.KotonohaUiState
import com.kotonoha.app.domain.AnkiImporter
import com.kotonoha.app.domain.AnkiParsedNote
import com.kotonoha.app.domain.AnkiProgressMode
import com.kotonoha.app.ui.theme.HoshizoraColors

@Composable
fun ImportScreen(
    state: KotonohaUiState,
    onImport: (List<AnkiParsedNote>, String, AnkiProgressMode) -> Unit,
) {
    val context = LocalContext.current
    var isHandoutMode by remember { mutableStateOf(true) }
    var targetGroupId by remember { mutableStateOf(state.groups.firstOrNull()?.id.orEmpty()) }
    var rawInput by remember {
        mutableStateOf("1 注文 ちゅうもん to order\n2 勤める つとめる to work for")
    }
    var mode by remember { mutableStateOf(AnkiProgressMode.START_IN_LESSONS) }
    var apkgNotes by remember { mutableStateOf<List<AnkiParsedNote>?>(null) }

    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            context.contentResolver.openInputStream(uri)?.use { stream ->
                val path = uri.lastPathSegment?.lowercase().orEmpty()
                if (path.endsWith(".apkg")) {
                    apkgNotes = AnkiImporter.parseApkgStream(stream, context.cacheDir)
                    isHandoutMode = false
                } else {
                    rawInput = stream.bufferedReader().readText()
                    apkgNotes = null
                }
            }
        }
    }

    val preview = apkgNotes ?: if (isHandoutMode) {
        AnkiImporter.parseClassHandout(rawInput)
    } else {
        AnkiImporter.parseTextExport(rawInput)
    }

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Text(
            "Import into Group",
            color = HoshizoraColors.TextPrimary,
            fontFamily = FontFamily.Serif,
            fontSize = 30.sp,
            fontWeight = FontWeight.SemiBold,
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(
                selected = isHandoutMode,
                onClick = { isHandoutMode = true; apkgNotes = null },
                label = { Text("Class Handout / PDF") },
            )
            FilterChip(
                selected = !isHandoutMode,
                onClick = { isHandoutMode = false },
                label = { Text("Anki (.apkg / .tsv)") },
            )
        }

        Surface(
            color = HoshizoraColors.GlassSurface,
            shape = RoundedCornerShape(18.dp),
            border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (!isHandoutMode) {
                    OutlinedButton(
                        onClick = { picker.launch(arrayOf("*/*")) },
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text("Pick .apkg Archive or .txt/.tsv Export", color = HoshizoraColors.Periwinkle)
                    }
                }

                OutlinedTextField(
                    value = rawInput,
                    onValueChange = { rawInput = it; apkgNotes = null },
                    label = { Text(if (isHandoutMode) "Paste Worksheet Rows (# 漢字 読み方 意味)" else "Anki TSV Rows") },
                    modifier = Modifier.fillMaxWidth(),
                    minLines = 4,
                )

                Row {
                    Text("${preview.size} items ready", color = HoshizoraColors.TextSecondary)
                    Spacer(Modifier.weight(1f))
                    Button(
                        onClick = {
                            val groupId = targetGroupId.ifEmpty { state.groups.firstOrNull()?.id.orEmpty() }
                            if (groupId.isNotEmpty()) onImport(preview, groupId, mode)
                        },
                        enabled = preview.isNotEmpty(),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = HoshizoraColors.TierApprentice,
                            contentColor = HoshizoraColors.CelestialCanvas,
                        ),
                    ) {
                        Text("Add to Group", fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }
    }
}
