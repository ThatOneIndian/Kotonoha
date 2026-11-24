import Foundation
import Observation

@Observable
final class FlashcardStore {
    var decks: [VocabDeck]
    var items: [VocabItem]
    var settings: StudySettings = StudySettings()

    init() {
        self.decks = Self.seedDecks
        self.items = WaniKaniSrsEngine.unlockEligibleLevels(in: Self.seedItems)
    }

    var availableLessons: [VocabItem] {
        items.filter(\.isLessonAvailable)
    }

    var dueReviews: [VocabItem] {
        items.filter { $0.isReviewDue() }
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
        items = WaniKaniSrsEngine.unlockEligibleLevels(in: items, threshold: settings.guruUnlockThreshold)
        return (outcome.previous, outcome.next)
    }

    func importAnkiNotes(_ notes: [AnkiParsedNote], deckName: String, mode: AnkiProgressMode) {
        guard !notes.isEmpty else { return }
        let deckId = "deck-anki-\(UUID().uuidString.prefix(8))"
        let newDeck = VocabDeck(
            id: deckId,
            name: deckName,
            jpSubtitle: "Anki インポート語彙",
            description: "Imported \(notes.count) vocabulary items.",
            isAnkiImport: true
        )
        let vocab = AnkiImporter.toVocabItems(notes: notes, deckId: deckId, mode: mode)
        decks.insert(newDeck, at: 0)
        items = WaniKaniSrsEngine.unlockEligibleLevels(in: items + vocab, threshold: settings.guruUnlockThreshold)
    }

    func resetToSeedData() {
        decks = Self.seedDecks
        items = WaniKaniSrsEngine.unlockEligibleLevels(in: Self.seedItems, threshold: settings.guruUnlockThreshold)
    }
}

extension FlashcardStore {
    static let seedDecks: [VocabDeck] = [
        VocabDeck(
            id: "deck-core-vocab",
            name: "Kotonoha Core Vocabulary",
            jpSubtitle: "段階別・必須語彙コース",
            description: "Leveled Japanese vocabulary: Guru 90% of a level to unlock the next."
        )
    ]

    static let seedItems: [VocabItem] = [
        VocabItem(
            id: "vocab-101",
            deckId: "deck-core-vocab",
            level: 1,
            word: "大学生",
            readings: ["だいがくせい"],
            meanings: ["University Student", "College Student"],
            partOfSpeech: "Noun",
            pitchAccent: "[4] だいがくせ↓い",
            meaningMnemonic: "Big (大) learning (学) student (生) = University Student.",
            readingMnemonic: "Campus 'dai-gaku-sei' ID card.",
            contextSentences: [ContextSentence(ja: "私は日本の大学生です。", en: "I am a university student in Japan.")],
            unlocked: true,
            srsStage: .apprentice1,
            nextReviewAt: .now.addingTimeInterval(-60)
        ),
        VocabItem(
            id: "vocab-102",
            deckId: "deck-core-vocab",
            level: 1,
            word: "図書館",
            readings: ["としょかん"],
            meanings: ["Library"],
            partOfSpeech: "Noun",
            pitchAccent: "[2] としょ↓かん",
            meaningMnemonic: "Diagrams (図) + books (書) + building (館) = Library.",
            contextSentences: [ContextSentence(ja: "図書館で勉強します。", en: "I study at the library.")],
            unlocked: true,
            srsStage: .apprentice4,
            nextReviewAt: .now.addingTimeInterval(-60)
        ),
        VocabItem(
            id: "vocab-103",
            deckId: "deck-core-vocab",
            level: 1,
            word: "食べる",
            readings: ["たべる"],
            meanings: ["To Eat"],
            userSynonyms: ["Eat"],
            partOfSpeech: "Ichidan Verb",
            pitchAccent: "[2] たべ↓る",
            meaningMnemonic: "Sit at the 'ta-ble' (たべる) to eat!",
            contextSentences: [ContextSentence(ja: "朝ごはんを食べました。", en: "I ate breakfast.")],
            unlocked: true,
            srsStage: .lesson
        ),
        VocabItem(
            id: "vocab-201",
            deckId: "deck-core-vocab",
            level: 2,
            word: "約束",
            readings: ["やくそく"],
            meanings: ["Promise", "Appointment"],
            partOfSpeech: "Noun / Suru Verb",
            meaningMnemonic: "Binding an agreement together into a promise.",
            unlocked: false,
            srsStage: .lesson
        )
    ]
}
