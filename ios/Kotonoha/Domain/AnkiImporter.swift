import Foundation
import SQLite3

struct AnkiParsedNote: Identifiable, Hashable {
    let id = UUID()
    var word: String
    var reading: String
    var meaning: String
    var usageNote: String = ""
    var intervalDays: Double = 0
}

enum AnkiImporter {
    static func cleanField(_ raw: String) -> String {
        raw
            .replacingOccurrences(of: "\\[sound:[^\\]]+\\]", with: "", options: .regularExpression)
            .replacingOccurrences(of: "<[^>]+>", with: "", options: .regularExpression)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }

    static func splitBracketNotation(_ raw: String) -> (word: String, reading: String) {
        let cleaned = cleanField(raw)
        guard cleaned.contains("[") else { return (cleaned, "") }
        let word = cleaned.replacingOccurrences(of: "\\[[^\\]]*\\]", with: "", options: .regularExpression)
        let reading = cleaned.replacingOccurrences(
            of: "([^\\s\\[]+)\\[([^\\]]+)\\]",
            with: "$2",
            options: .regularExpression
        )
        return (word, reading)
    }

    /// Parses numbered Japanese class worksheets / PDF extracted lines (`1 注文 ちゅうもん to order...`).
    static func parseClassHandout(_ text: String) -> [AnkiParsedNote] {
        var results: [AnkiParsedNote] = []
        for rawLine in text.components(separatedBy: .newlines) {
            let trimmed = rawLine.trimmingCharacters(in: .whitespacesAndNewlines)
            if trimmed.isEmpty || trimmed.hasPrefix("#") || trimmed.hasPrefix("JAPN") { continue }
            let stripped = trimmed.replacingOccurrences(of: "^\\d+[.)\\s\\t]+", with: "", options: .regularExpression)
            let tokens = stripped.split(separator: " ", maxSplits: 2, omittingEmptySubsequences: true).map(String.init)
            guard tokens.count >= 3 else { continue }
            results.append(
                AnkiParsedNote(
                    word: tokens[0],
                    reading: tokens[1],
                    meaning: tokens[2],
                    usageNote: tokens[2]
                )
            )
        }
        return results
    }

    static func parseTextExport(_ text: String) -> [AnkiParsedNote] {
        var separator: Character = "\t"
        var results: [AnkiParsedNote] = []

        for line in text.components(separatedBy: .newlines) {
            let trimmed = line.trimmingCharacters(in: .whitespacesAndNewlines)
            if trimmed.isEmpty { continue }
            if trimmed.hasPrefix("#") {
                if trimmed.hasPrefix("#separator:comma") { separator = "," }
                else if trimmed.hasPrefix("#separator:pipe") { separator = "|" }
                continue
            }
            let cols = trimmed.split(separator: separator, omittingEmptySubsequences: false).map(String.init)
            guard cols.count >= 2 else { continue }
            let bracket = splitBracketNotation(cols[0])
            let reading = cols.count >= 3 ? cleanField(cols[1]) : bracket.reading
            let meaning = cols.count >= 3 ? cleanField(cols[2]) : cleanField(cols[1])
            let note = cols.count >= 4 ? cleanField(cols[3]) : ""
            let ivl = cols.count >= 5 ? (Double(cleanField(cols[4])) ?? 0) : 0
            guard !bracket.word.isEmpty, !meaning.isEmpty else { continue }
            results.append(
                AnkiParsedNote(
                    word: bracket.word,
                    reading: reading.isEmpty ? bracket.word : reading,
                    meaning: meaning,
                    usageNote: note,
                    intervalDays: ivl
                )
            )
        }
        return results
    }

    static func readCollectionSqlite(at sqlitePath: String) -> [AnkiParsedNote] {
        var db: OpaquePointer?
        guard sqlite3_open_v2(sqlitePath, &db, SQLITE_OPEN_READONLY, nil) == SQLITE_OK else { return [] }
        defer { sqlite3_close(db) }

        let sql = "SELECT n.flds, COALESCE(MAX(c.ivl), 0) FROM notes n LEFT JOIN cards c ON c.nid = n.id GROUP BY n.id LIMIT 2000;"
        var stmt: OpaquePointer?
        guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return [] }
        defer { sqlite3_finalize(stmt) }

        var notes: [AnkiParsedNote] = []
        while sqlite3_step(stmt) == SQLITE_ROW {
            guard let cStr = sqlite3_column_text(stmt, 0) else { continue }
            let fields = String(cString: cStr).components(separatedBy: "\u{1F}")
            let ivl = Double(sqlite3_column_int(stmt, 1))
            guard fields.count >= 2 else { continue }
            let bracket = splitBracketNotation(fields[0])
            let reading = fields.count >= 3 ? cleanField(fields[1]) : bracket.reading
            let meaning = fields.count >= 3 ? cleanField(fields[2]) : cleanField(fields[1])
            notes.append(AnkiParsedNote(word: bracket.word, reading: reading.isEmpty ? bracket.word : reading, meaning: meaning, intervalDays: max(0, ivl)))
        }
        return notes
    }

    static func toVocabItems(
        notes: [AnkiParsedNote],
        groupId: String,
        unitNumber: Int = 1,
        mode: AnkiProgressMode,
        now: Date = .now
    ) -> [VocabItem] {
        notes.map { note in
            let stage: SrsStage = (mode == .mapIntervals)
                ? WaniKaniSrsEngine.mapAnkiIntervalToStage(days: note.intervalDays)
                : .lesson
            return VocabItem(
                id: "imp-\(UUID().uuidString)",
                groupId: groupId,
                unitNumber: unitNumber,
                word: note.word,
                readings: [note.reading],
                meanings: note.meaning.components(separatedBy: CharacterSet(charactersIn: ",;")).map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty },
                partOfSpeech: "Vocabulary",
                usageNote: note.usageNote.isEmpty ? nil : note.usageNote,
                unlocked: true,
                srsStage: stage,
                nextReviewAt: stage.intervalSeconds.map { now.addingTimeInterval($0) }
            )
        }
    }
}
