import Foundation

/// Supabase PostgREST + RPC sync client wired to the Kotonoha project (`thsbeadvjfweckvnjxva`).
actor SupabaseSyncService {
    static let defaultURL = "https://thsbeadvjfweckvnjxva.supabase.co"
    static let defaultPublishableKey = "sb_publishable_X9jJdHarPIjMYpHysvsGAA_T1A11P9y"

    let projectURL: URL
    let publishableKey: String

    init(
        projectURLString: String? = ProcessInfo.processInfo.environment["SUPABASE_URL"],
        publishableKey: String? = ProcessInfo.processInfo.environment["SUPABASE_PUBLISHABLE_KEY"]
    ) {
        self.projectURL = URL(string: projectURLString ?? Self.defaultURL)!
        self.publishableKey = publishableKey ?? Self.defaultPublishableKey
    }

    /// Fetches public / subscribed `study_groups` via PostgREST (`apikey` header only when unauthenticated).
    func fetchPublicGroupsJson(accessToken: String? = nil) async throws -> Data {
        var req = URLRequest(url: projectURL.appendingPathComponent("rest/v1/study_groups"))
        req.httpMethod = "GET"
        req.setValue(publishableKey, forHTTPHeaderField: "apikey")
        if let accessToken, !accessToken.isEmpty {
            req.setValue("Bearer \(accessToken)", forHTTPHeaderField: "Authorization")
        }
        let (data, _) = try await URLSession.shared.data(for: req)
        return data
    }

    /// Joins a classmate's shared Study Group via `/rest/v1/rpc/join_group_by_share_code`.
    func joinGroupByShareCode(_ code: String, accessToken: String) async throws -> String {
        var req = URLRequest(url: projectURL.appendingPathComponent("rest/v1/rpc/join_group_by_share_code"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(publishableKey, forHTTPHeaderField: "apikey")
        req.setValue("Bearer \(accessToken)", forHTTPHeaderField: "Authorization")
        req.httpBody = try JSONSerialization.data(withJSONObject: ["p_share_code": code])

        let (data, _) = try await URLSession.shared.data(for: req)
        return String(data: data, encoding: .utf8) ?? ""
    }
}
