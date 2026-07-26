import Foundation

final class MockFactSwipeService: FactSwipeServicing {
    var cards: [Card] = []
    var judgmentResult = JudgmentResult(
        correct: true,
        verdict: .real,
        evidence: "证据",
        misleadingPoints: "迷惑点",
        tip: "技巧",
        sourceName: "来源",
        sourceUrl: "https://example.com"
    )
    var stats = UserStats(
        todayAccuracy: 0.86,
        streak: 3,
        totalJudged: 42,
        weakestCategory: .tech
    )
    var leaderboard: [LeaderboardEntry] = []
    var submitted: (cardId: Int, guess: Guess, timeSpentMs: Int)?
    var feedback: (cardId: Int, valuable: Bool)?

    func fetchTodayCards() async throws -> [Card] {
        cards
    }

    func submitJudgment(
        userId: String,
        cardId: Int,
        guess: Guess,
        timeSpentMs: Int
    ) async throws -> JudgmentResult {
        submitted = (cardId, guess, timeSpentMs)
        return judgmentResult
    }

    func sendFeedback(userId: String, cardId: Int, valuable: Bool) async throws {
        feedback = (cardId, valuable)
    }

    func fetchLeaderboard(date: String) async throws -> [LeaderboardEntry] {
        leaderboard
    }

    func fetchStats(userId: String) async throws -> UserStats {
        stats
    }
}

struct MockUserStore: UserIdentifying {
    let userId = "test-user"
}

func makeCard(id: Int = 1, category: FactSwipeTests.Category = .tech) -> Card {
    Card(
        id: id,
        title: "测试标题",
        summary: "测试摘要",
        imageUrl: nil,
        imageCredit: nil,
        category: category,
        difficulty: 3,
        sensitive: false,
        publishDate: "2026-06-13"
    )
}
