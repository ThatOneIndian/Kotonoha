package com.kotonoha.app.domain

import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min

object WaniKaniSrsEngine {
    fun graduateLesson(item: VocabItem, now: Long = System.currentTimeMillis()): VocabItem =
        item.copy(
            unlocked = true,
            srsStage = SrsStage.APPRENTICE_1,
            nextReviewAt = SrsStage.APPRENTICE_1.intervalMs?.let { now + it },
        )

    fun applyReviewOutcome(
        item: VocabItem,
        incorrectCount: Int,
        now: Long = System.currentTimeMillis(),
    ): Triple<VocabItem, SrsStage, SrsStage> {
        val prev = item.srsStage
        val nextCode = if (incorrectCount == 0) {
            min(SrsStage.BURNED.code, prev.code + 1)
        } else {
            val penaltyFactor = if (prev.code >= SrsStage.GURU_1.code) 2 else 1
            val drop = ceil(incorrectCount / 2.0).toInt() * penaltyFactor
            max(SrsStage.APPRENTICE_1.code, prev.code - drop)
        }
        val nextStage = SrsStage.fromCode(nextCode)
        val updated = item.copy(
            srsStage = nextStage,
            nextReviewAt = nextStage.intervalMs?.let { now + it },
        )
        return Triple(updated, prev, nextStage)
    }

    fun mapAnkiIntervalToStage(days: Double): SrsStage = when {
        days <= 0.0 -> SrsStage.LESSON
        days < 0.5 -> SrsStage.APPRENTICE_1
        days < 1.0 -> SrsStage.APPRENTICE_2
        days < 2.0 -> SrsStage.APPRENTICE_3
        days < 7.0 -> SrsStage.APPRENTICE_4
        days < 14.0 -> SrsStage.GURU_1
        days < 30.0 -> SrsStage.GURU_2
        days < 120.0 -> SrsStage.MASTER
        days < 180.0 -> SrsStage.ENLIGHTENED
        else -> SrsStage.BURNED
    }

    fun unlockEligibleLevels(items: List<VocabItem>, threshold: Double = 0.90): List<VocabItem> {
        val levels = items.map { it.level }.distinct().sorted()
        val unlockedLevels = mutableSetOf<Int>()
        levels.firstOrNull()?.let { unlockedLevels.add(it) }

        for (i in 0 until max(0, levels.size - 1)) {
            val lvl = levels[i]
            val levelItems = items.filter { it.level == lvl }
            val guruCount = levelItems.count { it.srsStage.code >= SrsStage.GURU_1.code }
            val ratio = if (levelItems.isEmpty()) 0.0 else guruCount.toDouble() / levelItems.size
            if (lvl in unlockedLevels && ratio >= threshold) {
                unlockedLevels.add(levels[i + 1])
            }
        }

        return items.map { item ->
            if (!item.unlocked && item.level in unlockedLevels) item.copy(unlocked = true) else item
        }
    }
}
