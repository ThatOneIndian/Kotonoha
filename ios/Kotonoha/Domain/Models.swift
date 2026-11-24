import Foundation

enum SrsStage: Int, Codable, CaseIterable, Comparable {
    case lesson = 0
    case apprentice1 = 1
    case apprentice2 = 2
    case apprentice3 = 3
    case apprentice4 = 4
    case guru1 = 5
    case guru2 = 6
    case master = 7
    case enlightened = 8
    case burned = 9

    static func < (lhs: SrsStage, rhs: SrsStage) -> Bool {
        lhs.rawValue < rhs.rawValue
    }

    var title: String {
        switch self {
        case .lesson: "Lesson"
        case .apprentice1: "Apprentice I"
        case .apprentice2: "Apprentice II"
        case .apprentice3: "Apprentice III"
        case .apprentice4: "Apprentice IV"
        case .guru1: "Guru I"
        case .guru2: "Guru II"
        case .master: "Master"
        case .enlightened: "Enlightened"
        case .burned: "Burned"
        }
    }

    var intervalSeconds: TimeInterval? {
        let hour = 3_600.0
        let day = 86_400.0
        return switch self {
        case .lesson, .burned: nil
        case .apprentice1: 4 * hour
        case .apprentice2: 8 * hour
        case .apprentice3: 23 * hour
        case .apprentice4: 47 * hour
        case .guru1: 7 * day
        case .guru2: 14 * day
        case .master: 30 * day
        case .enlightened: 120 * day
        }
    }
}

enum SrsTier: String, Codable, CaseIterable {
    case locked
    case lesson
    case apprentice
    case guru
    case master
    case enlightened
    case burned
}

enum PromptKind: String, Codable {
    case reading
    case meaning
}

enum AnkiProgressMode: String, Codable, CaseIterable, Identifiable {
    case mapIntervals = "Map Anki Intervals → SRS Stages"
    case startInLessons = "Start All in Lessons (Stage 0)"

    var id: String { rawValue }
}

struct ContextSentence: Codable, Hashable {
    var ja: String
    var en: String
}

struct VocabDeck: Identifiable, Codable, Hashable {
    var id: String
    var name: String
    var jpSubtitle: String
    var description: String
    var isAnkiImport: Bool = false
    var createdAt: Date = .now
}

struct VocabItem: Identifiable, Codable, Hashable {
    var id: String
    var deckId: String
    var level: Int
    var word: String
    var readings: [String]
    var meanings: [String]
    var userSynonyms: [String] = []
    var partOfSpeech: String
    var pitchAccent: String?
    var meaningMnemonic: String?
    var readingMnemonic: String?
    var contextSentences: [ContextSentence] = []
    var unlocked: Bool = true
    var srsStage: SrsStage = .lesson
    var nextReviewAt: Date?

    var tier: SrsTier {
        if !unlocked { return .locked }
        return switch srsStage {
        case .lesson: .lesson
        case .apprentice1, .apprentice2, .apprentice3, .apprentice4: .apprentice
        case .guru1, .guru2: .guru
        case .master: .master
        case .enlightened: .enlightened
        case .burned: .burned
        }
    }

    var isLessonAvailable: Bool {
        unlocked && srsStage == .lesson
    }

    func isReviewDue(at now: Date = .now) -> Bool {
        guard unlocked, srsStage >= .apprentice1, srsStage < .burned, let due = nextReviewAt else {
            return false
        }
        return due <= now
    }
}

struct StudySettings: Codable, Hashable {
    var userName: String = "student"
    var lessonBatchSize: Int = 5
    var guruUnlockThreshold: Double = 0.90
    var showPitchAccentInReview: Bool = true
}
