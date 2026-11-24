import SwiftUI

struct SettingsView: View {
    @Environment(FlashcardStore.self) private var store

    var body: some View {
        @Bindable var bindableStore = store

        NavigationStack {
            ZStack {
                StarfieldView()

                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        Text("Settings")
                            .font(HoshizoraTheme.displayFont(size: 32))
                            .foregroundStyle(HoshizoraTheme.textPrimary)

                        VStack(spacing: 16) {
                            Stepper(
                                "Lesson Batch Size: \(store.settings.lessonBatchSize)",
                                value: $bindableStore.settings.lessonBatchSize,
                                in: 1...25
                            )

                            Toggle(
                                "Show Pitch Accent After Answering",
                                isOn: $bindableStore.settings.showPitchAccentInReview
                            )
                            .tint(HoshizoraTheme.periwinkle)
                        }
                        .foregroundStyle(HoshizoraTheme.textPrimary)
                        .glassCard()

                        Button(role: .destructive) {
                            store.resetToSeedData()
                        } label: {
                            Text("Reset to Factory Vocabulary Levels")
                                .font(HoshizoraTheme.uiFont(size: 15, weight: .medium))
                                .frame(maxWidth: .infinity)
                        }
                        .glassCard()
                    }
                    .padding(20)
                }
            }
            .toolbar(.hidden, for: .navigationBar)
        }
    }
}
