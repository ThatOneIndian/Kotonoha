package com.kotonoha.app.data

import androidx.lifecycle.ViewModel
import com.kotonoha.app.domain.Deck
import com.kotonoha.app.domain.Flashcard
import com.kotonoha.app.domain.Rating
import com.kotonoha.app.domain.Sm2Engine
import com.kotonoha.app.domain.StudySettings
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class KotonohaUiState(
    val decks: List<Deck> = SeedData.decks,
    val cards: List<Flashcard> = SeedData.cards,
    val totalReviews: Int = 0,
    val settings: StudySettings = StudySettings(),
) {
    val totalDueCount: Int
        get() = cards.count { it.isDue() }

    fun dueCardsForDeck(deckId: String): List<Flashcard> =
        cards.filter { (deckId == "all" || it.deckId == deckId) && it.isDue() }
}

class KotonohaViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(KotonohaUiState())
    val uiState: StateFlow<KotonohaUiState> = _uiState.asStateFlow()

    fun rateCard(cardId: String, rating: Rating) {
        _uiState.update { state ->
            val updated = state.cards.map { card ->
                if (card.id == cardId) {
                    card.copy(srs = Sm2Engine.schedule(card.srs, rating, settings = state.settings))
                } else {
                    card
                }
            }
            state.copy(cards = updated, totalReviews = state.totalReviews + 1)
        }
    }

    fun updateSettings(transform: (StudySettings) -> StudySettings) {
        _uiState.update { it.copy(settings = transform(it.settings)) }
    }

    fun resetToSeedData() {
        _uiState.value = KotonohaUiState()
    }
}

object SeedData {
    val decks = listOf(
        Deck(
            id = "deck-genki-ch1",
            name = "Genki I: Core Vocab",
            jpSubtitle = "第1課・第2課の基本単語",
            description = "Essential campus, time, people, and daily life vocabulary.",
            category = "Genki I",
        ),
        Deck(
            id = "deck-jlpt-n5-kanji",
            name = "JLPT N5 Kanji",
            jpSubtitle = "必修漢字と熟語",
            description = "Foundational kanji readings and compound words.",
            category = "JLPT N5",
        ),
        Deck(
            id = "deck-verbs-core",
            name = "Core Japanese Verbs",
            jpSubtitle = "動詞の活用（ます形・辞書形）",
            description = "High-frequency Ichidan, Godan, and Irregular verbs.",
            category = "Verbs",
        ),
    )

    val cards = listOf(
        Flashcard(
            id = "card-101",
            deckId = "deck-genki-ch1",
            kanji = "大学生",
            furigana = "だいがくせい",
            romaji = "daigakusei",
            meaning = "College / University student",
            partOfSpeech = "Noun",
            exampleJa = "私は日本の大学生です。",
            exampleEn = "I am a university student in Japan.",
        ),
        Flashcard(
            id = "card-201",
            deckId = "deck-jlpt-n5-kanji",
            kanji = "日本語",
            furigana = "にほんご",
            romaji = "nihongo",
            meaning = "Japanese language",
            partOfSpeech = "Kanji Compound",
            exampleJa = "日本語のクラスは楽しいです。",
            exampleEn = "Japanese class is fun.",
        ),
        Flashcard(
            id = "card-301",
            deckId = "deck-verbs-core",
            kanji = "食べる",
            furigana = "たべる",
            romaji = "taberu",
            meaning = "To eat",
            partOfSpeech = "Ichidan Verb (る)",
            exampleJa = "朝ごはんを食べました。",
            exampleEn = "I ate breakfast.",
        ),
    )
}
