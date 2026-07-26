import Foundation

final class AppContainer {
    private let baseURL: URL
    let userStore: UserIdentifying
    let service: FactSwipeServicing

    init() {
        #if DEBUG
        baseURL = URL(string: "http://localhost:3000")!
        #else
        baseURL = URL(string: "http://localhost:3000")!
        #endif
        let store = UserStore()
        userStore = store
        service = APIClient(baseURL: baseURL, userStore: store)
    }
}

