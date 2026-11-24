import Foundation

enum WaniKaniSrsEngine {
    static func graduateLesson(_ item: VocabItem, now: Date = .now) -> VocabItem {
        var copy = item
        copy.unlocked = true
        copy.srsStage = .apprentice1
        copy.nextReviewAt = SrsStage.apprentice1.intervalSeconds.map { now.addingTimeInterval($0) }
        return copy
    }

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

    /// Evaluates unit unlocking independently per StudyGroup (`open` vs `leveled`).
    static func unlockEligibleUnits(
        in items: [VocabItem],
        groups: [StudyGroup],
        threshold: Double = 0.90
    ) -> [VocabItem] {
        let groupMap = Dictionary(uniqueKeysWithValues: groups.map { ($0.id, $0) })
        var unlockedKeys = Set<String>()

        for group in groups where group.progressionMode == .leveled {
            let groupItems = items.filter { $0.groupId == group.id }
            let units = Array(Set(groupItems.map(\.unitNumber))).sorted()
            if let first = units.first { unlockedKeys.insert("\(group.id):\(first)") }

            for idx in 0..<max(0, units.count - 1) {
                let unit = units[idx]
                let unitItems = groupItems.filter { $0.unitNumber == unit }
                let guruCount = unitItems.filter { $0.srsStage >= .guru1 }.count
                let ratio = unitItems.isEmpty ? 0.0 : Double(guruCount) / Double(unitItems.count)
                if unlockedKeys.contains("\(group.id):\(unit)") && ratio >= threshold {
                    unlockedKeys.insert("\(group.id):\(units[idx + 1])")
                }
            }
        }

        return items.map { item in
            guard let group = groupMap[item.groupId], group.progressionMode == .leveled else {
                if item.unlocked { return item }
                var copy = item
                copy.unlocked = true
                return copy
            }
            guard !item.unlocked && unlockedKeys.contains("\(item.groupId):\(item.unitNumber)") else {
                return item
            }
            var copy = item
            copy.unlocked = true
            return copy
        }
    }
}
