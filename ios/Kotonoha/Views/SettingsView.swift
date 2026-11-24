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
                        Text("Settings & Sync")
                            .font(HoshizoraTheme.displayFont(size: 32))
                            .foregroundStyle(HoshizoraTheme.textPrimary)

                        VStack(alignment: .leading, spacing: 8) {
                            Text("Supabase Cloud Sync")
                                .font(HoshizoraTheme.displayFont(size: 20))
                                .foregroundStyle(HoshizoraTheme.textPrimary)
                            Text("Configure SUPABASE_URL and SUPABASE_ANON_KEY to sync Study Groups, Share Codes (#JAPN3001-L6), and personal SRS stages across devices.")
                                .font(HoshizoraTheme.uiFont(size: 13))
                                .foregroundStyle(HoshizoraTheme.textSecondary)
                        }
                        .glassCard()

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
                            Text("Reset to Seed Groups (JAPN 3001 L6 + JLPT)")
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
