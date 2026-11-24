package com.kotonoha.app.domain

import kotlinx.serialization.Serializable

private const val HOUR_MS = 3_600_000L
private const val DAY_MS = 86_400_000L

@Serializable
enum class SrsStage(val code: Int, val label: String, val intervalMs: Long?) {
    LESSON(0, "Lesson", null),
    APPRENTICE_1(1, "Apprentice I", 4 * HOUR_MS),
    APPRENTICE_2(2, "Apprentice II", 8 * HOUR_MS),
    APPRENTICE_3(3, "Apprentice III", 23 * HOUR_MS),
    APPRENTICE_4(4, "Apprentice IV", 47 * HOUR_MS),
    GURU_1(5, "Guru I", 7 * DAY_MS),
    GURU_2(6, "Guru II", 14 * DAY_MS),
    MASTER(7, "Master", 30 * DAY_MS),
    ENLIGHTENED(8, "Enlightened", 120 * DAY_MS),
    BURNED(9, "Burned", null);

    companion object {
        fun fromCode(code: Int): SrsStage = entries.firstOrNull { it.code == code } ?: APPRENTICE_1
    }
}

enum class SrsTier { LOCKED, LESSON, APPRENTICE, GURU, MASTER, ENLIGHTENED, BURNED }

enum class PromptKind { READING, MEANING }

@Serializable
enum class GroupCategory(val label: String) {
    CLASS("Class"),
    JLPT("JLPT"),
    ANKI("Anki"),
    CUSTOM("Custom"),
}

@Serializable
enum class GroupProgressionMode(val label: String) {
    OPEN("Open Bucket"),
    LEVELED("Leveled 90% Gate"),
}

enum class AnkiProgressMode(val label: String) {
    MAP_INTERVALS("Map Anki Intervals → SRS Stages"),
    START_IN_LESSONS("Start All in Lessons (Stage 0)"),
}

@Serializable
data class ContextSentence(val ja: String, val en: String)

@Serializable
data class StudyGroup(
    val id: String,
    val name: String,
    val jpSubtitle: String,
    val description: String,
    val category: GroupCategory,
    val jlptBadge: String? = null,
    val progressionMode: GroupProgressionMode = GroupProgressionMode.OPEN,
    val includeInGlobalQueue: Boolean = true,
    val shareCode: String? = null,
)

@Serializable
data class VocabItem(
    val id: String,
    val groupId: String,
    val unitNumber: Int = 1,
    val word: String,
    val readings: List<String>,
    val meanings: List<String>,
    val userSynonyms: List<String> = emptyList(),
    val partOfSpeech: String,
    val pitchAccent: String? = null,
    val usageNote: String? = null,
    val meaningMnemonic: String? = null,
    val contextSentences: List<ContextSentence> = emptyList(),
    val unlocked: Boolean = true,
    val srsStage: SrsStage = SrsStage.LESSON,
    val nextReviewAt: Long? = null,
) {
    val tier: SrsTier
        get() {
            if (!unlocked) return SrsTier.LOCKED
            return when (srsStage) {
                SrsStage.LESSON -> SrsTier.LESSON
                SrsStage.APPRENTICE_1, SrsStage.APPRENTICE_2, SrsStage.APPRENTICE_3, SrsStage.APPRENTICE_4 -> SrsTier.APPRENTICE
                SrsStage.GURU_1, SrsStage.GURU_2 -> SrsTier.GURU
                SrsStage.MASTER -> SrsTier.MASTER
                SrsStage.ENLIGHTENED -> SrsTier.ENLIGHTENED
                SrsStage.BURNED -> SrsTier.BURNED
            }
        }

    val isLessonAvailable: Boolean
        get() = unlocked && srsStage == SrsStage.LESSON

    fun isReviewDue(now: Long = System.currentTimeMillis()): Boolean =
        unlocked && srsStage.code in 1..8 && nextReviewAt != null && nextReviewAt <= now
}

@Serializable
data class StudySettings(
    val userName: String = "student",
    val lessonBatchSize: Int = 5,
    val guruUnlockThreshold: Double = 0.90,
    val showPitchAccentInReview: Boolean = true,
)
