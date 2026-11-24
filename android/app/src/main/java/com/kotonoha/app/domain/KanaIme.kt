package com.kotonoha.app.domain

sealed interface AnswerVerdict {
    data object Correct : AnswerVerdict
    data class Shake(val hint: String) : AnswerVerdict
    data object Incorrect : AnswerVerdict
}

object KanaIme {
    private val table = listOf(
        "shi" to "し", "chi" to "ち", "tsu" to "つ", "fu" to "ふ", "ji" to "じ",
        "kya" to "きゃ", "kyu" to "きゅ", "kyo" to "きょ",
        "sha" to "しゃ", "shu" to "しゅ", "sho" to "しょ",
        "cha" to "ちゃ", "chu" to "ちゅ", "cho" to "ちょ",
        "nya" to "にゃ", "nyu" to "にゅ", "nyo" to "にょ",
        "hya" to "ひゃ", "hyu" to "ひゅ", "hyo" to "ひょ",
        "mya" to "みゃ", "myu" to "みゅ", "myo" to "みょ",
        "rya" to "りゃ", "ryu" to "りゅ", "ryo" to "りょ",
        "gya" to "ぎゃ", "gyu" to "ぎゅ", "gyo" to "ぎょ",
        "ja" to "じゃ", "ju" to "じゅ", "jo" to "じょ",
        "ka" to "か", "ki" to "き", "ku" to "く", "ke" to "け", "ko" to "こ",
        "sa" to "さ", "si" to "し", "su" to "す", "se" to "せ", "so" to "そ",
        "ta" to "た", "ti" to "ち", "tu" to "つ", "te" to "て", "to" to "と",
        "na" to "な", "ni" to "に", "nu" to "ぬ", "ne" to "ね", "no" to "の",
        "ha" to "は", "hi" to "ひ", "hu" to "ふ", "he" to "へ", "ho" to "ほ",
        "ma" to "ま", "mi" to "み", "mu" to "む", "me" to "め", "mo" to "mo".let { "も" },
        "ya" to "や", "yu" to "ゆ", "yo" to "よ",
        "ra" to "ら", "ri" to "り", "ru" to "る", "re" to "れ", "ro" to "ろ",
        "wa" to "わ", "wo" to "を", "nn" to "ん", "n'" to "ん",
        "ga" to "が", "gi" to "ぎ", "gu" to "ぐ", "ge" to "げ", "go" to "ご",
        "za" to "ざ", "zi" to "じ", "zu" to "ず", "ze" to "ぜ", "zo" to "ぞ",
        "da" to "だ", "di" to "ぢ", "du" to "づ", "de" to "で", "do" to "ど",
        "ba" to "ば", "bi" to "び", "bu" to "ぶ", "be" to "べ", "bo" to "ぼ",
        "pa" to "ぱ", "pi" to "ぴ", "pu" to "ぷ", "pe" to "ぺ", "po" to "ぽ",
        "a" to "あ", "i" to "い", "u" to "う", "e" to "え", "o" to "お", "-" to "ー",
    )

    private val vowels = setOf('a', 'i', 'u', 'e', 'o', 'y')
    private val consonants = "bcdfghjkmpqrstvwxz".toSet()

    fun toHiragana(input: String, commitTrailingN: Boolean = false): String {
        val lower = input.lowercase()
        val sb = StringBuilder()
        var i = 0
        while (i < lower.length) {
            val c = lower[i]
            val next = lower.getOrNull(i + 1)

            if (c == 'n') {
                if (next == null && commitTrailingN) {
                    sb.append('ん'); i += 1; continue
                }
                if (next != null && next != '\'' && next != 'n' && next !in vowels && next in 'a'..'z') {
                    sb.append('ん'); i += 1; continue
                }
            }
            if (next != null && c == next && c in consonants) {
                sb.append('っ'); i += 1; continue
            }

            var matched = false
            for (len in minOf(3, lower.length - i) downTo 1) {
                val sub = lower.substring(i, i + len)
                val kana = table.firstOrNull { it.first == sub }?.second
                if (kana != null) {
                    sb.append(kana)
                    i += len
                    matched = true
                    break
                }
            }
            if (!matched) {
                sb.append(c)
                i += 1
            }
        }
        return sb.toString()
    }

    fun evaluateReading(raw: String, accepted: List<String>): AnswerVerdict {
        val converted = toHiragana(raw.trim(), commitTrailingN = true).replace(" ", "")
        if (converted.isEmpty()) return AnswerVerdict.Shake("Enter the kana reading.")
        if (converted.any { it in 'a'..'z' || it in 'A'..'Z' }) {
            return AnswerVerdict.Shake("Finish typing the kana reading (leftover romaji).")
        }
        return if (converted in accepted) AnswerVerdict.Correct else AnswerVerdict.Incorrect
    }

    fun evaluateMeaning(raw: String, accepted: List<String>, synonyms: List<String> = emptyList()): AnswerVerdict {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return AnswerVerdict.Shake("Enter the English meaning.")
        fun norm(s: String) = s.lowercase().replace(Regex("^(to|a|an|the)\\s+"), "").trim()
        val targets = (accepted + synonyms).map(::norm).toSet()
        return if (norm(trimmed) in targets) AnswerVerdict.Correct else AnswerVerdict.Incorrect
    }
}
