package com.kotonoha.app.data

import androidx.lifecycle.ViewModel
import com.kotonoha.app.domain.AnkiImporter
import com.kotonoha.app.domain.AnkiParsedNote
import com.kotonoha.app.domain.AnkiProgressMode
import com.kotonoha.app.domain.GroupCategory
import com.kotonoha.app.domain.GroupProgressionMode
import com.kotonoha.app.domain.SrsStage
import com.kotonoha.app.domain.SrsTier
import com.kotonoha.app.domain.StudyGroup
import com.kotonoha.app.domain.StudySettings
import com.kotonoha.app.domain.VocabItem
import com.kotonoha.app.domain.WaniKaniSrsEngine
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.util.UUID

data class KotonohaUiState(
    val groups: List<StudyGroup> = SeedData.groups,
    val items: List<VocabItem> = WaniKaniSrsEngine.unlockEligibleUnits(SeedData.items, SeedData.groups),
    val settings: StudySettings = StudySettings(),
) {
    /** `scopeGroupId == null` returns items from all groups marked `includeInGlobalQueue`. */
    fun scopedItems(scopeGroupId: String? = null): List<VocabItem> {
        if (scopeGroupId != null) return items.filter { it.groupId == scopeGroupId }
        val activeIds = groups.filter { it.includeInGlobalQueue }.map { it.id }.toSet()
        return items.filter { it.groupId in activeIds }
    }

    fun availableLessons(scopeGroupId: String? = null): List<VocabItem> =
        scopedItems(scopeGroupId).filter { it.isLessonAvailable }

    fun dueReviews(scopeGroupId: String? = null): List<VocabItem> =
        scopedItems(scopeGroupId).filter { it.isReviewDue() }

    fun tierCount(tier: SrsTier): Int = items.count { it.tier == tier }
}

class KotonohaViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(KotonohaUiState())
    val uiState: StateFlow<KotonohaUiState> = _uiState.asStateFlow()

    fun completeLessonBatch(ids: List<String>) {
        val idSet = ids.toSet()
        _uiState.update { state ->
            state.copy(items = state.items.map { if (it.id in idSet) WaniKaniSrsEngine.graduateLesson(it) else it })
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
            state.copy(items = WaniKaniSrsEngine.unlockEligibleUnits(updated, state.groups, state.settings.guruUnlockThreshold))
        }
        return stages
    }

    fun createGroup(name: String, category: GroupCategory, mode: GroupProgressionMode): StudyGroup {
        val group = StudyGroup(
            id = "group-${UUID.randomUUID().toString().take(8)}",
            name = name,
            jpSubtitle = "カスタム語彙グループ",
            description = "Custom SRS vocabulary bucket.",
            category = category,
            progressionMode = mode,
        )
        _uiState.update { it.copy(groups = listOf(group) + it.groups) }
        return group
    }

    fun addImportedNotes(notes: List<AnkiParsedNote>, groupId: String, mode: AnkiProgressMode) {
        if (notes.isEmpty()) return
        val created = AnkiImporter.toVocabItems(notes, groupId, mode = mode)
        _uiState.update { state ->
            state.copy(
                items = WaniKaniSrsEngine.unlockEligibleUnits(state.items + created, state.groups, state.settings.guruUnlockThreshold)
            )
        }
    }

    fun updateSettings(transform: (StudySettings) -> StudySettings) {
        _uiState.update { state ->
            val next = transform(state.settings)
            state.copy(
                settings = next,
                items = WaniKaniSrsEngine.unlockEligibleUnits(state.items, state.groups, next.guruUnlockThreshold),
            )
        }
    }

    fun resetToSeedData() {
        _uiState.value = KotonohaUiState()
    }
}

object SeedData {
    val groups = listOf(
        StudyGroup(
            id = "group-japn3001-l6",
            name = "JAPN 3001: Lesson 6 (C. Koike)",
            jpSubtitle = "漢字リスト：読み方を覚える漢字 第六課",
            description = "All 39 Lesson 6 kanji yomikata items.",
            category = GroupCategory.CLASS,
            progressionMode = GroupProgressionMode.OPEN,
            includeInGlobalQueue = true,
            shareCode = "JAPN3001-L6",
        ),
        StudyGroup(
            id = "group-jlpt-n5",
            name = "JLPT N5 Vocabulary",
            jpSubtitle = "N5 必須語彙トラック",
            description = "Foundational JLPT N5 vocabulary with 90% Guru gates.",
            category = GroupCategory.JLPT,
            jlptBadge = "N5",
            progressionMode = GroupProgressionMode.LEVELED,
            includeInGlobalQueue = true,
            shareCode = "JLPT-N5-VOCAB",
        ),
        StudyGroup(
            id = "group-jlpt-n3",
            name = "JLPT N3 Vocabulary",
            jpSubtitle = "N3 中級語彙トラック",
            description = "Intermediate JLPT N3 vocabulary bucket.",
            category = GroupCategory.JLPT,
            jlptBadge = "N3",
            progressionMode = GroupProgressionMode.LEVELED,
            includeInGlobalQueue = false,
            shareCode = "JLPT-N3-VOCAB",
        ),
    )

