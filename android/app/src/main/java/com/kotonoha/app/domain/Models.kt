package com.kotonoha.app.domain

import kotlinx.serialization.Serializable

@Serializable
enum class CardStatus {
    NEW,
    LEARNING,
    REVIEW,
    RELEARNING,
}

@Serializable
enum class Rating(val code: Int, val label: String) {
    AGAIN(1, "Again"),
    HARD(2, "Hard"),
    GOOD(3, "Good"),
    EASY(4, "Easy"),
}

@Serializable
data class Deck(
    val id: String,
    val name: String,
    val jpSubtitle: String,
    val description: String,
    val category: String,
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
data class SrsState(
    val status: CardStatus = CardStatus.NEW,
    val interval: Double = 0.0,
    val repetition: Int = 0,
    val easeFactor: Double = 2.5,
    val dueDate: Long = System.currentTimeMillis(),
    val lapses: Int = 0,
    val lastReviewedAt: Long? = null,
    val learningStep: Int? = null,
)

@Serializable
data class Flashcard(
    val id: String,
    val deckId: String,
    val kanji: String,
    val furigana: String,
    val romaji: String? = null,
    val meaning: String,
    val partOfSpeech: String,
    val pitchAccent: String? = null,
    val exampleJa: String? = null,
    val exampleEn: String? = null,
    val srs: SrsState = SrsState(),
    val createdAt: Long = System.currentTimeMillis(),
) {
    fun isDue(now: Long = System.currentTimeMillis()): Boolean =
        srs.status == CardStatus.NEW || srs.dueDate <= now
}

@Serializable
data class StudySettings(
    val userName: String = "student",
    val dailyNewLimit: Int = 20,
    val showFuriganaOnFront: Boolean = false,
    val showRomaji: Boolean = true,
    val learningStepsMinutes: List<Double> = listOf(1.0, 10.0),
    val relearningStepsMinutes: List<Double> = listOf(10.0),
    val graduatingIntervalDays: Double = 1.0,
    val easyIntervalDays: Double = 4.0,
    val startingEase: Double = 2.5,
)
