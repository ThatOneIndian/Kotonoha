package com.kotonoha.app.data

import androidx.lifecycle.ViewModel
import com.kotonoha.app.domain.AnkiImporter
import com.kotonoha.app.domain.AnkiParsedNote
import com.kotonoha.app.domain.AnkiProgressMode
import com.kotonoha.app.domain.ContextSentence
import com.kotonoha.app.domain.SrsStage
import com.kotonoha.app.domain.SrsTier
import com.kotonoha.app.domain.StudySettings
import com.kotonoha.app.domain.VocabDeck
import com.kotonoha.app.domain.VocabItem
import com.kotonoha.app.domain.WaniKaniSrsEngine
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.util.UUID

data class KotonohaUiState(
    val decks: List<VocabDeck> = SeedData.decks,
    val items: List<VocabItem> = WaniKaniSrsEngine.unlockEligibleLevels(SeedData.items),
    val settings: StudySettings = StudySettings(),
) {
    val availableLessons: List<VocabItem>
        get() = items.filter { it.isLessonAvailable }

    val dueReviews: List<VocabItem>
        get() = items.filter { it.isReviewDue() }

    fun tierCount(tier: SrsTier): Int = items.count { it.tier == tier }
}

class KotonohaViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(KotonohaUiState())
    val uiState: StateFlow<KotonohaUiState> = _uiState.asStateFlow()

    fun completeLessonBatch(ids: List<String>) {
        val idSet = ids.toSet()
        _uiState.update { state ->
            state.copy(
                items = state.items.map { if (it.id in idSet) WaniKaniSrsEngine.graduateLesson(it) else it }
            )
        }
    }

    fun submitItemReview(itemId: String, incorrectCount: Int): Pair<SrsStage, SrsStage>? {
        var stages: Pair<SrsStage, SrsStage>? = null
        _uiState.update { state ->
            val updated = state.items.map { item ->
                if (item.id == itemId) {
                    val (nextItem, prev, next) = WaniKaniSrsEngine.applyReviewOutcome(item, incorrectCount)
                    stages = prev to next
                    nextItem
                } else {
                    item
                }
            }
            state.copy(items = WaniKaniSrsEngine.unlockEligibleLevels(updated, state.settings.guruUnlockThreshold))
        }
        return stages
    }

    fun importAnkiNotes(notes: List<AnkiParsedNote>, deckName: String, mode: AnkiProgressMode) {
        if (notes.isEmpty()) return
        val deckId = "deck-anki-${UUID.randomUUID().toString().take(8)}"
        val deck = VocabDeck(
            id = deckId,
            name = deckName,
            jpSubtitle = "Anki インポート語彙",
            description = "Imported ${notes.size} items from Anki.",
            isAnkiImport = true,
        )
        val created = AnkiImporter.toVocabItems(notes, deckId, mode)
        _uiState.update { state ->
            state.copy(
                decks = listOf(deck) + state.decks,
                items = WaniKaniSrsEngine.unlockEligibleLevels(state.items + created, state.settings.guruUnlockThreshold),
            )
        }
    }

    fun updateSettings(transform: (StudySettings) -> StudySettings) {
        _uiState.update { state ->
            val next = transform(state.settings)
            state.copy(
                settings = next,
                items = WaniKaniSrsEngine.unlockEligibleLevels(state.items, next.guruUnlockThreshold),
            )
        }
    }

    fun resetToSeedData() {
        _uiState.value = KotonohaUiState()
    }
}

object SeedData {
    val decks = listOf(
        VocabDeck(
            id = "deck-core-vocab",
            name = "Kotonoha Core Vocabulary",
            jpSubtitle = "段階別・必須語彙コース",
            description = "Leveled Japanese vocabulary: Guru 90% of a level to unlock the next.",
        ),
    )

    private val now = System.currentTimeMillis()

    val items = listOf(
        VocabItem(
            id = "vocab-101",
            deckId = "deck-core-vocab",
            level = 1,
            word = "大学生",
            readings = listOf("だいがくせい"),
            meanings = listOf("University Student", "College Student"),
            partOfSpeech = "Noun",
            meaningMnemonic = "Big (大) learning (学) student (生) = University Student.",
            contextSentences = listOf(ContextSentence("私は日本の大学生です。", "I am a university student in Japan.")),
            unlocked = true,
            srsStage = SrsStage.APPRENTICE_1,
            nextReviewAt = now - 60_000L,
        ),
        VocabItem(
            id = "vocab-102",
            deckId = "deck-core-vocab",
            level = 1,
            word = "図書館",
            readings = listOf("としょかん"),
            meanings = listOf("Library"),
            partOfSpeech = "Noun",
            meaningMnemonic = "Diagrams (図) + books (書) + building (館) = Library.",
            unlocked = true,
            srsStage = SrsStage.APPRENTICE_4,
            nextReviewAt = now - 60_000L,
        ),
        VocabItem(
            id = "vocab-103",
            deckId = "deck-core-vocab",
            level = 1,
            word = "食べる",
            readings = listOf("たべる"),
            meanings = listOf("To Eat"),
            userSynonyms = listOf("Eat"),
            partOfSpeech = "Ichidan Verb",
            meaningMnemonic = "Sit at the 'ta-ble' (たべる) to eat!",
            unlocked = true,
            srsStage = SrsStage.LESSON,
        ),
        VocabItem(
            id = "vocab-201",
            deckId = "deck-core-vocab",
            level = 2,
            word = "約束",
            readings = listOf("やくそく"),
            meanings = listOf("Promise", "Appointment"),
            partOfSpeech = "Noun / Suru Verb",
            unlocked = false,
            srsStage = SrsStage.LESSON,
        ),
    )
}
