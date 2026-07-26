import Foundation

protocol FactSwipeServicing {
    func fetchTodayCards() async throws -> [Card]
    func submitJudgment(
        userId: String,
        cardId: Int,
        guess: Guess,
        timeSpentMs: Int
    ) async throws -> JudgmentResult
    func sendFeedback(userId: String, cardId: Int, valuable: Bool) async throws
    func fetchLeaderboard(date: String) async throws -> [LeaderboardEntry]
    func fetchStats(userId: String) async throws -> UserStats
}

protocol UserIdentifying {
    var userId: String { get }
}

