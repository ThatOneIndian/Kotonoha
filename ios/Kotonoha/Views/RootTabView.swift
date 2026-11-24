import SwiftUI

enum ActiveSessionModal: String, Identifiable {
    case lessons
    case reviews

    var id: String { rawValue }
}

struct RootTabView: View {
    @Environment(FlashcardStore.self) private var store
    @State private var selectedTab: Int = 0
    @State private var activeModal: ActiveSessionModal?

    var body: some View {
        TabView(selection: $selectedTab) {
            HomeView(
                onStartLessons: { activeModal = .lessons },
                onStartReviews: { activeModal = .reviews },
                onOpenAnkiImport: { selectedTab = 3 }
            )
            .tabItem {
                Label("Dashboard", systemImage: "sparkles")
            }
            .badge(store.dueReviews.count)
            .tag(0)

            LevelsView()
                .tabItem {
                    Label("Levels", systemImage: "square.stack.3d.up.fill")
                }
                .tag(1)

            BrowseCardsView()
                .tabItem {
                    Label("Vocab", systemImage: "character.book.closed.fill.ja")
                }
                .tag(2)

            AnkiImportView(onImported: { selectedTab = 1 })
                .tabItem {
                    Label("Anki Import", systemImage: "square.and.arrow.down.fill")
                }
                .tag(3)

            SettingsView()
                .tabItem {
                    Label("Settings", systemImage: "gearshape.fill")
                }
                .tag(4)
        }
        .tint(HoshizoraTheme.periwinkle)
        .fullScreenCover(item: $activeModal) { modal in
            switch modal {
            case .lessons:
                LessonSessionView()
                    .environment(store)
            case .reviews:
                ReviewSessionView()
                    .environment(store)
            }
        }
    }
}
