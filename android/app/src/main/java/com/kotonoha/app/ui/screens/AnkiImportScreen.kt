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
import com.kotonoha.app.domain.AnkiImporter
import com.kotonoha.app.domain.AnkiParsedNote
import com.kotonoha.app.domain.AnkiProgressMode
import com.kotonoha.app.ui.theme.HoshizoraColors

@Composable
fun AnkiImportScreen(
    onImport: (List<AnkiParsedNote>, String, AnkiProgressMode) -> Unit,
) {
    val context = LocalContext.current
    var rawTsv by remember {
        mutableStateOf(
            "約束[やくそく]\tやくそく\tPromise, appointment\t友達と約束しました。\t18\n" +
                "準備[じゅんび]\tじゅんび\tPreparation\t旅行の準備をする。\t5"
        )
    }
    var deckName by remember { mutableStateOf("Anki Imported Vocab") }
    var mode by remember { mutableStateOf(AnkiProgressMode.MAP_INTERVALS) }
    var apkgNotes by remember { mutableStateOf<List<AnkiParsedNote>?>(null) }

    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            context.contentResolver.openInputStream(uri)?.use { stream ->
                val path = uri.lastPathSegment?.lowercase().orEmpty()
                if (path.endsWith(".apkg")) {
                    apkgNotes = AnkiImporter.parseApkgStream(stream, context.cacheDir)
                } else {
                    rawTsv = stream.bufferedReader().readText()
                    apkgNotes = null
                }
            }
        }
    }

    val preview = apkgNotes ?: AnkiImporter.parseTextExport(rawTsv)

    Column(
        modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Text(
            "Import from Anki",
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
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedButton(
                    onClick = { picker.launch(arrayOf("*/*")) },
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Pick .apkg Archive or .txt/.tsv Export", color = HoshizoraColors.Periwinkle)
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = mode == AnkiProgressMode.MAP_INTERVALS,
                        onClick = { mode = AnkiProgressMode.MAP_INTERVALS },
                        label = { Text("Map Intervals") },
                    )
                    FilterChip(
                        selected = mode == AnkiProgressMode.START_IN_LESSONS,
                        onClick = { mode = AnkiProgressMode.START_IN_LESSONS },
                        label = { Text("Start in Lessons") },
                    )
                }

                OutlinedTextField(
                    value = rawTsv,
                    onValueChange = {
                        rawTsv = it
                        apkgNotes = null
                    },
                    label = { Text("Anki TSV Preview / Paste") },
                    modifier = Modifier.fillMaxWidth(),
                    minLines = 3,
                )

                Row {
                    Text("${preview.size} items ready", color = HoshizoraColors.TextSecondary)
                    Spacer(Modifier.weight(1f))
                    Button(
                        onClick = { onImport(preview, deckName, mode) },
                        enabled = preview.isNotEmpty(),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = HoshizoraColors.TierApprentice,
                            contentColor = HoshizoraColors.CelestialCanvas,
                        ),
                    ) {
                        Text("Import Deck", fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }
    }
}
