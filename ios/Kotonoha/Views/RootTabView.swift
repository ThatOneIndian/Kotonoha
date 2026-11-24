import SwiftUI

enum ActiveSessionRoute: Identifiable {
    case lessons(StudyScope)
    case reviews(StudyScope)

    var id: String {
        switch self {
        case .lessons(let scope): "lessons-\(scope.id)"
        case .reviews(let scope): "reviews-\(scope.id)"
        }
    }
}

struct RootTabView: View {
    @Environment(FlashcardStore.self) private var store
    @State private var selectedTab: Int = 0
    @State private var activeSession: ActiveSessionRoute?

    var body: some View {
        TabView(selection: $selectedTab) {
            HomeView(
                onStartLessons: { scope in activeSession = .lessons(scope) },
                onStartReviews: { scope in activeSession = .reviews(scope) },
                onOpenGroups: { selectedTab = 1 },
                onOpenImport: { selectedTab = 3 }
            )
            .tabItem {
                Label("Dashboard", systemImage: "sparkles")
            }
            .badge(store.dueReviews(for: .global).count)
            .tag(0)

            GroupsView(
                onStartLessons: { id in activeSession = .lessons(.group(id)) },
                onStartReviews: { id in activeSession = .reviews(.group(id)) }
            )
            .tabItem {
                Label("Groups", systemImage: "square.stack.3d.up.fill")
            }
            .tag(1)

            BrowseCardsView()
                .tabItem {
                    Label("Vocab", systemImage: "character.book.closed.fill.ja")
                }
                .tag(2)

            ImportView(onImported: { selectedTab = 1 })
                .tabItem {
                    Label("Import", systemImage: "square.and.arrow.down.fill")
                }
                .tag(3)

            SettingsView()
                .tabItem {
                    Label("Settings", systemImage: "gearshape.fill")
                }
                .tag(4)
        }
        .tint(HoshizoraTheme.periwinkle)
        .fullScreenCover(item: $activeSession) { route in
            switch route {
            case .lessons(let scope):
                LessonSessionView(scope: scope)
                    .environment(store)
            case .reviews(let scope):
                ReviewSessionView(scope: scope)
                    .environment(store)
            }
        }
    }
}
