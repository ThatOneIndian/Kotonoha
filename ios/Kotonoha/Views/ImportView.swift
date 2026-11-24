import SwiftUI
import UniformTypeIdentifiers

struct ImportView: View {
    @Environment(FlashcardStore.self) private var store
    let onImported: () -> Void

    @State private var importSource: Int = 0 // 0 = Class Handout, 1 = Anki
    @State private var selectedGroupId: String = "group-japn3001-l6"
    @State private var rawInput: String = """
    1 注文 ちゅうもん to order
    2 勤める つとめる to work for
    """
    @State private var mode: AnkiProgressMode = .startInLessons
    @State private var showingFilePicker = false

    private var previewNotes: [AnkiParsedNote] {
        importSource == 0
            ? AnkiImporter.parseClassHandout(rawInput)
            : AnkiImporter.parseTextExport(rawInput)
    }

    var body: some View {
        NavigationStack {
            ZStack {
                StarfieldView()

                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        Text("Import into Group")
                            .font(HoshizoraTheme.displayFont(size: 30))
                            .foregroundStyle(HoshizoraTheme.textPrimary)

                        Picker("Source", selection: $importSource) {
                            Text("Class Handout / PDF").tag(0)
                            Text("Anki (.apkg / .tsv)").tag(1)
                        }
                        .pickerStyle(.segmented)

                        VStack(alignment: .leading, spacing: 12) {
                            Picker("Target Group", selection: $selectedGroupId) {
                                ForEach(store.groups) { group in
                                    Text(group.name).tag(group.id)
                                }
                            }

                            if importSource == 1 {
                                Button("Choose .apkg or .tsv File") {
                                    showingFilePicker = true
                                }
                                .buttonStyle(.borderedProminent)
                                .tint(HoshizoraTheme.periwinkle)

                                Picker("Anki Progress", selection: $mode) {
                                    ForEach(AnkiProgressMode.allCases) { opt in
                                        Text(opt.rawValue).tag(opt)
                                    }
                                }
                            }

                            TextEditor(text: $rawInput)
                                .frame(height: 120)
                                .scrollContentBackground(.hidden)
                                .padding(8)
                                .background(HoshizoraTheme.elevatedSurface)
                                .clipShape(RoundedRectangle(cornerRadius: 12))
                                .foregroundStyle(HoshizoraTheme.textPrimary)

                            HStack {
                                Text("\(previewNotes.count) items ready")
                                    .font(HoshizoraTheme.uiFont(size: 13))
                                    .foregroundStyle(HoshizoraTheme.textSecondary)
                                Spacer()
                                Button("Add to Group") {
                                    let target = store.groups.contains(where: { $0.id == selectedGroupId })
                                        ? selectedGroupId
                                        : (store.groups.first?.id ?? "")
                                    guard !target.isEmpty else { return }
                                    store.addImportedNotes(previewNotes, toGroupId: target, mode: mode)
                                    onImported()
                                }
                                .buttonStyle(.borderedProminent)
                                .tint(HoshizoraTheme.tierApprentice)
                                .disabled(previewNotes.isEmpty)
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
                if case .success(let url) = result,
                   url.pathExtension.lowercased() != "apkg",
                   let text = try? String(contentsOf: url, encoding: .utf8) {
                    rawInput = text
                }
            }
        }
    }
}
