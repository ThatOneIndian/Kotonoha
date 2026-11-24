import Foundation
import Observation

@Observable
final class FlashcardStore {
    var groups: [StudyGroup]
    var items: [VocabItem]
    var settings: StudySettings = StudySettings()
    let supabase = SupabaseSyncService()

    init() {
        let initialGroups = Self.seedGroups
        self.groups = initialGroups
        self.items = WaniKaniSrsEngine.unlockEligibleUnits(in: Self.seedItems, groups: initialGroups)
    }

    func scopedItems(for scope: StudyScope) -> [VocabItem] {
        switch scope {
        case .global:
            let activeIds = Set(groups.filter(\.includeInGlobalQueue).map(\.id))
            return items.filter { activeIds.contains($0.groupId) }
        case .group(let groupId):
            return items.filter { $0.groupId == groupId }
        }
    }

    func availableLessons(for scope: StudyScope = .global) -> [VocabItem] {
        scopedItems(for: scope).filter(\.isLessonAvailable)
    }

    func dueReviews(for scope: StudyScope = .global) -> [VocabItem] {
        scopedItems(for: scope).filter { $0.isReviewDue() }
    }

    func tierCount(_ tier: SrsTier) -> Int {
        items.filter { $0.tier == tier }.count
    }

    func completeLessonBatch(_ ids: [String]) {
        let idSet = Set(ids)
        items = items.map { idSet.contains($0.id) ? WaniKaniSrsEngine.graduateLesson($0) : $0 }
    }

    @discardableResult
    func submitItemReview(itemId: String, incorrectCount: Int) -> (previous: SrsStage, next: SrsStage)? {
        guard let idx = items.firstIndex(where: { $0.id == itemId }) else { return nil }
        let outcome = WaniKaniSrsEngine.applyReviewOutcome(to: items[idx], incorrectCount: incorrectCount)
        items[idx] = outcome.updated
        items = WaniKaniSrsEngine.unlockEligibleUnits(in: items, groups: groups, threshold: settings.guruUnlockThreshold)
        return (outcome.previous, outcome.next)
    }

    @discardableResult
    func createGroup(
        name: String,
        subtitle: String,
        category: GroupCategory,
        progressionMode: GroupProgressionMode,
        shareCode: String?
    ) -> StudyGroup {
        let group = StudyGroup(
            id: "group-\(UUID().uuidString.prefix(8))",
            name: name,
            jpSubtitle: subtitle.isEmpty ? "カスタム語彙グループ" : subtitle,
            description: "Custom vocabulary SRS bucket.",
            category: category,
            progressionMode: progressionMode,
            includeInGlobalQueue: true,
            shareCode: shareCode?.isEmpty == true ? nil : shareCode?.uppercased()
        )
        groups.insert(group, at: 0)
        return group
    }

    func addImportedNotes(_ notes: [AnkiParsedNote], toGroupId groupId: String, mode: AnkiProgressMode) {
        let created = AnkiImporter.toVocabItems(notes: notes, groupId: groupId, mode: mode)
        items = WaniKaniSrsEngine.unlockEligibleUnits(in: items + created, groups: groups, threshold: settings.guruUnlockThreshold)
    }

    func resetToSeedData() {
        groups = Self.seedGroups
        items = WaniKaniSrsEngine.unlockEligibleUnits(in: Self.seedItems, groups: Self.seedGroups, threshold: settings.guruUnlockThreshold)
    }
}

extension FlashcardStore {
    static let seedGroups: [StudyGroup] = [
        StudyGroup(
            id: "group-japn3001-l6",
            name: "JAPN 3001: Lesson 6 (C. Koike)",
            jpSubtitle: "漢字リスト：読み方を覚える漢字 第六課",
            description: "All 39 Lesson 6 kanji yomikata items.",
            category: .classCourse,
            progressionMode: .open,
            includeInGlobalQueue: true,
            shareCode: "JAPN3001-L6"
        ),
        StudyGroup(
            id: "group-jlpt-n5",
            name: "JLPT N5 Vocabulary",
            jpSubtitle: "N5 必須語彙トラック",
            description: "Foundational JLPT N5 vocabulary with 90% Guru gates.",
            category: .jlpt,
            jlptBadge: "N5",
            progressionMode: .leveled,
            includeInGlobalQueue: true,
            shareCode: "JLPT-N5-VOCAB"
        ),
        StudyGroup(
            id: "group-jlpt-n3",
            name: "JLPT N3 Vocabulary",
            jpSubtitle: "N3 中級語彙トラック",
            description: "Intermediate JLPT N3 vocabulary bucket.",
            category: .jlpt,
            jlptBadge: "N3",
            progressionMode: .leveled,
            includeInGlobalQueue: false,
            shareCode: "JLPT-N3-VOCAB"
        )
    ]

