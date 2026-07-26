import Foundation

struct Card: Codable, Equatable, Identifiable {
    let id: Int
    let title: String
    let summary: String
    let imageUrl: String?
    let imageCredit: String?
    let category: Category
    let difficulty: Int
    let sensitive: Bool
    let publishDate: String
}

struct JudgmentResult: Codable, Equatable {
    let correct: Bool?
    let verdict: Verdict
    let evidence: String
    let misleadingPoints: String
    let tip: String
    let sourceName: String
    let sourceUrl: String
}

struct LeaderboardEntry: Codable, Equatable, Identifiable {
    var id: Int { card.id }
    let card: Card
    let score: Double
    let errorRate: Double
    let attempts: Int
}

struct UserStats: Codable, Equatable {
    let todayAccuracy: Double?
    let streak: Int
    let totalJudged: Int
    let weakestCategory: Category?
}

struct FeedbackState: Equatable, Identifiable {
    var id: Int { card.id }
    let card: Card
    let result: JudgmentResult
}

