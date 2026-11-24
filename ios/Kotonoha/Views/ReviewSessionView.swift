import SwiftUI

private struct ReviewPromptTask: Identifiable {
    let id = UUID()
    let item: VocabItem
    let kind: PromptKind
}

struct ReviewSessionView: View {
    @Environment(FlashcardStore.self) private var store
    @Environment(\.dismiss) private var dismiss

    let scope: StudyScope
    @State private var queue: [ReviewPromptTask] = []
    @State private var completedHalves: [String: Int] = [:]
    @State private var mistakes: [String: Int] = [:]
    @State private var input: String = ""
    @State private var feedback: String?
    @State private var isAnswered = false
    @State private var wasCorrect = false
    @State private var stageBanner: String?

    var body: some View {
        ZStack {
            StarfieldView()

            VStack(spacing: 18) {
                HStack {
                    Text(queue.isEmpty ? "Complete" : "\(queue.count) prompts left")
                        .font(HoshizoraTheme.uiFont(size: 14))
                        .foregroundStyle(HoshizoraTheme.textSecondary)
                    Spacer()
                    Button("Wrap Up") { dismiss() }
                        .foregroundStyle(HoshizoraTheme.periwinkle)
                }

                Spacer()

                if let task = queue.first {
                    VStack(spacing: 16) {
                        if let stageBanner {
                            Text(stageBanner)
                                .font(HoshizoraTheme.uiFont(size: 13, weight: .bold))
                                .foregroundStyle(HoshizoraTheme.tierGuru)
                        }

                        Text(task.item.word)
                            .font(HoshizoraTheme.uiFont(size: 46, weight: .medium))
                            .foregroundStyle(HoshizoraTheme.textPrimary)

                        Text(task.kind == .reading ? "VOCABULARY READING (かな)" : "VOCABULARY MEANING (ENGLISH)")
                            .font(HoshizoraTheme.uiFont(size: 12, weight: .semibold))
                            .foregroundStyle(task.kind == .reading ? HoshizoraTheme.tierGuru : HoshizoraTheme.periwinkle)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 8)
                            .background(HoshizoraTheme.elevatedSurface)
                            .clipShape(RoundedRectangle(cornerRadius: 10))

                        TextField(
                            task.kind == .reading ? "答え (romaji → かな)" : "English meaning",
                            text: Binding(
                                get: { input },
                                set: { newValue in
                                    input = task.kind == .reading ? KanaIME.toHiragana(newValue) : newValue
                                }
                            )
                        )
                        .multilineTextAlignment(.center)
                        .font(HoshizoraTheme.uiFont(size: 22))
                        .padding(14)
                        .background(HoshizoraTheme.elevatedSurface)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                        .foregroundStyle(HoshizoraTheme.textPrimary)
                        .onSubmit { submitOrAdvance(task) }

                        if let feedback {
                            Text(feedback)
                                .font(HoshizoraTheme.uiFont(size: 14))
                                .foregroundStyle(wasCorrect ? HoshizoraTheme.statusCorrect : HoshizoraTheme.starGold)
                        }

                        Button(isAnswered ? "Next Prompt →" : "Check") {
                            submitOrAdvance(task)
                        }
                        .buttonStyle(.borderedProminent)
                        .tint(HoshizoraTheme.periwinkle)
                    }
                    .glassCard()
                } else {
                    VStack(spacing: 12) {
                        Text("All Reviews Done!")
                            .font(HoshizoraTheme.displayFont(size: 28))
                            .foregroundStyle(HoshizoraTheme.textPrimary)
                        Button("Return") { dismiss() }
                            .buttonStyle(.borderedProminent)
                            .tint(HoshizoraTheme.periwinkle)
                    }
                    .glassCard()
                }

                Spacer()
            }
            .padding(20)
        }
        .onAppear {
            queue = store.dueReviews(for: scope).flatMap { item in
                [ReviewPromptTask(item: item, kind: .reading), ReviewPromptTask(item: item, kind: .meaning)]
            }
        }
    }

    private func submitOrAdvance(_ task: ReviewPromptTask) {
        if isAnswered {
            let current = queue.removeFirst()
            if !wasCorrect { queue.append(current) }
            input = ""
            feedback = nil
            stageBanner = nil
            isAnswered = false
            return
        }

        let verdict = task.kind == .reading
            ? KanaIME.evaluateReading(input, accepted: task.item.readings)
            : KanaIME.evaluateMeaning(input, accepted: task.item.meanings, synonyms: task.item.userSynonyms)

        switch verdict {
        case .shake(let hint):
            feedback = hint
        case .correct:
            isAnswered = true
            wasCorrect = true
            feedback = "Correct!"
            let done = (completedHalves[task.item.id] ?? 0) + 1
            completedHalves[task.item.id] = done
            if done >= 2, let result = store.submitItemReview(itemId: task.item.id, incorrectCount: mistakes[task.item.id] ?? 0) {
                let arrow = result.next > result.previous ? "▲" : "▼"
                stageBanner = "\(arrow) \(result.next.title)"
            }
        case .incorrect:
            isAnswered = true
            wasCorrect = false
            mistakes[task.item.id, default: 0] += 1
            let expected = task.kind == .reading
                ? task.item.readings.joined(separator: " / ")
                : task.item.meanings.joined(separator: "; ")
            feedback = "Expected: \(expected)"
        }
    }
}
