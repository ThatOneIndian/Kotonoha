import Foundation

enum WaniKaniSrsEngine {
    static func graduateLesson(_ item: VocabItem, now: Date = .now) -> VocabItem {
        var copy = item
        copy.unlocked = true
        copy.srsStage = .apprentice1
        copy.nextReviewAt = SrsStage.apprentice1.intervalSeconds.map { now.addingTimeInterval($0) }
        return copy
    }

    /// Applies WaniKani's stage transition once both Reading & Meaning prompts are answered.
    static func applyReviewOutcome(
        to item: VocabItem,
        incorrectCount: Int,
        now: Date = .now
    ) -> (updated: VocabItem, previous: SrsStage, next: SrsStage) {
        let prev = item.srsStage
        let nextRaw: Int
        if incorrectCount == 0 {
            nextRaw = min(SrsStage.burned.rawValue, prev.rawValue + 1)
        } else {
            let penaltyFactor = prev >= .guru1 ? 2 : 1
            let drop = Int(ceil(Double(incorrectCount) / 2.0)) * penaltyFactor
            nextRaw = max(SrsStage.apprentice1.rawValue, prev.rawValue - drop)
        }

        let nextStage = SrsStage(rawValue: nextRaw) ?? .apprentice1
        var copy = item
        copy.srsStage = nextStage
        copy.nextReviewAt = nextStage.intervalSeconds.map { now.addingTimeInterval($0) }
        return (copy, prev, nextStage)
    }

    /// Maps Anki card interval (days) to the closest WaniKani SRS stage.
    static func mapAnkiIntervalToStage(days: Double) -> SrsStage {
        if days <= 0 { return .lesson }
        if days < 0.5 { return .apprentice1 }
        if days < 1 { return .apprentice2 }
        if days < 2 { return .apprentice3 }
        if days < 7 { return .apprentice4 }
        if days < 14 { return .guru1 }
        if days < 30 { return .guru2 }
        if days < 120 { return .master }
        if days < 180 { return .enlightened }
        return .burned
    }

    /// Unlocks Level N+1 items when >= threshold (default 90%) of Level N reaches Guru I+.
    static func unlockEligibleLevels(in items: [VocabItem], threshold: Double = 0.90) -> [VocabItem] {
        let levels = Array(Set(items.map(\.level))).sorted()
        var unlockedLevels = Set<Int>()
        if let first = levels.first { unlockedLevels.insert(first) }

        for idx in 0..<max(0, levels.count - 1) {
            let lvl = levels[idx]
            let levelItems = items.filter { $0.level == lvl }
            let guruCount = levelItems.filter { $0.srsStage >= .guru1 }.count
            let ratio = levelItems.isEmpty ? 0.0 : Double(guruCount) / Double(levelItems.count)
            if unlockedLevels.contains(lvl) && ratio >= threshold {
                unlockedLevels.insert(levels[idx + 1])
            }
        }

        return items.map { item in
            guard !item.unlocked && unlockedLevels.contains(item.level) else { return item }
            var unlockedCopy = item
            unlockedCopy.unlocked = true
            return unlockedCopy
        }
    }
}
