import SwiftUI

struct LessonSessionView: View {
    @Environment(FlashcardStore.self) private var store
    @Environment(\.dismiss) private var dismiss

    @State private var index: Int = 0
    @State private var batch: [VocabItem] = []

    var body: some View {
        ZStack {
            StarfieldView()

            VStack(spacing: 20) {
                HStack {
                    Text(batch.isEmpty ? "Lessons" : "Lesson \(index + 1) of \(batch.count)")
                        .font(HoshizoraTheme.uiFont(size: 14, weight: .semibold))
                        .foregroundStyle(HoshizoraTheme.tierApprentice)
                    Spacer()
                    Button("Close") { dismiss() }
                        .foregroundStyle(HoshizoraTheme.periwinkle)
                }

                Spacer()

                if index < batch.count {
                    let item = batch[index]
                    VStack(spacing: 14) {
                        Text("Level \(item.level) • \(item.partOfSpeech)")
                            .font(HoshizoraTheme.uiFont(size: 12))
                            .foregroundStyle(HoshizoraTheme.textMuted)
                        Text(item.readings.joined(separator: " / "))
                            .font(HoshizoraTheme.uiFont(size: 18))
                            .foregroundStyle(HoshizoraTheme.periwinkle)
                        Text(item.word)
                            .font(HoshizoraTheme.uiFont(size: 46, weight: .medium))
                            .foregroundStyle(HoshizoraTheme.textPrimary)
                        Text(item.meanings.joined(separator: ", "))
                            .font(HoshizoraTheme.uiFont(size: 22, weight: .medium))
                            .foregroundStyle(HoshizoraTheme.tierApprentice)

                        if let mnemonic = item.meaningMnemonic {
                            Divider().overlay(HoshizoraTheme.subtleBorder)
                            Text(mnemonic)
                                .font(HoshizoraTheme.uiFont(size: 14))
                                .foregroundStyle(HoshizoraTheme.textSecondary)
                                .multilineTextAlignment(.center)
                        }
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 20)
                    .glassCard()

                    Spacer()

                    HStack(spacing: 12) {
                        Button("Previous") {
                            index = max(0, index - 1)
                        }
                        .buttonStyle(.bordered)
                        .disabled(index == 0)

                        Spacer()

                        if index + 1 < batch.count {
                            Button("Next →") {
                                index += 1
                            }
                            .buttonStyle(.borderedProminent)
                            .tint(HoshizoraTheme.tierApprentice)
                        } else {
                            Button("Unlock Apprentice I (\(batch.count))") {
                                store.completeLessonBatch(batch.map(\.id))
                                dismiss()
                            }
                            .buttonStyle(.borderedProminent)
                            .tint(HoshizoraTheme.tierApprentice)
                        }
                    }
                } else {
                    Text("No lessons waiting.")
                        .foregroundStyle(HoshizoraTheme.textSecondary)
                    Spacer()
                }
            }
            .padding(20)
        }
        .onAppear {
            batch = Array(store.availableLessons.prefix(store.settings.lessonBatchSize))
        }
    }
}
