import Foundation

struct ReaderExcerpt: Codable, Equatable, Identifiable {
    var id = UUID()
    var page: Int
    var hue: String
    var quote: String
    var comment: String
    var translation: String
    var created = Date()
    var lines: [ReaderLine] = []
    var segments: [String] = []
}

enum ReaderNotebook {
    static func markdown(title: String, entries: [ReaderExcerpt]) -> String {
        var seen = Set<UUID>()
        var order: [String] = []
        var bins: [String: [ReaderExcerpt]] = [:]
        for e in entries where seen.insert(e.id).inserted {
            if bins[e.hue] == nil { order.append(e.hue) }
            bins[e.hue, default: []].append(e)
        }
        var out = "# \(esc(title))\n\n共 \(seen.count) 条摘录，\(order.count) 类标注\n"
        for hue in order {
            let rows = bins[hue]!.sorted { $0.page == $1.page ? $0.created < $1.created : $0.page < $1.page }
            out += "\n## \(esc(hue))\n"
            for e in rows {
                out += "\n### 第 \(e.page) 页\n"
                for (name,text) in [("原文",e.quote),("译文",e.translation),("批注",e.comment)] where !text.isEmpty {
                    out += "\n**\(name)**\n\n\(quote(text))\n"
                }
            }
        }
        return out
    }

    static func quote(_ s: String) -> String {
        esc(s).split(separator: "\n", omittingEmptySubsequences: false).map { "> " + $0 }.joined(separator: "\n")
    }

    static func esc(_ raw: String) -> String {
        let text = raw.replacingOccurrences(of: "\r\n", with: "\n").replacingOccurrences(of: "\r", with: "\n")
        return text.split(separator: "\n", omittingEmptySubsequences: false).map { line -> String in
            var s = ""
            for ch in line {
                switch ch {
                case "&": s += "&amp;"
                case "<": s += "&lt;"
                case ">": s += "&gt;"
                case "\"": s += "&quot;"
                case "'": s += "&#39;"
                case "\\", "`", "*", "_", "[", "]", "(", ")", "!", "#", "|", "{", "}", "~":
                    s += "\\" + String(ch)
                default: s += String(ch)
                }
            }
            if let c = s.first, c == " " || c == "\t" || "-+".contains(c) { s = "\\" + s }
            return s
        }.joined(separator: "\n")
    }

    #if TEST
    static func selfTest() {
        let id = UUID(), t0 = Date(timeIntervalSince1970: 1_700_000_000), t1 = t0.addingTimeInterval(50)
        let rows = [
            ReaderExcerpt(id: id, page: 3, hue: "质疑", quote: "后", comment: "评*", translation: "译", created: t1),
            ReaderExcerpt(id: UUID(), page: 2, hue: "质疑", quote: "![x](http://e.test)\n<script>", comment: "- 列", translation: "[点](http://e.test)", created: t0),
            ReaderExcerpt(id: id, page: 8, hue: "赞同", quote: "重复", comment: "丢", translation: "弃", created: t0),
            ReaderExcerpt(id: UUID(), page: 1, hue: "方法", quote: "首", comment: "注", translation: "译", created: t0)
        ]
        let md = markdown(title: "笔记<img>", entries: rows)
        precondition(md.hasPrefix("# 笔记&lt;img&gt;"))
        precondition(md.contains("共 3 条摘录，2 类标注"))
        precondition(!md.contains("赞同") && !md.contains("<script>") && !md.contains("![x](") && !md.contains("](http"))
        precondition(md.range(of: "质疑")!.lowerBound < md.range(of: "方法")!.lowerBound)
        precondition(md.range(of: "第 2 页")!.lowerBound < md.range(of: "第 3 页")!.lowerBound)
        precondition(md.contains("**原文**") && md.contains("**译文**") && md.contains("**批注**") && md.contains("\\!\\[x\\]\\(http://e.test\\)"))
    }
    #endif
}
