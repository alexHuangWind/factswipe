import Foundation

final class UserStore: UserIdentifying {
    private let defaults: UserDefaults
    private let key = "factswipe.anonymousUserId"

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    var userId: String {
        if let existing = defaults.string(forKey: key) {
            return existing
        }
        let created = UUID().uuidString
        defaults.set(created, forKey: key)
        return created
    }
}

