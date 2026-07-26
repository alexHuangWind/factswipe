import Foundation

struct CardsResponseDTO: Decodable {
    let cards: [Card]
}

struct JudgmentRequestDTO: Encodable {
    let userId: String
    let cardId: Int
    let guess: Guess
    let timeSpentMs: Int
}

struct JudgmentResponseDTO: Decodable {
    let correct: Bool?
    let verdict: Verdict
    let evidence: String
    let misleadingPoints: String
    let tip: String
    let sourceName: String
    let sourceUrl: String

    func toModel() -> JudgmentResult {
        JudgmentResult(
            correct: correct,
            verdict: verdict,
            evidence: evidence,
            misleadingPoints: misleadingPoints,
            tip: tip,
            sourceName: sourceName,
            sourceUrl: sourceUrl
        )
    }
}

struct FeedbackRequestDTO: Encodable {
    let userId: String
    let cardId: Int
    let valuable: Bool
}

struct FeedbackResponseDTO: Decodable {
    let ok: Bool
}

struct LeaderboardResponseDTO: Decodable {
    let entries: [LeaderboardEntry]
}

struct StatsResponseDTO: Decodable {
    let todayAccuracy: Double?
    let streak: Int
    let totalJudged: Int
    let weakestCategory: Category?

    func toModel() -> UserStats {
        UserStats(
            todayAccuracy: todayAccuracy,
            streak: streak,
            totalJudged: totalJudged,
            weakestCategory: weakestCategory
        )
    }
}

