import Foundation
import Observation

@Observable
final class FlashcardStore {
    var decks: [Deck]
    var cards: [Flashcard]
    var reviewLogs: [ReviewLog] = []
    var settings: StudySettings = StudySettings()

    init() {
        self.decks = Self.seedDecks
        self.cards = Self.seedCards
    }

    var totalDueCount: Int {
        cards.filter(\.isDue).count
    }

    func dueCards(for deckId: String?) -> [Flashcard] {
        cards.filter { card in
            (deckId == nil || deckId == "all" || card.deckId == deckId) && card.isDue
        }
    }

    func rate(cardId: String, rating: Rating) {
        guard let index = cards.firstIndex(where: { $0.id == cardId }) else { return }
        let card = cards[index]
        let nextSrs = SM2Engine.schedule(srs: card.srs, rating: rating, settings: settings)
        cards[index].srs = nextSrs

        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withFullDate]
        reviewLogs.insert(
            ReviewLog(
                id: UUID().uuidString,
                cardId: cardId,
                deckId: card.deckId,
                rating: rating,
                reviewedAt: .now,
                dateKey: formatter.string(from: .now),
                wasNew: card.srs.status == .new,
                studyStyle: settings.studyStyle
            ),
            at: 0
        )
    }

    func resetToSeedData() {
        decks = Self.seedDecks
        cards = Self.seedCards
        reviewLogs = []
    }
}

extension FlashcardStore {
    static let seedDecks: [Deck] = [
        Deck(
            id: "deck-genki-ch1",
            name: "Genki I: Core Vocab",
            jpSubtitle: "第1課・第2課の基本単語",
            description: "Essential campus, time, people, and daily life vocabulary.",
            category: "Genki I",
            createdAt: .now
        ),
        Deck(
            id: "deck-jlpt-n5-kanji",
            name: "JLPT N5 Kanji",
            jpSubtitle: "必修漢字と熟語",
            description: "Foundational kanji readings and compound words.",
            category: "JLPT N5",
            createdAt: .now
        ),
        Deck(
            id: "deck-verbs-core",
            name: "Core Japanese Verbs",
            jpSubtitle: "動詞の活用（ます形・辞書形）",
            description: "High-frequency Ichidan, Godan, and Irregular verbs.",
            category: "Verbs",
            createdAt: .now
        )
    ]

    static let seedCards: [Flashcard] = [
        Flashcard(
            id: "card-101",
            deckId: "deck-genki-ch1",
            kanji: "大学生",
            furigana: "だいがくせい",
            romaji: "daigakusei",
            meaning: "College / University student",
            partOfSpeech: "Noun",
            pitchAccent: "[4] だいがくせ↓い",
            exampleJa: "私は日本の大学生です。",
            exampleEn: "I am a university student in Japan."
        ),
        Flashcard(
            id: "card-201",
            deckId: "deck-jlpt-n5-kanji",
            kanji: "日本語",
            furigana: "にほんご",
            romaji: "nihongo",
            meaning: "Japanese language",
            partOfSpeech: "Kanji Compound",
            exampleJa: "日本語のクラスは楽しいです。",
            exampleEn: "Japanese class is fun."
        ),
        Flashcard(
            id: "card-301",
            deckId: "deck-verbs-core",
            kanji: "食べる",
            furigana: "たべる",
            romaji: "taberu",
            meaning: "To eat",
            partOfSpeech: "Ichidan Verb (る)",
            exampleJa: "朝ごはんを食べました。",
            exampleEn: "I ate breakfast."
        )
    ]
}