    private static let l6Raw: [(Int, String, String, [String], String?)] = [
        (1, "注文", "ちゅうもん", ["To order", "Order"], "注文する"),
        (2, "勤める", "つとめる", ["To work for", "To be employed at"], "〜に勤める"),
        (3, "卵", "たまご", ["Egg"], nil),
        (4, "面白い", "おもしろい", ["Interesting"], nil),
        (5, "様", "さま", ["Polite form of san", "Mr", "Ms"], "[polite form of さん]"),
        (6, "お茶", "おちゃ", ["Green tea"], nil),
        (7, "召し上がる", "めしあがる", ["To eat", "To drink"], "[honorific form of 食べる／飲む]"),
        (8, "参る", "まいる", ["To go", "To come"], "[humble form of 行く／来る]"),
        (9, "席", "せき", ["Seat"], "席に着く — to seat oneself"),
        (10, "売る", "うる", ["To sell"], nil),
        (11, "限る", "かぎる", ["To limit"], "〜とは限らない — not necessarily~"),
        (12, "習慣", "しゅうかん", ["Custom", "Habit"], nil),
        (13, "旅行", "りょこう", ["Travel", "Trip"], nil),
        (14, "面倒", "めんどう", ["Troublesome"], nil),
        (15, "感じる", "かんじる", ["To feel"], "〜と感じる"),
        (16, "空港", "くうこう", ["Airport"], nil),
        (17, "降りる", "おりる", ["To get off", "To get out of"], "〜を降りる"),
        (18, "運転手", "うんてんしゅ", ["Driver"], "[by occupation]"),
        (19, "渡す", "わたす", ["To hand over", "To hand to"], nil),
        (20, "荷物", "にもつ", ["Luggage", "Baggage"], nil),
        (21, "運ぶ", "はこぶ", ["To carry"], nil),
        (22, "片付ける", "かたづける", ["To clean", "To tidy up"], nil),
        (23, "食堂", "しょくどう", ["Dining room"], nil),
        (24, "呼び止める", "よびとめる", ["To flag down"], nil),
        (25, "簡単", "かんたん", ["Simple", "Easy"], nil),
        (26, "旅館", "りょかん", ["Japanese inn"], nil),
        (27, "宿泊料", "しゅくはくりょう", ["Hotel charges"], nil),
        (28, "含む", "ふくむ", ["To include"], "〜に含まれる [passive]"),
        (29, "計算", "けいさん", ["To calculate", "Calculation"], "計算する"),
        (30, "高級", "こうきゅう", ["High-class", "First-rate"], nil),
        (31, "料理屋", "りょうりや", ["High-class Japanese-style restaurant", "Japanese restaurant"], nil),
        (32, "必要", "ひつよう", ["Necessary"], nil),
        (33, "床屋", "とこや", ["Barbershop"], nil),
        (34, "美容院", "びよういん", ["Beauty shop"], nil),
        (35, "心配", "しんぱい", ["Worry", "To worry"], "心配する"),
        (36, "慣れる", "なれる", ["To get used to"], nil),
        (37, "比べる", "くらべる", ["To compare"], "〜と比べて"),
        (38, "物価", "ぶっか", ["Commodity prices", "Prices"], nil),
        (39, "宣伝", "せんでん", ["Advertisement", "To advertise"], "宣伝する")
    ]

    static var seedItems: [VocabItem] {
        let l6Items = l6Raw.map { num, word, reading, meanings, note in
            VocabItem(
                id: String(format: "japn3001-l6-%02d", num),
                groupId: "group-japn3001-l6",
                unitNumber: 6,
                word: word,
                readings: [reading],
                meanings: meanings,
                partOfSpeech: "Lesson 6 Kanji Vocab",
                usageNote: note,
                unlocked: true,
                srsStage: num <= 2 ? .apprentice1 : .lesson,
                nextReviewAt: num <= 2 ? .now.addingTimeInterval(-60) : nil
            )
        }

        let jlptItems: [VocabItem] = [
            VocabItem(
                id: "n5-101",
                groupId: "group-jlpt-n5",
                unitNumber: 1,
                word: "大学生",
                readings: ["だいがくせい"],
                meanings: ["University Student", "College Student"],
                partOfSpeech: "Noun",
                unlocked: true,
                srsStage: .apprentice4,
                nextReviewAt: .now.addingTimeInterval(-60)
            ),
            VocabItem(
                id: "n5-201",
                groupId: "group-jlpt-n5",
                unitNumber: 2,
                word: "電車",
                readings: ["でんしゃ"],
                meanings: ["Train"],
                partOfSpeech: "Noun",
                unlocked: false,
                srsStage: .lesson
            ),
            VocabItem(
                id: "n3-101",
                groupId: "group-jlpt-n3",
                unitNumber: 1,
                word: "影響",
                readings: ["えいきょう"],
                meanings: ["Influence", "Effect"],
                partOfSpeech: "Noun",
                unlocked: true,
                srsStage: .lesson
            )
        ]

        return l6Items + jlptItems
    }
}
