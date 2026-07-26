import Combine
import Foundation

struct LeaderboardUiState: Equatable {
    var loading = true
    var entries: [LeaderboardEntry] = []
    var error: String?
}

@MainActor
final class LeaderboardViewModel: ObservableObject {
    @Published private(set) var state = LeaderboardUiState()

    private let service: FactSwipeServicing
    private let dateProvider: () -> Date

    init(service: FactSwipeServicing, dateProvider: @escaping () -> Date = Date.init) {
        self.service = service
        self.dateProvider = dateProvider
    }

    func refresh() async {
        state.loading = true
        state.error = nil
        do {
            state.entries = try await service.fetchLeaderboard(date: dateString())
            state.loading = false
        } catch {
            state.loading = false
            state.error = error.localizedDescription
        }
    }

    private func dateString() -> String {
        let formatter = DateFormatter()
        formatter.calendar = Calendar(identifier: .gregorian)
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter.string(from: dateProvider())
    }
}

