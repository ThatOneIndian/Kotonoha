import Foundation

/// Lightweight Supabase PostgREST + RPC sync client (zero external dependencies required for offline builds).
actor SupabaseSyncService {
    let projectURL: URL?
    let anonKey: String?

    init(
        projectURLString: String? = ProcessInfo.processInfo.environment["SUPABASE_URL"],
        anonKey: String? = ProcessInfo.processInfo.environment["SUPABASE_ANON_KEY"]
    ) {
        self.projectURL = projectURLString.flatMap(URL.init(string:))
        self.anonKey = anonKey
    }

    var isConfigured: Bool {
        projectURL != nil && !(anonKey ?? "").isEmpty
    }

    func joinGroupByShareCode(_ code: String, accessToken: String) async throws -> String {
        guard let base = projectURL, let key = anonKey else {
            throw URLError(.badURL)
        }
        var req = URLRequest(url: base.appendingPathComponent("rest/v1/rpc/join_group_by_share_code"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(key, forHTTPHeaderField: "apikey")
        req.setValue("Bearer \(accessToken)", forHTTPHeaderField: "Authorization")
        req.httpBody = try JSONSerialization.data(withJSONObject: ["p_share_code": code])

        let (data, _) = try await URLSession.shared.data(for: req)
        return String(data: data, encoding: .utf8) ?? ""
    }
}