    private val now = System.currentTimeMillis()

    private val l6Raw = listOf(
        Triple("注文", "ちゅうもん", listOf("To order", "Order")),
        Triple("勤める", "つとめる", listOf("To work for", "To be employed at")),
        Triple("卵", "たまご", listOf("Egg")),
        Triple("面白い", "おもしろい", listOf("Interesting")),
        Triple("様", "さま", listOf("Polite form of san", "Mr", "Ms")),
        Triple("お茶", "おちゃ", listOf("Green tea")),
        Triple("召し上がる", "めしあがる", listOf("To eat", "To drink")),
        Triple("参る", "まいる", listOf("To go", "To come")),
        Triple("席", "せき", listOf("Seat")),
        Triple("売る", "うる", listOf("To sell")),
        Triple("限る", "かぎる", listOf("To limit")),
        Triple("習慣", "しゅうかん", listOf("Custom", "Habit")),
        Triple("旅行", "りょこう", listOf("Travel", "Trip")),
        Triple("面倒", "めんどう", listOf("Troublesome")),
        Triple("感じる", "かんじる", listOf("To feel")),
        Triple("空港", "くうこう", listOf("Airport")),
        Triple("降りる", "おりる", listOf("To get off", "To get out of")),
        Triple("運転手", "うんてんしゅ", listOf("Driver")),
        Triple("渡す", "わたす", listOf("To hand over", "To hand to")),
        Triple("荷物", "にもつ", listOf("Luggage", "Baggage")),
        Triple("運ぶ", "はこぶ", listOf("To carry")),
        Triple("片付ける", "かたづける", listOf("To clean", "To tidy up")),
        Triple("食堂", "しょくどう", listOf("Dining room")),
        Triple("呼び止める", "よびとめる", listOf("To flag down")),
        Triple("簡単", "かんたん", listOf("Simple", "Easy")),
        Triple("旅館", "りょかん", listOf("Japanese inn")),
        Triple("宿泊料", "しゅくはくりょう", listOf("Hotel charges")),
        Triple("含む", "ふくむ", listOf("To include")),
        Triple("計算", "けいさん", listOf("To calculate", "Calculation")),
        Triple("高級", "こうきゅう", listOf("High-class", "First-rate")),
        Triple("料理屋", "りょうりや", listOf("High-class Japanese-style restaurant", "Japanese restaurant")),
        Triple("必要", "ひつよう", listOf("Necessary")),
        Triple("床屋", "とこや", listOf("Barbershop")),
        Triple("美容院", "びよういん", listOf("Beauty shop")),
        Triple("心配", "しんぱい", listOf("Worry", "To worry")),
        Triple("慣れる", "なれる", listOf("To get used to")),
        Triple("比べる", "くらべる", listOf("To compare")),
        Triple("物価", "ぶっか", listOf("Commodity prices", "Prices")),
        Triple("宣伝", "せんでん", listOf("Advertisement", "To advertise")),
    )

    val items: List<VocabItem> = l6Raw.mapIndexed { idx, (word, reading, meanings) ->
        VocabItem(
            id = "japn3001-l6-${(idx + 1).toString().padStart(2, '0')}",
            groupId = "group-japn3001-l6",
            unitNumber = 6,
            word = word,
            readings = listOf(reading),
            meanings = meanings,
            partOfSpeech = "Lesson 6 Kanji Vocab",
            unlocked = true,
            srsStage = if (idx < 2) SrsStage.APPRENTICE_1 else SrsStage.LESSON,
            nextReviewAt = if (idx < 2) now - 60_000L else null,
        )
    } + listOf(
        VocabItem(
            id = "n5-101",
            groupId = "group-jlpt-n5",
            unitNumber = 1,
            word = "大学生",
            readings = listOf("だいがくせい"),
            meanings = listOf("University Student", "College Student"),
            partOfSpeech = "Noun",
            unlocked = true,
            srsStage = SrsStage.APPRENTICE_4,
            nextReviewAt = now - 60_000L,
        ),
        VocabItem(
            id = "n3-101",
            groupId = "group-jlpt-n3",
            unitNumber = 1,
            word = "影響",
            readings = listOf("えいきょう"),
            meanings = listOf("Influence", "Effect"),
            partOfSpeech = "Noun",
            unlocked = true,
            srsStage = SrsStage.LESSON,
        ),
    )
}
