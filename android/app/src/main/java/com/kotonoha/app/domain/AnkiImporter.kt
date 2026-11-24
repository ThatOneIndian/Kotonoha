package com.kotonoha.app.domain

import android.database.sqlite.SQLiteDatabase
import java.io.File
import java.io.InputStream
import java.util.UUID
import java.util.zip.ZipInputStream

data class AnkiParsedNote(
    val word: String,
    val reading: String,
    val meaning: String,
    val sentenceJa: String = "",
    val intervalDays: Double = 0.0,
)

object AnkiImporter {
    fun cleanField(raw: String): String =
        raw.replace(Regex("\\[sound:[^\\]]+\\]"), "")
            .replace(Regex("<[^>]+>"), "")
            .trim()

    fun splitBracketNotation(raw: String): Pair<String, String> {
        val cleaned = cleanField(raw)
        if (!cleaned.contains('[')) return cleaned to ""
        val word = cleaned.replace(Regex("\\[[^\\]]*\\]"), "")
        val reading = cleaned.replace(Regex("([^\\s\\[]+)\\[([^\\]]+)\\]"), "$2")
        return word to reading
    }

    fun parseTextExport(text: String): List<AnkiParsedNote> {
        var separator = '\t'
        return text.lineSequence().mapNotNull { line ->
            val trimmed = line.trim()
            if (trimmed.isEmpty()) return@mapNotNull null
            if (trimmed.startsWith("#")) {
                if (trimmed.startsWith("#separator:comma")) separator = ','
                else if (trimmed.startsWith("#separator:pipe")) separator = '|'
                return@mapNotNull null
            }
            val cols = trimmed.split(separator)
            if (cols.size < 2) return@mapNotNull null
            val (word, bracketReading) = splitBracketNotation(cols[0])
            val reading = if (cols.size >= 3) cleanField(cols[1]) else bracketReading
            val meaning = if (cols.size >= 3) cleanField(cols[2]) else cleanField(cols[1])
            val sentence = if (cols.size >= 4) cleanField(cols[3]) else ""
            val ivl = if (cols.size >= 5) cleanField(cols[4]).toDoubleOrNull() ?: 0.0 else 0.0
            if (word.isEmpty() || meaning.isEmpty()) null
            else AnkiParsedNote(word, reading.ifEmpty { word }, meaning, sentence, ivl)
        }.toList()
    }

    /** Extracts `collection.anki21` / `collection.anki2` from an `.apkg` stream and reads `notes` + `cards.ivl`. */
    fun parseApkgStream(apkgStream: InputStream, cacheDir: File): List<AnkiParsedNote> {
        val tempDb = File(cacheDir, "anki_import_${System.currentTimeMillis()}.sqlite")
        try {
            ZipInputStream(apkgStream).use { zis ->
                var entry = zis.nextEntry
                while (entry != null) {
                    if (entry.name == "collection.anki21" || entry.name == "collection.anki2") {
                        tempDb.outputStream().use { out -> zis.copyTo(out) }
                        break
                    }
                    entry = zis.nextEntry
                }
            }
            if (!tempDb.exists()) return emptyList()

            val notes = mutableListOf<AnkiParsedNote>()
            SQLiteDatabase.openDatabase(tempDb.absolutePath, null, SQLiteDatabase.OPEN_READONLY).use { db ->
                db.rawQuery(
                    """
                    SELECT n.flds, COALESCE(MAX(c.ivl), 0)
                    FROM notes n
                    LEFT JOIN cards c ON c.nid = n.id
                    GROUP BY n.id
                    LIMIT 2000
                    """.trimIndent(),
                    null,
                ).use { cursor ->
                    while (cursor.moveToNext()) {
                        val flds = cursor.getString(0).split('\u001F')
                        val ivl = cursor.getDouble(1).coerceAtLeast(0.0)
                        if (flds.size >= 2) {
                            val (word, bracketReading) = splitBracketNotation(flds[0])
                            val reading = if (flds.size >= 3) cleanField(flds[1]) else bracketReading
                            val meaning = if (flds.size >= 3) cleanField(flds[2]) else cleanField(flds[1])
                            if (word.isNotEmpty() && meaning.isNotEmpty()) {
                                notes.add(AnkiParsedNote(word, reading.ifEmpty { word }, meaning, "", ivl))
                            }
                        }
                    }
                }
            }
            return notes
        } finally {
            tempDb.delete()
        }
    }

    fun toVocabItems(
        notes: List<AnkiParsedNote>,
        deckId: String,
        mode: AnkiProgressMode,
        now: Long = System.currentTimeMillis(),
    ): List<VocabItem> = notes.mapIndexed { index, note ->
        val level = (index / 10) + 1
        val stage = if (mode == AnkiProgressMode.MAP_INTERVALS) {
            WaniKaniSrsEngine.mapAnkiIntervalToStage(note.intervalDays)
        } else {
            SrsStage.LESSON
        }
        val unlocked = if (mode == AnkiProgressMode.MAP_INTERVALS) stage.code > 0 || level == 1 else level == 1
        VocabItem(
            id = "anki-${UUID.randomUUID()}",
            deckId = deckId,
            level = level,
            word = note.word,
            readings = listOf(note.reading),
            meanings = note.meaning.split(",").map { it.trim() }.filter { it.isNotEmpty() },
            partOfSpeech = "Vocabulary",
            contextSentences = if (note.sentenceJa.isEmpty()) emptyList() else listOf(ContextSentence(note.sentenceJa, "")),
            unlocked = unlocked,
            srsStage = stage,
            nextReviewAt = stage.intervalMs?.let { now + it },
        )
    }
}
