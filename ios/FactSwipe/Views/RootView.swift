import SwiftUI

struct RootView: View {
    @StateObject private var practiceVM: PracticeViewModel
    @StateObject private var leaderboardVM: LeaderboardViewModel
    @StateObject private var statsVM: StatsViewModel

    init(container: AppContainer) {
        _practiceVM = StateObject(
            wrappedValue: PracticeViewModel(
                service: container.service,
                userStore: container.userStore
            )
        )
        _leaderboardVM = StateObject(
            wrappedValue: LeaderboardViewModel(service: container.service)
        )
        _statsVM = StateObject(
            wrappedValue: StatsViewModel(
                service: container.service,
                userStore: container.userStore
            )
        )
    }

    var body: some View {
        TabView {
            PracticeView(viewModel: practiceVM)
                .tabItem { Label("练习", systemImage: "house.fill") }
            LeaderboardView(viewModel: leaderboardVM)
                .tabItem { Label("榜单", systemImage: "trophy.fill") }
            StatsView(viewModel: statsVM)
                .tabItem { Label("我的", systemImage: "person.fill") }
        }
        .tint(AppTheme.cyan)
        .preferredColorScheme(.dark)
    }
}

