import Foundation
import SQLite3

struct AnkiParsedNote: Identifiable, Hashable {
    let id = UUID()
    var word: String
    var reading: String
    var meaning: String
    var sentenceJa: String
    var intervalDays: Double
}

enum AnkiImporter {
    /// Cleans Anki HTML tags, `[sound:...]` tags, and extracts `漢字[かんじ]` furigana brackets.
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

    /// Parses Anki `.txt` / `.tsv` exported files.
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
            let sentence = cols.count >= 4 ? cleanField(cols[3]) : ""
            let ivl = cols.count >= 5 ? (Double(cleanField(cols[4])) ?? 0) : 0

            guard !bracket.word.isEmpty, !meaning.isEmpty else { continue }
            results.append(
                AnkiParsedNote(
                    word: bracket.word,
                    reading: reading.isEmpty ? bracket.word : reading,
                    meaning: meaning,
                    sentenceJa: sentence,
                    intervalDays: ivl
                )
            )
        }
        return results
    }

    /// Native SQLite3 outline hook for reading `notes.flds` (0x1F delimited) + `cards.ivl` from an extracted `.apkg` `collection.anki2` / `collection.anki21` database.
    static func readCollectionSqlite(at sqlitePath: String) -> [AnkiParsedNote] {
        var db: OpaquePointer?
        guard sqlite3_open_v2(sqlitePath, &db, SQLITE_OPEN_READONLY, nil) == SQLITE_OK else {
            return []
        }
        defer { sqlite3_close(db) }

        let sql = """
        SELECT n.flds, COALESCE(MAX(c.ivl), 0)
        FROM notes n
        LEFT JOIN cards c ON c.nid = n.id
        GROUP BY n.id
        LIMIT 2000;
        """

        var stmt: OpaquePointer?
        guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return [] }
        defer { sqlite3_finalize(stmt) }

        var notes: [AnkiParsedNote] = []
        while sqlite3_step(stmt) == SQLITE_ROW {
            guard let cStr = sqlite3_column_text(stmt, 0) else { continue }
            let fldsRaw = String(cString: cStr)
            let ivl = Double(sqlite3_column_int(stmt, 1))
            let fields = fldsRaw.components(separatedBy: "\u{1F}")
            guard fields.count >= 2 else { continue }
            let bracket = splitBracketNotation(fields[0])
            let reading = fields.count >= 3 ? cleanField(fields[1]) : bracket.reading
            let meaning = fields.count >= 3 ? cleanField(fields[2]) : cleanField(fields[1])
            let sentence = fields.count >= 4 ? cleanField(fields[3]) : ""
            notes.append(
                AnkiParsedNote(
                    word: bracket.word,
                    reading: reading.isEmpty ? bracket.word : reading,
                    meaning: meaning,
                    sentenceJa: sentence,
                    intervalDays: max(0, ivl)
                )
            )
        }
        return notes
    }

    static func toVocabItems(
        notes: [AnkiParsedNote],
        deckId: String,
        mode: AnkiProgressMode,
        now: Date = .now
    ) -> [VocabItem] {
        notes.enumerated().map { index, note in
            let level = (index / 10) + 1
            let stage: SrsStage = (mode == .mapIntervals)
                ? WaniKaniSrsEngine.mapAnkiIntervalToStage(days: note.intervalDays)
                : .lesson
            let unlocked = (mode == .mapIntervals) ? (stage > .lesson || level == 1) : (level == 1)
            return VocabItem(
                id: "anki-\(UUID().uuidString)",
                deckId: deckId,
                level: level,
                word: note.word,
                readings: [note.reading],
                meanings: note.meaning.components(separatedBy: ",").map { $0.trimmingCharacters(in: .whitespaces) },
                partOfSpeech: "Vocabulary",
                contextSentences: note.sentenceJa.isEmpty ? [] : [ContextSentence(ja: note.sentenceJa, en: "")],
                unlocked: unlocked,
                srsStage: stage,
                nextReviewAt: stage.intervalSeconds.map { now.addingTimeInterval($0) }
            )
        }
    }
}
