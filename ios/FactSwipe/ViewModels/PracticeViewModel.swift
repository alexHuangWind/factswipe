import Combine
import Foundation

struct PracticeUiState: Equatable {
    var loading = true
    var submitting = false
    var cards: [Card] = []
    var activeIndex = 0
    var attempted = 0
    var correct = 0
    var error: String?
    var feedback: FeedbackState?

    var activeCard: Card? { cards.indices.contains(activeIndex) ? cards[activeIndex] : nil }
    var progressTotal: Int { min(cards.count, 20) }
    var progressCurrent: Int { cards.isEmpty ? 0 : min(activeIndex + 1, progressTotal) }
    var completed: Bool { !loading && !cards.isEmpty && activeIndex >= cards.count }
}

@MainActor
final class PracticeViewModel: ObservableObject {
    @Published private(set) var state = PracticeUiState()

    private let service: FactSwipeServicing
    private let userStore: UserIdentifying
    private let clock: () -> Date
    private var cardStartedAt: Date

    init(
        service: FactSwipeServicing,
        userStore: UserIdentifying,
        clock: @escaping () -> Date = Date.init
    ) {
        self.service = service
        self.userStore = userStore
        self.clock = clock
        cardStartedAt = clock()
    }

    func loadCards() async {
        state.loading = true
        state.error = nil
        do {
            let cards = try await service.fetchTodayCards()
            cardStartedAt = clock()
            state = PracticeUiState(loading: false, cards: Array(cards.prefix(20)))
        } catch {
            state.loading = false
            state.error = error.localizedDescription
        }
    }

    func submitDecision(_ guess: Guess) async {
        guard let card = state.activeCard, !state.submitting, state.feedback == nil else {
            return
        }
        state.submitting = true
        state.error = nil
        let elapsed = max(0, Int(clock().timeIntervalSince(cardStartedAt) * 1000))

        do {
            let result = try await service.submitJudgment(
                userId: userStore.userId,
                cardId: card.id,
                guess: guess,
                timeSpentMs: elapsed
            )
            handleResult(card: card, guess: guess, result: result)
        } catch {
            state.activeIndex += 1
            state.error = error.localizedDescription
            cardStartedAt = clock()
        }
        state.submitting = false
    }

    func sendFeedback(_ valuable: Bool) async {
        guard let cardId = state.feedback?.card.id else { return }
        try? await service.sendFeedback(
            userId: userStore.userId,
            cardId: cardId,
            valuable: valuable
        )
    }

    func nextCard() {
        state.activeIndex += 1
        state.feedback = nil
        state.error = nil
        cardStartedAt = clock()
    }

    private func handleResult(card: Card, guess: Guess, result: JudgmentResult) {
        if guess == .skip {
            nextCard()
            return
        }
        state.attempted += 1
        if result.correct == true {
            state.correct += 1
        }
        state.feedback = FeedbackState(card: card, result: result)
    }
}

