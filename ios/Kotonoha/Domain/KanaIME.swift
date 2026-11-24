import Foundation

enum AnswerVerdict: Equatable {
    case correct
    case shake(hint: String)
    case incorrect
}

enum KanaIME {
    private static let table: [(String, String)] = [
        ("shi", "し"), ("chi", "ち"), ("tsu", "つ"), ("fu", "ふ"), ("ji", "じ"),
        ("kya", "きゃ"), ("kyu", "きゅ"), ("kyo", "きょ"),
        ("sha", "しゃ"), ("shu", "しゅ"), ("sho", "しょ"),
        ("cha", "ちゃ"), ("chu", "ちゅ"), ("cho", "ちょ"),
        ("nya", "にゃ"), ("nyu", "にゅ"), ("nyo", "にょ"),
        ("hya", "ひゃ"), ("hyu", "ひゅ"), ("hyo", "ひょ"),
        ("mya", "みゃ"), ("myu", "みゅ"), ("myo", "みょ"),
        ("rya", "りゃ"), ("ryu", "りゅ"), ("ryo", "りょ"),
        ("gya", "ぎゃ"), ("gyu", "ぎゅ"), ("gyo", "ぎょ"),
        ("ja", "じゃ"), ("ju", "じゅ"), ("jo", "じょ"),
        ("bya", "びゃ"), ("byu", "びゅ"), ("byo", "びょ"),
        ("pya", "ぴゃ"), ("pyu", "ぴゅ"), ("pyo", "ぴょ"),
        ("ka", "か"), ("ki", "き"), ("ku", "く"), ("ke", "け"), ("ko", "こ"),
        ("sa", "さ"), ("si", "し"), ("su", "す"), ("se", "せ"), ("so", "そ"),
        ("ta", "た"), ("ti", "ち"), ("tu", "つ"), ("te", "て"), ("to", "と"),
        ("na", "な"), ("ni", "に"), ("nu", "ぬ"), ("ne", "ね"), ("no", "の"),
        ("ha", "は"), ("hi", "ひ"), ("hu", "ふ"), ("he", "へ"), ("ho", "ほ"),
        ("ma", "ま"), ("mi", "み"), ("mu", "む"), ("me", "め"), ("mo", "も"),
        ("ya", "や"), ("yu", "ゆ"), ("yo", "よ"),
        ("ra", "ら"), ("ri", "り"), ("ru", "る"), ("re", "れ"), ("ro", "ろ"),
        ("wa", "わ"), ("wo", "を"), ("nn", "ん"), ("n'", "ん"),
        ("ga", "が"), ("gi", "ぎ"), ("gu", "ぐ"), ("ge", "げ"), ("go", "ご"),
        ("za", "ざ"), ("zi", "じ"), ("zu", "ず"), ("ze", "ぜ"), ("zo", "ぞ"),
        ("da", "だ"), ("di", "ぢ"), ("du", "づ"), ("de", "で"), ("do", "ど"),
        ("ba", "ば"), ("bi", "び"), ("bu", "ぶ"), ("be", "べ"), ("bo", "ぼ"),
        ("pa", "ぱ"), ("pi", "ぴ"), ("pu", "ぷ"), ("pe", "ぺ"), ("po", "ぽ"),
        ("a", "あ"), ("i", "い"), ("u", "う"), ("e", "え"), ("o", "お"), ("-", "ー")
    ]

    static func toHiragana(_ input: String, commitTrailingN: Bool = false) -> String {
        let chars = Array(input.lowercased())
        var out = ""
        var i = 0
        let vowels: Set<Character> = ["a", "i", "u", "e", "o", "y"]
        let consonants: Set<Character> = Set("bcdfghjkmpqrstvwxz")

        while i < chars.count {
            let c = chars[i]
            let next: Character? = (i + 1 < chars.count) ? chars[i + 1] : nil

            if c == "n" {
                if next == nil && commitTrailingN {
                    out.append("ん")
                    i += 1
                    continue
                }
                if let next, next != "'" && next != "n" && !vowels.contains(next) && next.isASCII && next.isLetter {
                    out.append("ん")
                    i += 1
                    continue
                }
            }

            if let next, c == next, consonants.contains(c) {
                out.append("っ")
                i += 1
                continue
            }

            var matched = false
            for len in stride(from: min(3, chars.count - i), through: 1, by: -1) {
                let slice = String(chars[i..<(i + len)])
                if let pair = table.first(where: { $0.0 == slice }) {
                    out.append(pair.1)
                    i += len
                    matched = true
                    break
                }
            }

            if !matched {
                out.append(c)
                i += 1
            }
        }
        return out
    }

    static func evaluateReading(_ raw: String, accepted: [String]) -> AnswerVerdict {
        let converted = toHiragana(raw.trimmingCharacters(in: .whitespacesAndNewlines), commitTrailingN: true)
            .replacingOccurrences(of: " ", with: "")
        if converted.isEmpty { return .shake(hint: "Type the kana reading.") }
        if converted.range(of: "[A-Za-z]", options: .regularExpression) != nil {
            return .shake(hint: "Finish typing the kana reading (leftover romaji).")
        }
        return accepted.contains(converted) ? .correct : .incorrect
    }

    static func evaluateMeaning(_ raw: String, accepted: [String], synonyms: [String] = []) -> AnswerVerdict {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty { return .shake(hint: "Type the English meaning.") }

        func norm(_ s: String) -> String {
            s.lowercased()
                .replacingOccurrences(of: "^(to|a|an|the) ", with: "", options: .regularExpression)
                .trimmingCharacters(in: .whitespacesAndNewlines)
        }

        let targetSet = Set((accepted + synonyms).map(norm))
        return targetSet.contains(norm(trimmed)) ? .correct : .incorrect
    }
}
