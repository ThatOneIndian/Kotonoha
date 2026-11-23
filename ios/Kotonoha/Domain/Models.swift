import Foundation

enum CardStatus: String, Codable, CaseIterable {
    case new
    case learning
    case review
    case relearning
}

enum Rating: Int, Codable, CaseIterable, Identifiable {
    case again = 1
    case hard = 2
    case good = 3
    case easy = 4

    var id: Int { rawValue }

    var title: String {
        switch self {
        case .again: "Again"
        case .hard: "Hard"
        case .good: "Good"
        case .easy: "Easy"
        }
    }
}

enum StudyStyle: String, Codable, CaseIterable {
    case flashcards
    case reading
}

struct Deck: Identifiable, Codable, Hashable {
    var id: String
    var name: String
    var jpSubtitle: String
    var description: String
    var category: String
    var createdAt: Date
}

struct SrsState: Codable, Hashable {
    var status: CardStatus = .new
    var interval: Double = 0 // Days (fractional for intraday steps)
    var repetition: Int = 0
    var easeFactor: Double = 2.5
    var dueDate: Date = .now
    var lapses: Int = 0
    var lastReviewedAt: Date?
    var learningStep: Int?
    var introducedOn: String?
}

struct Flashcard: Identifiable, Codable, Hashable {
    var id: String
    var deckId: String
    var kanji: String
    var furigana: String
    var romaji: String?
    var meaning: String
    var partOfSpeech: String
    var pitchAccent: String?
    var exampleJa: String?
    var exampleReading: String?
    var exampleEn: String?
    var srs: SrsState = SrsState()
    var readingSrs: SrsState?
    var createdAt: Date = .now

    var isDue: Bool {
        srs.status == .new || srs.dueDate <= .now
    }
}

struct StudySettings: Codable, Hashable {
    var userName: String = "student"
    var dailyNewLimit: Int = 20
    var showFuriganaOnFront: Bool = false
    var showRomaji: Bool = true
    var reverseDirection: Bool = false
    var quizMeaning: Bool = true
    var studyStyle: StudyStyle = .flashcards
    var learningStepsMinutes: [Double] = [1, 10]
    var relearningStepsMinutes: [Double] = [10]
    var graduatingIntervalDays: Double = 1
    var easyIntervalDays: Double = 4
    var startingEase: Double = 2.5
}

struct ReviewLog: Identifiable, Codable, Hashable {
    var id: String
    var cardId: String
    var deckId: String
    var rating: Rating
    var reviewedAt: Date
    var dateKey: String
    var wasNew: Bool
    var studyStyle: StudyStyle
}
