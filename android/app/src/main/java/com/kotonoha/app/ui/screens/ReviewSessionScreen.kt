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
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kotonoha.app.data.KotonohaUiState
import com.kotonoha.app.domain.AnswerVerdict
import com.kotonoha.app.domain.KanaIme
import com.kotonoha.app.domain.PromptKind
import com.kotonoha.app.domain.SrsStage
import com.kotonoha.app.domain.VocabItem
import com.kotonoha.app.ui.theme.HoshizoraColors

private data class PromptEntry(val item: VocabItem, val kind: PromptKind)

@Composable
fun ReviewSessionScreen(
    state: KotonohaUiState,
    scopeGroupId: String?,
    onSubmitReview: (String, Int) -> Pair<SrsStage, SrsStage>?,
    onClose: () -> Unit,
) {
    val queue = remember(scopeGroupId) {
        mutableStateListOf<PromptEntry>().apply {
            state.dueReviews(scopeGroupId).forEach { item ->
                add(PromptEntry(item, PromptKind.READING))
                add(PromptEntry(item, PromptKind.MEANING))
            }
        }
    }
    val halvesDone = remember { mutableStateMapOf<String, Int>() }
    val mistakes = remember { mutableStateMapOf<String, Int>() }

    var input by remember { mutableStateOf("") }
    var feedback by remember { mutableStateOf<String?>(null) }
    var answered by remember { mutableStateOf(false) }
    var wasCorrect by remember { mutableStateOf(false) }

    val current = queue.firstOrNull()

    Column(
        modifier = Modifier.fillMaxSize().padding(20.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
            Text("${queue.size} prompts remaining", color = HoshizoraColors.TextSecondary)
            Spacer(Modifier.weight(1f))
            TextButton(onClick = onClose) { Text("Wrap Up", color = HoshizoraColors.Periwinkle) }
        }

        if (current == null) {
            Surface(
                color = HoshizoraColors.GlassSurface,
                shape = RoundedCornerShape(20.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(28.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("Reviews Complete!", color = HoshizoraColors.TextPrimary, fontSize = 24.sp)
                    Button(onClick = onClose, modifier = Modifier.padding(top = 12.dp)) { Text("Return") }
                }
            }
            Spacer(Modifier.weight(1f))
        } else {
            Surface(
                color = HoshizoraColors.GlassSurface,
                shape = RoundedCornerShape(22.dp),
                border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Text(current.item.word, color = HoshizoraColors.TextPrimary, fontSize = 44.sp, fontWeight = FontWeight.Medium)
                    Text(
                        if (current.kind == PromptKind.READING) "READING (かな)" else "MEANING (ENGLISH)",
                        color = if (current.kind == PromptKind.READING) HoshizoraColors.TierGuru else HoshizoraColors.Periwinkle,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp,
                    )
                    OutlinedTextField(
                        value = input,
                        onValueChange = { raw ->
                            input = if (current.kind == PromptKind.READING) KanaIme.toHiragana(raw) else raw
                        },
                        placeholder = {
                            Text(if (current.kind == PromptKind.READING) "答え (romaji → かな)" else "English meaning")
                        },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    feedback?.let { Text(it, color = if (wasCorrect) HoshizoraColors.StatusCorrect else HoshizoraColors.StarGold) }
                }
            }

            Button(
                onClick = {
                    if (answered) {
                        val finished = queue.removeAt(0)
                        if (!wasCorrect) queue.add(finished)
                        input = ""
                        feedback = null
                        answered = false
                    } else {
                        val verdict = if (current.kind == PromptKind.READING) {
                            KanaIme.evaluateReading(input, current.item.readings)
                        } else {
                            KanaIme.evaluateMeaning(input, current.item.meanings, current.item.userSynonyms)
                        }
                        when (verdict) {
                            is AnswerVerdict.Shake -> feedback = verdict.hint
                            AnswerVerdict.Correct -> {
                                answered = true
                                wasCorrect = true
                                val done = (halvesDone[current.item.id] ?: 0) + 1
                                halvesDone[current.item.id] = done
                                feedback = if (done >= 2) {
                                    val stages = onSubmitReview(current.item.id, mistakes[current.item.id] ?: 0)
                                    stages?.let { (_, next) -> "Correct! → ${next.label}" } ?: "Correct!"
                                } else {
                                    "Correct!"
                                }
                            }
                            AnswerVerdict.Incorrect -> {
                                answered = true
                                wasCorrect = false
                                mistakes[current.item.id] = (mistakes[current.item.id] ?: 0) + 1
                                val exp = if (current.kind == PromptKind.READING) current.item.readings.joinToString() else current.item.meanings.joinToString("; ")
                                feedback = "Expected: $exp"
                            }
                        }
                    }
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = HoshizoraColors.Periwinkle,
                    contentColor = HoshizoraColors.CelestialCanvas,
                ),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(if (answered) "Next →" else "Check", fontWeight = FontWeight.SemiBold)
            }
        }
    }
}
