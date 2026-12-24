// tvOS nu are browser web, deci aplicația e nativă: citește catalogul public UBIQUA și redă cu AVPlayer.
import SwiftUI
import AVKit

@main struct UbiquaTV: App { var body: some Scene { WindowGroup { ContentView() } } }

struct Item: Identifiable, Hashable {
    let id: Int
    let name: String
    let country: String
    let urls: [URL]
}

enum Catalog {
    static let base = "https://ubiqua.fediverse.ro/catalog/"

    /// .json.gz: se sare peste antetul gzip, restul e flux deflate
    static func rows(_ file: String) async throws -> [[Any]] {
        let (data, _) = try await URLSession.shared.data(from: URL(string: base + file)!)
        var bytes = [UInt8](data)
        if bytes.count > 18, bytes[0] == 0x1f, bytes[1] == 0x8b {
            let flags = bytes[3]
            var i = 10
            if flags & 4 != 0 { i += 2 + Int(bytes[i]) + Int(bytes[i + 1]) << 8 }
            for bit: UInt8 in [8, 16] where flags & bit != 0 { while i < bytes.count && bytes[i] != 0 { i += 1 }; i += 1 }
            if flags & 2 != 0 { i += 2 }
            guard i < bytes.count - 8 else { throw URLError(.cannotDecodeContentData) }
            bytes = Array(bytes[i ..< bytes.count - 8])
            bytes = [UInt8](try (Data(bytes) as NSData).decompressed(using: .zlib) as Data)
        }
        return (try JSONSerialization.jsonObject(with: Data(bytes)) as? [[Any]]) ?? []
    }

    static func countryName(_ code: String) -> String {
        Locale(identifier: "ro_RO").localizedString(forRegionCode: code == "UK" ? "GB" : code) ?? code
    }

    static func tv() async throws -> [Item] {
        try await rows("tv.json.gz").enumerated().compactMap { n, r in
            guard r.count > 3, let name = r[0] as? String, let cc = r[1] as? String, let list = r[3] as? [String] else { return nil }
            let urls = list.compactMap(URL.init(string:))
            return urls.isEmpty ? nil : Item(id: n, name: name, country: countryName(cc), urls: urls)
        }
    }

    static func cameras() async throws -> [Item] {
        try await rows("cams.json.gz").enumerated().compactMap { n, r in
            guard r.count > 8, let name = r[0] as? String, let cc = r[3] as? String, r[7] as? String == "h",
                  let s = r[8] as? String, let url = URL(string: s) else { return nil }
            return Item(id: n, name: name, country: countryName(cc), urls: [url])
        }
    }
}

struct ContentView: View {
    var body: some View {
        TabView {
            Browser(load: Catalog.tv).tabItem { Text("TV") }
            Browser(load: Catalog.cameras).tabItem { Text("Camere") }
        }
    }
}

struct Browser: View {
    let load: () async throws -> [Item]
    @State private var items: [Item] = []
    @State private var query = ""
    @State private var message = "Se încarcă…"
    @State private var playing: Item?

    private var shown: [Item] {
        query.isEmpty ? items : items.filter { $0.name.localizedStandardContains(query) || $0.country.localizedStandardContains(query) }
    }

    var body: some View {
        NavigationStack {
            if items.isEmpty {
                VStack(spacing: 30) { Text(message); Button("Încearcă din nou") { Task { await refresh() } } }
            } else {
                List(shown) { item in
                    Button { playing = item } label: {
                        HStack { Text(item.name); Spacer(); Text(item.country).foregroundStyle(.secondary) }
                    }
                }
                .searchable(text: $query, prompt: "Nume sau țară")
            }
        }
        .task { if items.isEmpty { await refresh() } }
        .fullScreenCover(item: $playing) { PlayerView(item: $0) }
    }

    private func refresh() async {
        message = "Se încarcă…"
        do { items = try await load().sorted { ($0.country, $0.name) < ($1.country, $1.name) } }
        catch { message = "Catalogul nu poate fi încărcat." }
    }
}

struct PlayerView: View {
    let item: Item
    @State private var player = AVQueuePlayer()

    var body: some View {
        VideoPlayer(player: player)
            .ignoresSafeArea()
            .onAppear {
                // adresele de rezervă urmează în coadă
                for url in item.urls { player.insert(AVPlayerItem(url: url), after: nil) }
                player.play()
            }
            .onDisappear { player.pause(); player.removeAllItems() }
    }
}
