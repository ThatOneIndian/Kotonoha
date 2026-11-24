import SwiftUI
import UniformTypeIdentifiers

struct AnkiImportView: View {
    @Environment(FlashcardStore.self) private var store
    let onImported: () -> Void

    @State private var deckTitle: String = "Anki Core Vocab"
    @State private var rawTsv: String = """
    約束[やくそく]\tやくそく\tPromise, appointment\t友達と約束しました。\t18
    準備[じゅんび]\tじゅんび\tPreparation\t旅行の準備をする。\t5
    懐かしい[なつかしい]\tなつかしい\tNostalgic\t懐かしい歌ですね。\t0
    """
    @State private var mode: AnkiProgressMode = .mapIntervals
    @State private var showingFilePicker = false
    @State private var statusMessage: String?

    private var previewNotes: [AnkiParsedNote] {
        AnkiImporter.parseTextExport(rawTsv)
    }

    var body: some View {
        NavigationStack {
            ZStack {
                StarfieldView()

                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        Text("Import from Anki")
                            .font(HoshizoraTheme.displayFont(size: 30))
                            .foregroundStyle(HoshizoraTheme.textPrimary)

                        Text("Supports `.apkg` SQLite packages (via native SQLite3) and `.txt`/`.tsv` exports.")
                            .font(HoshizoraTheme.uiFont(size: 14))
                            .foregroundStyle(HoshizoraTheme.textSecondary)

                        VStack(alignment: .leading, spacing: 12) {
                            Button {
                                showingFilePicker = true
                            } label: {
                                Label("Choose .apkg or .txt / .tsv File", systemImage: "doc.badge.plus")
                                    .frame(maxWidth: .infinity)
                            }
                            .buttonStyle(.borderedProminent)
                            .tint(HoshizoraTheme.periwinkle)

                            if let statusMessage {
                                Text(statusMessage)
                                    .font(HoshizoraTheme.uiFont(size: 12))
                                    .foregroundStyle(HoshizoraTheme.periwinkle)
                            }

                            Picker("Progress Mode", selection: $mode) {
                                ForEach(AnkiProgressMode.allCases) { option in
                                    Text(option.rawValue).tag(option)
                                }
                            }
                            .pickerStyle(.menu)

                            Text("Paste or edit Anki TSV rows:")
                                .font(HoshizoraTheme.uiFont(size: 13))
                                .foregroundStyle(HoshizoraTheme.textSecondary)

                            TextEditor(text: $rawTsv)
                                .frame(height: 110)
                                .scrollContentBackground(.hidden)
                                .padding(8)
                                .background(HoshizoraTheme.elevatedSurface)
                                .clipShape(RoundedRectangle(cornerRadius: 12))
                                .foregroundStyle(HoshizoraTheme.textPrimary)
                        }
                        .glassCard()

                        VStack(alignment: .leading, spacing: 10) {
                            HStack {
                                Text("Preview (\(previewNotes.count) items)")
                                    .font(HoshizoraTheme.displayFont(size: 20))
                                    .foregroundStyle(HoshizoraTheme.textPrimary)
                                Spacer()
                                Button("Import") {
                                    store.importAnkiNotes(previewNotes, deckName: deckTitle, mode: mode)
                                    onImported()
                                }
                                .buttonStyle(.borderedProminent)
                                .tint(HoshizoraTheme.tierApprentice)
                                .disabled(previewNotes.isEmpty)
                            }

                            ForEach(previewNotes) { note in
                                let mappedStage = mode == .mapIntervals
                                    ? WaniKaniSrsEngine.mapAnkiIntervalToStage(days: note.intervalDays)
                                    : .lesson
                                HStack {
                                    Text("\(note.word) (\(note.reading)) — \(note.meaning)")
                                        .font(HoshizoraTheme.uiFont(size: 13))
                                        .foregroundStyle(HoshizoraTheme.textPrimary)
                                    Spacer()
                                    Text(mappedStage.title)
                                        .font(HoshizoraTheme.uiFont(size: 11, weight: .semibold))
                                        .foregroundStyle(HoshizoraTheme.periwinkle)
                                }
                            }
                        }
                        .glassCard()
                    }
                    .padding(20)
                }
            }
            .toolbar(.hidden, for: .navigationBar)
            .fileImporter(
                isPresented: $showingFilePicker,
                allowedContentTypes: [.plainText, .tabSeparatedText, .data]
            ) { result in
                if case .success(let url) = result {
                    deckTitle = url.deletingPathExtension().lastPathComponent
                    if url.pathExtension.lowercased() == "apkg" {
                        statusMessage = "Selected \(url.lastPathComponent) — unzip to temporary directory & invoke AnkiImporter.readCollectionSqlite."
                    } else if let contents = try? String(contentsOf: url, encoding: .utf8) {
                        rawTsv = contents
                        statusMessage = "Loaded \(url.lastPathComponent)."
                    }
                }
            }
        }
    }
}
