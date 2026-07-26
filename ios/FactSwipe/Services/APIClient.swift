import Foundation

enum APIError: Error, LocalizedError {
    case badURL
    case badResponse(Int)

    var errorDescription: String? {
        switch self {
        case .badURL: "接口地址无效"
        case .badResponse(let code): "服务器返回错误 \(code)"
        }
    }
}

final class APIClient: FactSwipeServicing {
    private let baseURL: URL
    private let session: URLSession
    private let userStore: UserIdentifying
    private let decoder = JSONDecoder()
    private let encoder = JSONEncoder()

    init(baseURL: URL, userStore: UserIdentifying, session: URLSession = .shared) {
        self.baseURL = baseURL
        self.userStore = userStore
        self.session = session
    }

    func fetchTodayCards() async throws -> [Card] {
        let response: CardsResponseDTO = try await get("/api/cards/today")
        return Array(response.cards.prefix(20))
    }

    func submitJudgment(
        userId: String,
        cardId: Int,
        guess: Guess,
        timeSpentMs: Int
    ) async throws -> JudgmentResult {
        let body = JudgmentRequestDTO(
            userId: userId,
            cardId: cardId,
            guess: guess,
            timeSpentMs: timeSpentMs
        )
        let response: JudgmentResponseDTO = try await post("/api/judgments", body: body)
        return response.toModel()
    }

    func sendFeedback(userId: String, cardId: Int, valuable: Bool) async throws {
        let body = FeedbackRequestDTO(userId: userId, cardId: cardId, valuable: valuable)
        let _: FeedbackResponseDTO = try await post("/api/feedback", body: body)
    }

    func fetchLeaderboard(date: String) async throws -> [LeaderboardEntry] {
        let path = "/api/leaderboard?date=\(date)"
        let response: LeaderboardResponseDTO = try await get(path)
        return Array(response.entries.prefix(10))
    }

    func fetchStats(userId: String) async throws -> UserStats {
        let path = "/api/stats?userId=\(userId)"
        let response: StatsResponseDTO = try await get(path)
        return response.toModel()
    }

    private func get<T: Decodable>(_ path: String) async throws -> T {
        let request = try request(path: path, method: "GET")
        return try await send(request)
    }

    private func post<T: Decodable, Body: Encodable>(_ path: String, body: Body) async throws -> T {
        var request = try request(path: path, method: "POST")
        request.httpBody = try encoder.encode(body)
        return try await send(request)
    }

    private func request(path: String, method: String) throws -> URLRequest {
        guard let url = URL(string: path, relativeTo: baseURL) else { throw APIError.badURL }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        return request
    }

    private func send<T: Decodable>(_ request: URLRequest) async throws -> T {
        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw APIError.badResponse(-1)
        }
        guard (200..<300).contains(http.statusCode) else {
            throw APIError.badResponse(http.statusCode)
        }
        return try decoder.decode(T.self, from: data)
    }
}

