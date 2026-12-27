import AppKit
import CryptoKit
import Foundation
import IOKit
import Security
import LocalAuthentication

// Queries from page refresh, inference and verification must not initiate Keychain UI.
// Only a deliberate unlock action may ask the system to grant access.
enum Credential58 {
    static func persist83(_ value:String,write:()throws->OSStatus,readBack:()throws->String,cleanup:()throws->Void)throws {
        guard try write()==errSecSuccess,try readBack()==value else{
            throw Problem("钥匙串保存或回读失败，未清理旧凭据。请解锁后重试。")
        }
        try cleanup()
    }
    static func removing83(_ account:String,expected:String,from input:[String:String])throws->[String:String] {
        guard input[account]==expected else{throw Problem("旧凭据已变化，请重新核对。")}
        var result=input
        result.removeValue(forKey:account)
        return result
    }
    static func silent(_ query:[String:Any])->[String:Any] {
        var q=query
        let context=LAContext()
        context.interactionNotAllowed=true
        q[kSecUseAuthenticationContext as String]=context
        return q
    }
    static func read(_ query:[String:Any],interactive:Bool)throws->String {
        var q=interactive ? query:silent(query)
        q[kSecReturnData as String]=true
        var result:CFTypeRef?
        let code=SecItemCopyMatching(q as CFDictionary,&result)
        if code==errSecItemNotFound{return ""}
        if code==errSecUserCanceled {throw Problem("已取消钥匙串授权，未发送请求。")}
        guard code==errSecSuccess,let data=result as? Data,let text=String(data:data,encoding:.utf8),!text.isEmpty else{
            throw Problem("未能读取密钥。请解锁登录钥匙串，再在对应配置点「授权读取」。未发送请求。")
        }
        return text
    }
    static func state(_ query:[String:Any])->String {
        var q=silent(query)
        q[kSecReturnAttributes as String]=true
        var result:CFTypeRef?
        switch SecItemCopyMatching(q as CFDictionary,&result) {
        case errSecSuccess:return "saved"
        case errSecItemNotFound:return "empty"
        default:return "locked"
        }
    }
}

struct Verification58:Codable {
    var ok:Bool
    var time:Double
    var address:String
    var model:String
    var policy:String
    var revision:UUID?
    func matches(_ p:APIProfile)->Bool {address==p.address && model==p.model && policy==p.policy && revision==p.keyRevision58}
}


// Only for explicit migration or removal of pre-83 accounts.
private enum LocalKeyVault73 {
    private static let lock = NSLock()
    private static let fileURL: URL = {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
            .appendingPathComponent("Muse Glimmer", isDirectory: true)
        return base.appendingPathComponent(".api_vault73.bin")
    }()
    private static let symKey: SymmetricKey? = {
        var hw = ""
        let service = IOServiceGetMatchingService(kIOMainPortDefault, IOServiceMatching("IOPlatformExpertDevice"))
        if service != 0 {
            defer { IOObjectRelease(service) }
            if let prop = IORegistryEntryCreateCFProperty(service, "IOPlatformUUID" as CFString, kCFAllocatorDefault, 0)?.takeRetainedValue() as? String, !prop.isEmpty {
                hw = prop
            }
        }
        guard !hw.isEmpty else{return nil}
        let digest = SHA256.hash(data: Data(("org.museglimmer.mac.localvault.v1|" + hw).utf8))
        return SymmetricKey(data: digest)
    }()
    private static func readAllLocked() throws -> [String: String] {
        var info=stat()
        guard lstat(fileURL.path,&info)==0 else{
            if errno==ENOENT {return [:]}
            throw Problem("无法检查旧密钥文件，请核对访问权限。")
        }
        guard (info.st_mode & S_IFMT)==S_IFREG,info.st_size<=16_777_216,let symKey,let raw = try? Data(contentsOf: fileURL), !raw.isEmpty,
              let box = try? AES.GCM.SealedBox(combined: raw),
              let plain = try? AES.GCM.open(box, using: symKey),
              let dict = try? JSONDecoder().decode([String: String].self, from: plain) else {
            throw Problem("旧密钥文件不可读，已保留原件。请在原设备恢复后再迁移。")
        }
        return dict
    }
    private static func writeAllLocked(_ dict: [String: String]) throws {
        guard let symKey else{throw Problem("无法更新旧密钥文件。")}
        let plain = try JSONEncoder().encode(dict)
        let sealed = try AES.GCM.seal(plain, using: symKey)
        guard let combined = sealed.combined else { throw Problem("本地密钥加密失败。") }
        try combined.write(to: fileURL, options: .atomic)
        try FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: fileURL.path)
        var rv = URLResourceValues()
        rv.isExcludedFromBackup = true
        var u = fileURL
        try? u.setResourceValues(rv)
    }
    static func get(_ account:String)throws->String? {
        lock.lock();defer{lock.unlock()}
        return try readAllLocked()[account]
    }
    static func remove(_ account:String,expected:String?)throws {
        guard let expected else{return}
        lock.lock();defer{lock.unlock()}
        let next=try Credential58.removing83(account,expected:expected,from:readAllLocked())
        try writeAllLocked(next)
    }
}

private enum Account83 {
    static func state(_ account:String,_ query:[String:Any])->String {
        if SessionKeyCache72.get(account) != nil {return "saved"}
        do {if try LocalKeyVault73.get(account) != nil {return "locked"}}
        catch {return "locked"}
        return Credential58.state(query)
    }
    static func save(_ account:String,_ query:[String:Any],_ value:String)throws {
        try EndpointKey55.validate(value)
        let prior=try LocalKeyVault73.get(account)
        let values=[kSecValueData as String:Data(value.utf8)]
        SessionKeyCache72.remove(account)
        try Credential58.persist83(value,write:{
            let status=SecItemUpdate(query as CFDictionary,values as CFDictionary)
            guard status==errSecItemNotFound else{return status}
            var item=query
            item[kSecValueData as String]=Data(value.utf8)
            item[kSecAttrAccessible as String]=kSecAttrAccessibleWhenUnlockedThisDeviceOnly
            return SecItemAdd(item as CFDictionary,nil)
        },readBack:{
            try Credential58.read(query,interactive:false)
        },cleanup:{
            try LocalKeyVault73.remove(account,expected:prior)
        })
        SessionKeyCache72.set(account,value)
    }
    static func remove(_ account:String,_ query:[String:Any])throws {
        let prior=try LocalKeyVault73.get(account)
        SessionKeyCache72.remove(account)
        let status=SecItemDelete(query as CFDictionary)
        guard status==errSecSuccess || status==errSecItemNotFound else{throw Problem("钥匙串删除失败，请解锁后重试。")}
        try LocalKeyVault73.remove(account,expected:prior)
    }
    static func load(_ account:String,_ query:[String:Any],interactive:Bool)throws->String {
        if let cached=SessionKeyCache72.get(account){return cached}
        if let old=try LocalKeyVault73.get(account) {
            guard interactive else{throw Problem("请先在设置中点「授权读取」将旧密钥迁移到登录钥匙串。")}
            try save(account,query,old)
            return old
        }
        let value=try Credential58.read(query,interactive:interactive)
        if !value.isEmpty {SessionKeyCache72.set(account,value)}
        return value
    }
}

// Local per-host// Local per-host/profile API usage & official balance cache (counts & balances only; no keys/prompts).
struct APIUsageRecord77: Codable {
    var calls: Int = 0
    var promptTokens: Int = 0
    var completionTokens: Int = 0
    var totalTokens: Int = 0
    var balanceText: String = ""
    var balanceTime: Double = 0
}
enum APIUsageTracker77 {
    private static let lock = NSLock()
    private static let fileURL: URL = {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
            .appendingPathComponent("Muse Glimmer", isDirectory: true)
        try? FileManager.default.createDirectory(at: base, withIntermediateDirectories: true)
        return base.appendingPathComponent("api_usage77.json")
    }()
    private static var cache: [String: APIUsageRecord77]? = nil
    private static func loadLocked() -> [String: APIUsageRecord77] {
        if let c = cache { return c }
        let d = (try? Data(contentsOf: fileURL)).flatMap { try? JSONDecoder().decode([String: APIUsageRecord77].self, from: $0) } ?? [:]
        cache = d
        return d
    }
    private static func saveLocked(_ dict: [String: APIUsageRecord77]) {
        cache = dict
        if let data = try? JSONEncoder().encode(dict) {
            try? data.write(to: fileURL, options: .atomic)
        }
    }
    static func hostKey(_ address: String) -> String {
        (URL(string: address)?.host ?? address).lowercased()
    }
    static func supportsBalance(_ address: String) -> Bool {
        let h = hostKey(address)
        return h == "api.deepseek.com" || h == "api.moonshot.cn" || h == "api.moonshot.ai"
            || h == "api.siliconflow.cn" || h == "api.siliconflow.com" || h == "openrouter.ai"
    }
    static func billingURL(_ address: String) -> String {
        let h = hostKey(address)
        if h.contains("deepseek.com") { return "https://platform.deepseek.com/usage" }
        if h.contains("dashscope.aliyuncs.com") { return "https://bailian.console.aliyun.com/" }
        if h.contains("bigmodel.cn") { return "https://open.bigmodel.cn/finance-center/finance/overview" }
        if h.contains("moonshot.") { return "https://platform.moonshot.cn/console/pay" }
        if h.contains("siliconflow.") { return "https://cloud.siliconflow.cn/account/ak" }
        if h.contains("openrouter.ai") { return "https://openrouter.ai/credits" }
        return ""
    }
    static func get(_ key: String) -> APIUsageRecord77 {
        lock.lock(); defer { lock.unlock() }
        return loadLocked()[key] ?? APIUsageRecord77()
    }
    static func recordUsage(account k: String, data: Data) {
        guard let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {return}
        let usage = obj["usage"] as? [String: Any] ?? [:]
        let pt = min(1_000_000_000,max(0,usage["prompt_tokens"] as? Int ?? 0))
        let ct = min(1_000_000_000,max(0,usage["completion_tokens"] as? Int ?? 0))
        let tt = min(2_000_000_000,usage["total_tokens"] as? Int ?? (pt + ct))
        lock.lock(); defer { lock.unlock() }
        var dict = loadLocked()
        var rec = dict[k] ?? APIUsageRecord77()
        rec.calls += 1
        rec.promptTokens += max(0, pt)
        rec.completionTokens += max(0, ct)
        rec.totalTokens += max(0, tt)
        dict[k] = rec
        saveLocked(dict)
    }
    static func setBalance(account k: String, text: String) {
        lock.lock(); defer { lock.unlock() }
        var dict = loadLocked()
        var rec = dict[k] ?? APIUsageRecord77()
        rec.balanceText = text
        rec.balanceTime = Date().timeIntervalSince1970
        dict[k] = rec
        saveLocked(dict)
    }
    static func fetchBalance(address: String, key: String, account:String) async throws -> String {
        let h = hostKey(address)
        let endpoint: String
        if h == "api.deepseek.com" { endpoint = "https://api.deepseek.com/user/balance" }
        else if h == "api.moonshot.cn" || h == "api.moonshot.ai" { endpoint = "https://\(h)/" + ["v1", "users", "me", "balance"].joined(separator: "/") }
        else if h == "api.siliconflow.cn" || h == "api.siliconflow.com" { endpoint = "https://\(h)/v1/user/info" }
        else if h == "openrouter.ai" { endpoint = "https://openrouter.ai/api/v1/auth/key" }
        else { throw Problem("该服务商暂不提供 API Key 直查余额接口，请点击「官网账单」查看。") }
        guard let url = URL(string: endpoint) else { throw Problem("余额查询地址无效。") }
        var req = URLRequest(url: url, timeoutInterval: 15)
        req.httpMethod = "GET"
        req.setValue("Bearer " + key, forHTTPHeaderField: "Authorization")
        req.setValue("application/json", forHTTPHeaderField: "Accept")
        let (data, res) = try await StudyLoopback.session.data(for: req)
        guard let http = res as? HTTPURLResponse, http.statusCode == 200,
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            let code = (res as? HTTPURLResponse)?.statusCode ?? 0
            throw Problem(code == 401 ? "密钥无效或已过期（401）" : "余额查询失败（HTTP \(code)）")
        }
        if h == "api.deepseek.com", let infos = obj["balance_infos"] as? [[String: Any]], !infos.isEmpty {
            let pick = infos.first(where: { ($0["currency"] as? String) == "CNY" }) ?? infos[0]
            let cur = (pick["currency"] as? String) == "USD" ? "$" : "¥"
            let raw = pick["total_balance"] as? String ?? String(describing: pick["total_balance"] ?? "0")
            let val = Double(raw).map { String(format: "%.2f", $0) } ?? raw
            let text = cur + val
            setBalance(account: account, text: text)
            return text
        }
        if let d = obj["data"] as? [String: Any] {
            if let avail = d["available_balance"] as? Double {
                let text = String(format: "¥%.2f", avail)
                setBalance(account: account, text: text); return text
            }
            if let tb = d["totalBalance"] as? String, let v = Double(tb) {
                let text = String(format: "¥%.2f", v)
                setBalance(account: account, text: text); return text
            }
            if let b = d["balance"] as? String, let v = Double(b) {
                let text = String(format: "¥%.2f", v)
                setBalance(account: account, text: text); return text
            }
            if let rem = d["limit_remaining"] as? Double {
                let text = String(format: "$%.2f", rem)
                setBalance(account: account, text: text); return text
            }
            if let used = d["usage"] as? Double {
                let text = String(format: "已用 $%.2f", used)
                setBalance(account: account, text: text); return text
            }
        }
        throw Problem("未解析到余额字段。")
    }
}

// In-memory session cache strictly keyed by exact account (never persisted to disk).
private enum SessionKeyCache72 {
    private static let lock = NSLock()
    private static var store = [String: String]()
    static func get(_ account: String) -> String? {
        lock.lock(); defer { lock.unlock() }
        return store[account]
    }
    static func set(_ account: String, _ value: String) {
        lock.lock(); defer { lock.unlock() }
        store[account] = value
    }
    static func remove(_ account: String) {
        lock.lock(); defer { lock.unlock() }
        store.removeValue(forKey: account)
    }
}

// New credentials persist only in the existing login Keychain service.
// Neither the API key nor vault data is part of LibraryMode, backups, or bridge responses.
struct EndpointKey55 {
    let account:String
    init?(_ plan:LibraryMode,_ scope:UUID) {
        guard LibraryMode.allowed(plan.policy,plan.address,plan.remoteModel)?.scheme=="https" else{return nil}
        account=scope.uuidString+"|"+plan.policy+"|"+plan.address
    }
    private var query:[String:Any] {
        [kSecClass as String:kSecClassGenericPassword,kSecAttrService as String:"org.museglimmer.mac.endpoint",
         kSecAttrAccount as String:account,kSecAttrSynchronizable as String:false]
    }
    var state58:String {Account83.state(account,query)}
    var present:Bool{state58=="saved"}
    static func validate(_ text:String)throws {
        guard !text.isEmpty,text.utf8.count<=1024,text.utf8.allSatisfy({$0>32 && $0<127}) else{throw Problem("密钥不能含空格、换行或非 ASCII 字符。")}
    }
    func save(_ text:String)throws {try Account83.save(account,query,text)}
    func remove()throws {try Account83.remove(account,query)}
    func load(interactive:Bool=false)throws->String {try Account83.load(account,query,interactive:interactive)}
}

// Per-profile isolation: library UUID + profile ID + policy + address.
struct ProfileKey57 {
    let account:String
    init?(_ profile:APIProfile,_ scope:UUID) {
        guard profile.isValid,LibraryMode.allowed(profile.policy,profile.address,profile.model)?.scheme=="https" else{return nil}
        account=scope.uuidString+"|"+profile.id+"|"+profile.policy+"|"+profile.address
    }
    init?(id:String,policy:String,address:String,model:String,scope:UUID) {
        guard !id.isEmpty,id.utf8.count<=80,
              LibraryMode.allowed(policy,address,model)?.scheme=="https" else{return nil}
        account=scope.uuidString+"|"+id+"|"+policy+"|"+address
    }
    private var query:[String:Any] {
        [kSecClass as String:kSecClassGenericPassword,kSecAttrService as String:"org.museglimmer.mac.endpoint",
         kSecAttrAccount as String:account,kSecAttrSynchronizable as String:false]
    }
    var state58:String {Account83.state(account,query)}
    var present:Bool{state58=="saved"}
    func save(_ text:String)throws {try Account83.save(account,query,text)}
    func remove()throws {try Account83.remove(account,query)}
    func load(interactive:Bool=false)throws->String {try Account83.load(account,query,interactive:interactive)}
}

struct APIProfile:Codable,Equatable,Identifiable {
    var id:String
    var name:String
    var policy:String // "cloud" | "lan"
    var address:String
    var model:String
    var enabled:Bool=true
    var priority:Int=10
    var tasks:[String]=["chat","translation","analysis"]
    var vision:Bool=false
    var autoApprove:Bool=false
    var keyRevision58:UUID?
    func usage83(_ scope:UUID,balance:Bool=false)->String {
        let parts=[scope.uuidString,id,policy,address,keyRevision58?.uuidString ?? "",balance ? "":model]
        return Data(SHA256.hash(data:Data(parts.joined(separator:"|").utf8))).base64EncodedString()
    }
    var supportsVision:Bool {
        if address=="https://api.deepseek.com/chat/completions" && ["deepseek-v4-pro","deepseek-flash"].contains(model) {return false}
        return vision
    }
    var isValid:Bool {
        guard !id.isEmpty,id.utf8.count<=80,
              id.range(of:#"\A[A-Za-z0-9_-]{1,80}\z"#,options:.regularExpression) != nil,
              !name.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty,name.utf8.count<=120,
              LibraryMode.allowed(policy,address,model) != nil else{return false}
        let validTasks=Set(LibraryMode.Work.allCases.map(\.rawValue))
        return tasks.allSatisfy{validTasks.contains($0)}
    }
    func supports(_ task:LibraryMode.Work)->Bool {
        guard enabled,isValid,tasks.contains(task.rawValue) else{return false}
        if task == .vision {return supportsVision}
        return true
    }
    func asLibraryMode()->LibraryMode {
        var m=LibraryMode()
        m.policy=policy;m.address=address;m.remoteModel=model;m.strategy="api"
        return m
    }
    func forget(_ scope:UUID)throws {
        try ProfileKey57(self,scope)?.remove()
        if id=="legacy-default" {try EndpointKey55(asLibraryMode(),scope)?.remove()}
    }
    func dict(scope:UUID,legacyPlan:LibraryMode?=nil)->[String:Any] {
        var state=ProfileKey57(self,scope)?.state58 ?? "empty"
        if state=="empty",id=="legacy-default" {state=EndpointKey55(asLibraryMode(),scope)?.state58 ?? "empty"}
        let check=legacyPlan?.verification58?[id]
        let valid=check?.matches(self)==true && (state=="saved" || policy=="lan")
        let u=APIUsageTracker77.get(usage83(scope)), balance=APIUsageTracker77.get(usage83(scope,balance:true))
        let uDict:[String:Any]=["calls":u.calls,"totalTokens":u.totalTokens,"balanceText":balance.balanceText,
                                "balanceTime":balance.balanceTime,"balanceSupported":APIUsageTracker77.supportsBalance(address),
                                "billingURL":APIUsageTracker77.billingURL(address)]
        return ["id":id,"name":name,"policy":policy,"address":address,"model":model,
                "enabled":enabled,"priority":priority,"tasks":tasks,"vision":supportsVision,
                "granted83":legacyPlan?.grants83?[id]?.tasks ?? [],"autoApprove":autoApprove,"savedKey":state=="saved","keyState58":state,
                "probe58":valid ? (check?.ok==true ? "passed":"failed"):"none","probeTime58":valid ? (check?.time ?? 0):0,
                "usage77":uDict]
    }
}

enum APIFailure57:Error {
    case preflight(String)
    case rejectedBeforeExecution(Int,String)
    case uncertainExecution(String)
    var message:String {
        switch self {
        case .preflight(let s),.rejectedBeforeExecution(_,let s),.uncertainExecution(let s):return s
        }
    }
}

// Separate from the library format. An unreadable policy never enables sharing.
struct LibraryMode:Codable {
    var policy="local", address="", remoteModel=""
    var mcp=false
    var zoteroSource:String?
    var choice="auto", idle=5
    // Missing strategy on earlier installations always keeps inference local.
    var strategy:String?
    var profiles:[APIProfile]?
    var verification58:[String:Verification58]?
    mutating func recordVerification58(_ p:APIProfile,ok:Bool)throws {
        guard effectiveProfiles.contains(p) else{throw Problem("配置已变化，已忽略旧的验证结果。")}
        var checks=verification58 ?? [:]
        checks[p.id]=Verification58(ok:ok,time:Date().timeIntervalSince1970,address:p.address,model:p.model,policy:p.policy,revision:p.keyRevision58)
        verification58=checks
    }
    var taskRoutes:[String:String]?
    struct Grant83: Codable, Equatable {
        let library: UUID
        let id, address, policy, model: String
        let revision: UUID?
        let tasks: [String]
        func matches(_ p:APIProfile)->Bool {
            id==p.id && address==p.address && policy==p.policy && model==p.model && revision==p.keyRevision58
        }
    }
    var grants83:[String:Grant83]?
    mutating func grant83(_ p:APIProfile, scope:UUID, tasks:[String]) {
        normalize83(scope)
        guard effectiveProfiles.contains(p), policy=="cloud" || policy==p.policy else{return}
        let allowed=Work.allCases.filter{tasks.contains($0.rawValue) && p.supports($0)}.map(\.rawValue)
        guard !allowed.isEmpty else{return}
        var grants=grants83 ?? [:]
        let prior=grants[p.id]?.tasks ?? []
        grants[p.id]=Grant83(library:scope,id:p.id,address:p.address,policy:p.policy,model:p.model,
                            revision:p.keyRevision58,tasks:Set(prior+allowed).sorted())
        grants83=grants
        if profiles==nil {profiles=effectiveProfiles}
        if let i=profiles?.firstIndex(where:{$0.id==p.id}) {profiles?[i].autoApprove=true}
        autoAuthorize=true
        normalize83(scope)
    }
    mutating func normalize83(_ scope:UUID?=nil) {
        // Legacy service and task unions cannot establish individual consent.
        guard autoAuthorize==true,policy != "local",path != "local",var rows=profiles else{
            if autoAuthorize==true || grants83 != nil {revoke()}
            return
        }
        var kept=[String:Grant83]()
        for i in rows.indices {
            let p=rows[i]
            guard let g=grants83?[p.id],scope==nil || g.library==scope,g.matches(p),p.enabled,p.autoApprove,
                  policy=="cloud" || p.policy==policy,!g.tasks.isEmpty,
                  g.tasks.allSatisfy({ Work(rawValue:$0).map(p.supports) == true }) else {
                rows[i].autoApprove=false
                continue
            }
            kept[p.id]=g
        }
        profiles=rows
        grants83=kept.isEmpty ? nil:kept
        autoAuthorize = !kept.isEmpty
        authorizedTasks=Set(kept.values.flatMap(\.tasks)).sorted()
    }
    func permitsBalance83(_ p:APIProfile,sharing:Bool)->Bool {
        sharing && policy=="cloud" && path != "local" && p.enabled && p.isValid && p.policy=="cloud" &&
        effectiveProfiles.contains(p) && APIUsageTracker77.supportsBalance(p.address)
    }
    var autoAuthorize:Bool?
    var authorizedTasks:[String]?
    var autoMask:Bool?
    var path:String { strategy ?? "local" }
    enum Work:String,CaseIterable {
        case chat,translation,analysis,vision
        var label:String {
            switch self {
            case .chat:return "对话"
            case .translation:return "翻译"
            case .analysis:return "文献分析"
            case .vision:return "图像任务"
            }
        }
    }
    var effectiveProfiles:[APIProfile] {
        if let list=profiles {return list}
        guard policy != "local",Self.allowed(policy,address,remoteModel) != nil else{return []}
        let textOnly=address=="https://api.deepseek.com/chat/completions" && ["deepseek-v4-pro","deepseek-flash"].contains(remoteModel)
        let defaultTasks:[String]
        if path=="api" {defaultTasks=textOnly ? ["chat","translation","analysis"]:["chat","translation","analysis","vision"]}
        else if path=="smart" {defaultTasks=textOnly ? ["analysis"]:["analysis","vision"]}
        else {defaultTasks=[]}
        // Legacy migration NEVER silently upgrades per-request confirmation to auto-send.
        return [APIProfile(id:"legacy-default",name:"已迁移配置",policy:policy,address:address,model:remoteModel,
                           enabled:true,priority:1,tasks:defaultTasks,vision:!textOnly,autoApprove:false)]
    }
    func usesAPI(_ task:Work)->Bool {
        if policy=="local" || path=="local" {return false}
        if let route=taskRoutes?[task.rawValue] {
            if route=="local" {return false}
            if route != "auto" {return true}
        }
        if path=="api" {return true}
        if path=="smart" {return task == .analysis || task == .vision}
        return false
    }
    func candidates(for task:Work,requireAutoAuth:Bool=false)->[APIProfile] {
        guard policy != "local",path != "local" else{return []}
        if taskRoutes?[task.rawValue]=="local" {return []}
        let preferredId=taskRoutes?[task.rawValue]
        let list=effectiveProfiles.enumerated().filter { _,p in
            guard (policy=="cloud" || policy==p.policy),p.supports(task) else{return false}
            if requireAutoAuth {return isAutoAuthorized(for:task,profile:p)}
            return true
        }
        return list.sorted { a,b in
            let aPref=(preferredId != nil && preferredId != "auto" && a.element.id==preferredId)
            let bPref=(preferredId != nil && preferredId != "auto" && b.element.id==preferredId)
            if aPref != bPref {return aPref}
            if a.element.priority != b.element.priority {return a.element.priority < b.element.priority}
            return a.offset < b.offset
        }.map(\.element)
    }
    func isAutoAuthorized(for task:Work,profile:APIProfile)->Bool {
        guard autoAuthorize==true,
              (authorizedTasks ?? []).contains(task.rawValue),
              profile.autoApprove,let grant=grants83?[profile.id],grant.matches(profile),grant.tasks.contains(task.rawValue),
              profile.supports(task) else{return false}
        return true
    }
    // Snapshot the actual routing decisions, without consulting credentials or making requests.
    func routeSummary59(_ task:Work,sharing:Bool)->[String:Any] {
        func row(_ kind:String,_ ids:[String]=[])->[String:Any] {
            ["kind":kind,"ids":ids]
        }
        if !usesAPI(task) {return row(choice=="off" ? "off":"local")}
        guard sharing else{return row(path=="api" ? "private":"privateLocal")}
        guard validPlan else{return row("invalid")}
        let automatic=candidates(for:task,requireAutoAuth:true)
        if !automatic.isEmpty {return row("auto",automatic.map(\.id))}
        if let first=candidates(for:task).first {return row("confirm",[first.id])}
        return row("missing")
    }
    static let applicationPages59=[
        "ali":"https://bailian.console.aliyun.com/cn-beijing/model/settings/api-key",
        "deep":"https://platform.deepseek.com/api_keys",
        "glm":"https://bigmodel.cn/usercenter/proj-mgmt/apikeys"
    ]
    var hasAutoAuthorization:Bool {
        autoAuthorize==true && !(authorizedTasks ?? []).isEmpty && effectiveProfiles.contains{$0.enabled && $0.autoApprove}
    }
    var validPlan:Bool {
        guard ["local","smart","api"].contains(path),["off","auto","q4","q9"].contains(choice),
              path != "smart" || choice != "off" else{return false}
        if let list=profiles {
            guard Set(list.map(\.id)).count==list.count,list.allSatisfy({$0.isValid}) else{return false}
            if path=="local" {return true}
            return ["lan","cloud"].contains(policy) && list.contains{$0.enabled && $0.isValid}
        }
        if policy=="local" {return path=="local"}
        return Self.allowed(policy,address,remoteModel) != nil
    }
    func sameRoute(_ other:Self)->Bool {
        path==other.path && choice==other.choice && policy==other.policy &&
        address==other.address && remoteModel==other.remoteModel &&
        profiles==other.profiles && taskRoutes==other.taskRoutes &&
        autoAuthorize==other.autoAuthorize && authorizedTasks==other.authorizedTasks &&
        grants83==other.grants83 && autoMask==other.autoMask
    }
    static func mask(_ s:String)->String {
        s.replacingOccurrences(of:#"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}"#,with:"[邮箱]",options:.regularExpression)
         .replacingOccurrences(of:#"(?<!\d)(?:1[3-9]\d{9}|\d{17}[\dXx]|\d{7,})(?!\d)"#,with:"[号码]",options:.regularExpression)
    }
    func inferenceRequest(_ text:String,photo:Data?,key:String,task:Work)throws->URLRequest {
        guard validPlan,usesAPI(task),policy != "local",!text.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty,
              (task == .vision) == (photo != nil) else{throw Problem("当前模式不允许此请求。")}
        var request=try self.request(text,key)
        if let photo {
            if address=="https://api.deepseek.com/chat/completions" && ["deepseek-v4-pro","deepseek-flash"].contains(remoteModel){throw Problem("此预设用于文字分析，请为图片选择通义或智谱视觉模型。")}
            guard photo.count<=8_000_000,photo.starts(with:[0xff,0xd8]) else{throw Problem("请使用小于 8 MB 的图片。")}
            let line=Line(user:true,text:text,photo:photo)
            request.httpBody=try payload(line.body)
        }
        return request
    }
    func inferenceRequest(for profile:APIProfile,text:String,photo:Data?,key:String,task:Work)throws->URLRequest {
        guard profile.supports(task),!text.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty,
              (task == .vision) == (photo != nil) else{throw Problem("所选 API 配置不支持当前任务。")}
        let single=profile.asLibraryMode()
        var request=try single.request(text,key)
        if let photo {
            guard profile.supportsVision else{throw Problem("此配置仅支持文字，请为图片选择支持视觉的模型。")}
            guard photo.count<=8_000_000,photo.starts(with:[0xff,0xd8]) else{throw Problem("请使用小于 8 MB 的图片。")}
            let line=Line(user:true,text:text,photo:photo)
            request.httpBody=try single.payload(line.body)
        }
        return request
    }
    func loadKey(for profile:APIProfile,scope:UUID,interactive:Bool=false)throws->String {
        guard profile.policy=="cloud" || profile.address.hasPrefix("https://") else{return ""}
        if let k=ProfileKey57(profile,scope) {
            let v=try k.load(interactive:interactive)
            if !v.isEmpty {return v}
        }
        if profile.id=="legacy-default",let legacy=EndpointKey55(profile.asLibraryMode(),scope) {
            return try legacy.load(interactive:interactive)
        }
        return ""
    }
    var links=[[String]]()
    static func file(_ dir:URL)->URL { dir.appendingPathComponent("GlimmerMode25.settings") }
    static func read(_ dir:URL)->Self {
        guard let data=try? Data(contentsOf:file(dir)),var result=try? JSONDecoder().decode(Self.self,from:data) else{return Self()}
        result.normalize83()
        return result
    }
    func write(_ dir:URL)throws {
        try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
        try JSONEncoder().encode(self).write(to:Self.file(dir),options:.atomic)
    }
    static func allowed(_ policy:String,_ address:String,_ modelName:String)->URL? {
        guard ["lan","cloud"].contains(policy),address.utf8.count<400,
              modelName.range(of:#"\A[A-Za-z0-9][A-Za-z0-9_./:+-]{0,119}\z"#,options:.regularExpression) != nil,
              (policy=="cloud" && ["https://api.deepseek.com/chat/completions","https://open.bigmodel.cn/api/paas/v4/chat/completions"].contains(address)) ||
              address.range(of:#"\Ahttps?://[a-zA-Z0-9.-]+(:[0-9]{1,5})?(/[a-zA-Z0-9_-]+)*/v1/chat/completions\z"#,options:.regularExpression) != nil,
              let url=URL(string:address),let host=url.host,(1...65535).contains(url.port ?? 443) else{return nil}
        let words=host.components(separatedBy:".")
        if policy=="cloud" {
            guard url.scheme=="https",words.count>=2,words.allSatisfy({!$0.isEmpty}),host.range(of:#"\.[a-zA-Z]{2,63}$"#,options:.regularExpression) != nil else{return nil}
        }else{
            let octets=words.compactMap{UInt8($0)}
            guard words.count==4,octets.count==4,octets.map({String($0)})==words,
             octets[0]==10 || (octets[0]==172 && (16...31).contains(octets[1])) || (octets[0]==192 && octets[1]==168) || host=="127.0.0.1" else{return nil}
        }
        return url
    }
    fileprivate func payload(_ message:[String:Any])throws->Data {
        var body:[String:Any]=["model":remoteModel,"messages":[message],"stream":false]
        if (address=="https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions" || address.hasSuffix(".maas.aliyuncs.com/compatible-mode/v1/chat/completions")),remoteModel=="qwen3.7-plus" {body["enable_thinking"]=false}
        return try JSONSerialization.data(withJSONObject:body)
    }
    func request(_ text:String,_ key:String)throws->URLRequest {
        guard let url=Self.allowed(policy,address,remoteModel),!text.isEmpty,text.utf8.count<=24000,
              key.isEmpty || (url.scheme=="https" && key.utf8.count<=1024 && key.utf8.allSatisfy({$0>32 && $0<127})) else{throw Problem("请检查地址与模型。明文 HTTP 禁止发送密钥。")}
        var req=URLRequest(url:url,timeoutInterval:90)
        req.httpMethod="POST";req.setValue("application/json",forHTTPHeaderField:"Content-Type")
        if !key.isEmpty{req.setValue("Bearer "+key,forHTTPHeaderField:"Authorization")}
        req.httpBody=try payload(["role":"user","content":text])
        return req
    }
    func probe56(_ key:String)throws->URLRequest {
        if policy=="cloud" && key.isEmpty {throw Problem("请先填写 API 密钥。")}
        var r=try request("Reply only OK.",key)
        var body=try JSONSerialization.jsonObject(with:r.httpBody ?? Data()) as? [String:Any] ?? [:]
        if address=="https://api.deepseek.com/chat/completions" || (address=="https://open.bigmodel.cn/api/paas/v4/chat/completions" && remoteModel=="glm-4.6v") {
            body["thinking"]=["type":"disabled"]
        }
        body["max_tokens"]=128
        r.timeoutInterval=25
        r.httpBody=try JSONSerialization.data(withJSONObject:body)
        return r
    }
    static func checkProbe56(_ status:Int,_ data:Data)throws {
        switch status {
        case 200:break
        case 401:throw Problem("401 认证失败。检查密钥和服务地域。")
        case 403:throw Problem("403 无权调用。检查模型权限、地域或 IP 白名单。")
        case 400,404,422:throw Problem("请检查完整接口地址、模型名和接口兼容性。")
        case 402:throw Problem("402 余额不足，请核对账户余额。")
        case 429:throw Problem("429 请求受限，请检查配额或稍后再试。")
        case 300...399:throw Problem("已阻止重定向。请填写最终接口地址。")
        default:throw Problem("验证未通过（HTTP "+String(status)+"），请检查服务状态。")
        }
        guard let obj=try? JSONSerialization.jsonObject(with:data) as? [String:Any],
              obj["error"]==nil,let rows=obj["choices"] as? [[String:Any]],
              let msg=rows.first?["message"] as? [String:Any],let reply=msg["content"] as? String,
              !reply.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty
        else{throw Problem("未收到有效文字回复。请检查 Chat Completions 格式或换用非推理模型。")}
    }
    static func verify56(_ req:URLRequest)async throws {
        do {
            let (bytes,r)=try await StudyLoopback.session.bytes(for:req)
            let status=(r as? HTTPURLResponse)?.statusCode ?? 0
            if status != 200 {try checkProbe56(status,Data())}
            var data=Data()
            for try await b in bytes {
                guard data.count<256_000 else{throw Problem("验证响应过大，已停止。")}
                data.append(b)
            }
            try checkProbe56(status,data)
        } catch let p as Problem {throw p}
        catch {throw Problem("连接失败或超时，结果不确定。未自动重发，请检查网络、地址和证书。")}
    }
    static func send(_ request:URLRequest,usage:String?=nil)async throws->String {
        let (bytes,response)=try await StudyLoopback.session.bytes(for:request)
        guard let r=response as? HTTPURLResponse,r.statusCode==200 else{throw Problem("服务未接受请求，未重试或改用其他服务。")}
        var data=Data()
        for try await b in bytes {
            if data.count>=2_000_000{throw Problem("响应过大")}
            data.append(b)
        }
        let reply=try parseReply57(data)
        if let usage {APIUsageTracker77.recordUsage(account:usage,data:data)}
        return reply
    }
    static func parseReply57(_ data:Data)throws->String {
        guard let obj=try? JSONSerialization.jsonObject(with:data) as? [String:Any],
         let choices=obj["choices"] as? [[String:Any]],let msg=choices.first?["message"] as? [String:Any],
         choices.first?["finish_reason"] as? String != "length",let reply=msg["content"] as? String,!reply.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty else{throw Problem("响应不符合接口格式。")}
        return reply
    }
    static func sendDetailed57(_ request:URLRequest,usage:String)async throws->String {
        let status:Int
        var data=Data()
        do {
            let (bytes,response)=try await StudyLoopback.session.bytes(for:request)
            guard let r=response as? HTTPURLResponse else{throw APIFailure57.uncertainExecution("未收到有效 HTTP 响应，为避免重复计费未自动重发。")}
            status=r.statusCode
            if status==200 {
                for try await b in bytes {
                    if data.count>=2_000_000{throw APIFailure57.uncertainExecution("响应过大，已停止。")}
                    data.append(b)
                }
            }
        } catch let f as APIFailure57 {throw f}
        catch {throw APIFailure57.uncertainExecution("连接中断或超时，不确定服务方是否已执行，为避免重复计费未自动重试或切换。")}
        switch status {
        case 200:
            do {
                let reply = try parseReply57(data)
                APIUsageTracker77.recordUsage(account:usage,data:data)
                return reply
            }
            catch {throw APIFailure57.uncertainExecution("服务已返回 200 但内容格式异常，为避免重复计费未自动重发。")}
        case 401:throw APIFailure57.rejectedBeforeExecution(401,"401 认证失败（密钥错误或地域不匹配）")
        case 403:throw APIFailure57.rejectedBeforeExecution(403,"403 无权调用该模型或接口")
        case 404:throw APIFailure57.rejectedBeforeExecution(404,"404 接口地址或模型名不存在")
        case 402,429:throw APIFailure57.rejectedBeforeExecution(status,"\(status) 配额不足或触发限流")
        case 400,422:throw APIFailure57.uncertainExecution("请核对参数或能力，未重试。")
        default:throw APIFailure57.uncertainExecution("服务返回 HTTP \(status)，不确定是否已执行，为避免重复计费未自动重发。")
        }
    }
    // Pure-logic auto-routing executor for both production and deterministic unit tests.
    static func executeAutoRoute57(
        plan:LibraryMode,
        task:Work,
        text:String,
        photo:Data?,
        modelShare48:Bool,
        recheck:()async throws->Void = {},
        keyProvider:(APIProfile)throws->String,
        usageScope:UUID?=nil,
        sender:((URLRequest)async throws->String)?=nil
    )async throws->(reply:String,profile:APIProfile) {
        guard modelShare48 else{throw Problem("私密资料保护中，请使用本机模型。")}
        guard plan.validPlan,plan.usesAPI(task) else{throw Problem("当前策略未启用该任务的 API 调用。")}
        let eligible=plan.candidates(for:task,requireAutoAuth:true)
        guard !eligible.isEmpty else{
            throw Problem(task == .vision ? "没有已授权且支持图片的 API 配置。":"没有已授权且匹配「\(task.label)」任务的 API 配置。")
        }
        let body=(plan.autoMask ?? true) ? LibraryMode.mask(text):text
        var failures=[String]()
        for profile in eligible {
            try Task.checkCancellation();try await recheck()
            let key:String
            do {key=try keyProvider(profile)}
            catch {failures.append("\(profile.name)：\(error.localizedDescription)");continue}
            if profile.policy=="cloud" && key.isEmpty {
                failures.append("\(profile.name)：未保存密钥")
                continue
            }
            let req:URLRequest
            do {req=try plan.inferenceRequest(for:profile,text:body,photo:photo,key:key,task:task)}
            catch {failures.append("\(profile.name)：\(error.localizedDescription)");continue}
            try Task.checkCancellation();try await recheck()
            do {
                let reply:String
                if let sender {reply=try await sender(req)}
                else if let usageScope,plan.grants83?[profile.id]?.library==usageScope {
                    reply=try await sendDetailed57(req,usage:profile.usage83(usageScope))
                } else {throw Problem("请重新确认本库授权。")}
                return (reply,profile)
            } catch let f as APIFailure57 {
                switch f {
                case .preflight(let msg),.rejectedBeforeExecution(_,let msg):
                    failures.append("\(profile.name)：\(msg)")
                    continue
                case .uncertainExecution(let msg):
                    throw Problem("\(profile.name) · \(msg)")
                }
            } catch {
                throw Problem("\(profile.name) · 连接异常或超时，为避免重复计费未自动切换。")
            }
        }
        throw Problem("所有已授权候选 API 均未执行成功：" + failures.joined(separator:"；"))
    }
    mutating func revoke(){
        autoAuthorize=false;authorizedTasks=[];grants83=nil
        if var rows=profiles {
            for i in rows.indices {rows[i].autoApprove=false}
            profiles=rows
        }
    }
    var statusSummary57:String {
        if path=="local" {return "本机 · 按需加载"}
        let modeText=hasAutoAuthorization ? "已一次授权":"逐次确认"
        return (path=="api" ? "API · ":"智能选择 · ")+modeText
    }
}

@MainActor extension StudyView.Bridge {
    func options()->[String:Any] {
        var m=LibraryMode.read(engine.libraryDir)
        m.normalize83(scope)
        let profiles=m.effectiveProfiles.map{$0.dict(scope:scope,legacyPlan:m)}
        let sharing=engine.modelShare48
        let summary=Dictionary(uniqueKeysWithValues:LibraryMode.Work.allCases.map{($0.rawValue,m.routeSummary59($0,sharing:sharing))})
        let models=LocalModel.allCases.map{ lm in
            lm.inspect().dict(active:engine.ready && engine.activeModel==lm,
                              downloading:Downloads.shared.active && Downloads.shared.activeModelId==lm.rawValue)
        }
        let mcpURL=Bundle.main.bundleURL.appendingPathComponent("Contents/Helpers/GlimmerMCP.app/Contents/MacOS/GlimmerMCP")
        let mcpBin=FileManager.default.isExecutableFile(atPath:mcpURL.path) ? mcpURL.path : FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Applications/卷中灯 reflantern.app/Contents/Helpers/GlimmerMCP.app/Contents/MacOS/GlimmerMCP").path
        return ["savedKey55":m.profiles==nil && EndpointKey55(m,scope)?.present==true,
                "strategy":m.path,"big":LocalModel.qwen.available || LocalModel.muse.available,
                "name":engine.libraryName,"policy":m.policy,"address":m.address,"remoteModel":m.remoteModel,
                "mcp":m.mcp,"mcpBin74":mcpBin,"zSource":m.zoteroSource ?? "off","choice":m.choice,"idle":m.idle,
                "links":m.links,"state":engine.state,
                "q4":LocalModel.q4.available,"q9":LocalModel.q9.available,
                "qwen":LocalModel.qwen.available,"muse":LocalModel.muse.available,
                "models57":models,"download57":Downloads.shared.snapshot(),
                "modelDir67":LocalModel.baseFolder.path,"modelDirCustom67":LocalModel.baseFolder.path != LocalModel.defaultBaseFolder.path,
                "profiles57":profiles,"taskRoutes57":m.taskRoutes ?? [:],
                "autoAuthorize57":m.autoAuthorize==true,
                "authorizedTasks57":m.authorizedTasks ?? [],
                "autoMask57":m.autoMask ?? true,
                "lastService57":engine.lastAPIService,
                "modelShare48":sharing,"public48":engine.public48,"routeSummary59":summary]
    }
    func modeAction(_ op:String,_ b:[String:Any])async throws->Any{
        let dir=engine.libraryDir
        var m=LibraryMode.read(dir)
        func str(_ key:String)->String {b[key] as? String ?? ""}
        switch op {
        case "modes":return options()
        case "modelStatus":return ["models57":LocalModel.allCases.map{$0.inspect().dict(active:engine.ready && engine.activeModel==$0,downloading:Downloads.shared.active && Downloads.shared.activeModelId==$0.rawValue)},"download57":Downloads.shared.snapshot(),"state":engine.state,"modelDir67":LocalModel.baseFolder.path,"modelDirCustom67":LocalModel.baseFolder.path != LocalModel.defaultBaseFolder.path]
        case "chooseModelDir67":
            guard !Downloads.shared.active else{throw Problem("下载进行中，请先取消后再更改模型文件夹。")}
            let panel=NSOpenPanel();panel.canChooseDirectories=true;panel.canChooseFiles=false;panel.canCreateDirectories=true
            panel.message="选择本地模型存放文件夹（支持外置硬盘或自定义目录）"
            panel.directoryURL=LocalModel.baseFolder
            guard panel.runModal() == .OK,let picked=panel.url else{throw Problem("已取消")}
            try LocalModel.setBaseFolder(picked)
            return options()
        case "resetModelDir67":
            guard !Downloads.shared.active else{throw Problem("下载进行中，请先取消后再恢复默认目录。")}
            try LocalModel.setBaseFolder(nil)
            return options()
        case "modelVerify":
            guard let target=LocalModel(rawValue:str("model")) else{break}
            try await Task.detached {try target.verifyWeights()}.value
            let info=target.inspect()
            return info.dict(active:engine.ready && engine.activeModel==target,downloading:Downloads.shared.active && Downloads.shared.activeModelId==target.rawValue)
        case "modelCancel":
            guard Downloads.shared.activeModelId==str("model") else{throw Problem("下载目标已变化")}
            Downloads.shared.pause()
            return options()
        case "modelRetry":
            guard engine.public48 || Downloads.shared.offlineRetry else{throw Problem("私密阅读时无法联网重试")}
            guard !Downloads.shared.active else{return options()}
            let started=Downloads.shared.retry{}
            guard started else{throw Problem("没有可重试的下载任务。")}
            return options()
        case "modelDownload":
            guard let target=LocalModel(rawValue:str("model")),!Downloads.shared.active else{throw Problem("当前有下载任务正在进行或模型无效。")}
            let info=target.inspect()
            guard !info.installed else{return options()}
            var from:URL?
            if str("how")=="offline" {
                let panel=NSOpenPanel();panel.canChooseDirectories=true;panel.canChooseFiles=false
                panel.message="选择已下载的 \(target.label) 权重所在文件夹。缺少引擎时需同时提供对应压缩包。"
                guard panel.runModal() == .OK,let picked=panel.url else{throw Problem("已取消")}
                from=picked
            } else {
                guard engine.public48 else{throw Problem("私密阅读期间禁止联网下载。请先退出私密模式或使用本地文件夹安装。")}
                if !info.enoughSpace {throw Problem(info.issue)}
                let ask=NSAlert()
                ask.messageText="联网下载 \(target.label)？"
                ask.informativeText="请先核对并接受上游模型许可及使用政策。\n用途：\(target.purpose)\n预计需要下载 \(gb(info.remainingBytes))（需预留 2.0 GB 空间）。仅下载开源权重与引擎，不会上传任何本机资料。"
                ask.addButton(withTitle:"取消");ask.addButton(withTitle:"同意并下载")
                guard ask.runModal() == .alertSecondButtonReturn else{throw Problem("已取消")}
            }
            guard !ended,scope==engine.libraries.selected,from != nil || engine.public48 else{throw Problem("下载权限已变化")}
            let files=target.installAssets()
            Downloads.shared.start(files,dir:target.root,limit:target.light == nil ? 2:1,offline:from,modelId:target.rawValue){}
            return options()
        case "modelRemove":
            guard let target=LocalModel(rawValue:str("model")) else{break}
            guard !Downloads.shared.active else{throw Problem("下载进行中，请先取消下载后再移除模型。")}
            let files=target.removableFiles()
            guard !files.isEmpty else{throw Problem("未找到可移除的受管权重文件。")}
            let totalBytes=files.reduce(Int64(0)){$0+length($1)}
            let inUse=engine.ready && engine.activeModel==target
            if inUse && !engine.canRelease {throw Problem("该模型正在执行任务，请等待完成或停止后再移除。")}
            let ask=NSAlert()
            ask.messageText="将 \(target.label) 的受管权重移到废纸篓？"
            let fileList=files.map(\.lastPathComponent).joined(separator:"、")
            ask.informativeText="文件：\(fileList)（共 \(gb(totalBytes))）。\n影响：共用此模型的知识库将无法继续使用它。共享推理引擎 llama-b13526 以及全部文献、笔记、聊天记录均会完整保留。可从废纸篓恢复。"
            ask.addButton(withTitle:"取消");ask.addButton(withTitle:"移到废纸篓")
            guard ask.runModal() == .alertSecondButtonReturn,!Downloads.shared.active,engine.canRelease,!ended,scope==engine.libraries.selected else{throw Problem("已取消移除")}
            if inUse {try await engine.releaseAndWait()}
            guard files==target.removableFiles(),!ended,scope==engine.libraries.selected else{throw Problem("文件已变化，请重新核对")}
            _=try target.removeManagedWeights(activeModel:engine.ready ? engine.activeModel:nil,downloading:Downloads.shared.active,canRelease:engine.canRelease)
            return options()
        case "checkBalance77":
            let pid=str("profileId")
            guard let p=m.effectiveProfiles.first(where:{$0.id==pid}) else { throw Problem("未找到对应 API 配置。") }
            func checkBalanceContext()throws {
                guard !ended,!engine.changingLibrary,scope==engine.libraries.selected,dir==engine.libraryDir,
                      m.sameRoute(LibraryMode.read(dir)),m.permitsBalance83(p,sharing:engine.public48 && engine.modelShare48)
                else{throw Problem("请先启用此云端配置，并确认本库允许云端调用。")}
            }
            try checkBalanceContext()
            guard APIUsageTracker77.supportsBalance(p.address) else {
                throw Problem("该服务商未提供 API Key 查余额接口，请点「官网账单」查看。")
            }
            let key=try m.loadKey(for:p,scope:scope,interactive:false)
            guard !key.isEmpty else { throw Problem("请先保存该配置的 API 密钥。") }
            try checkBalanceContext()
            let bal=try await APIUsageTracker77.fetchBalance(address:p.address,key:key,account:p.usage83(scope,balance:true))
            try checkBalanceContext()
            var out=options()
            out["balanceResult77"]=bal
            return out
        case "quickToggle75":
            let kind=str("kind")
            if kind=="local" {
                if m.choice != "off" && engine.state.contains("中断") {
                    engine.state = "按需加载 · 已释放"
                    engine.warning = ""
                    return options()
                }
                m.choice=(m.choice=="off") ? "auto" : "off"
                if m.choice=="off",engine.canRelease { try? await engine.releaseAndWait() }
                else if m.choice != "off" { engine.state = "按需加载 · 已释放"; engine.warning = "" }
                try m.write(engine.libraryDir)
                return options()
            }
            if kind=="profile" {
                let pid=str("profileId")
                var list=m.effectiveProfiles
                guard let idx=list.firstIndex(where:{$0.id==pid}) else { throw Problem("未找到对应 API 配置。") }
                list[idx].enabled.toggle()
                list[idx].autoApprove=false
                m.profiles=list
                m.normalize83(scope)
                try m.write(engine.libraryDir)
                return options()
            }
            return options()
        case "saveProfile57":
            let id=str("profileId").isEmpty ? "p-"+UUID().uuidString.lowercased() : str("profileId")
            let name=str("name").trimmingCharacters(in:.whitespacesAndNewlines)
            let policy=str("policy"),address=str("address").trimmingCharacters(in:.whitespacesAndNewlines),modelName=str("model").trimmingCharacters(in:.whitespacesAndNewlines)
            let enabled=b["enabled"] as? Bool ?? true
            let priority=max(1,min(99,b["priority"] as? Int ?? 10))
            let tasks=(b["tasks"] as? [String]) ?? ["chat","translation","analysis"]
            let vision=b["vision"] as? Bool ?? false
            let existingList=m.effectiveProfiles
            let existing=existingList.first{$0.id==id}
            guard existing != nil || str("profileId").isEmpty else{throw Problem("配置已经改变，请刷新。")}
            if b["preset58"] as? Bool==true {
                guard policy=="cloud",!str("saveKey57").isEmpty,
                      existing.map({$0.policy==policy && $0.address==address && $0.model==modelName}) ?? true else{
                    throw Problem("配置已变化，请重新打开设置。")
                }
            }
            let addressChanged=existing.map{$0.address != address || $0.policy != policy} ?? false
            let autoApprove=existing.map{!addressChanged && $0.autoApprove && $0.model==modelName && $0.enabled==enabled && $0.tasks==tasks && $0.vision==vision && str("saveKey57").isEmpty} ?? false
            var profile=APIProfile(id:addressChanged && id=="legacy-default" ? "p-"+UUID().uuidString:id,name:name.isEmpty ? modelName:name,policy:policy,address:address,model:modelName,
                                   enabled:enabled,priority:priority,tasks:tasks,vision:vision,autoApprove:autoApprove)
            guard profile.isValid else{throw Problem("请检查配置名称、接口地址、模型名与任务能力。云端限 HTTPS，局域网限私有地址。")}
            let secret=str("saveKey57")
            profile.keyRevision58=existing?.keyRevision58
            if !secret.isEmpty || addressChanged || existing?.model != modelName {
                profile.keyRevision58=UUID()
                m.verification58?[id]=nil
            }
            let keyVault=ProfileKey57(profile,scope)
            if !secret.isEmpty {
                guard keyVault != nil else{throw Problem("仅可为 HTTPS 接口保存密钥。")}
                try EndpointKey55.validate(secret)
            }
            if addressChanged {
                let ask=NSAlert();ask.messageText="变更地址并移除此配置原地址的密钥？"
                ask.informativeText="原地址的凭据将被移除。新地址需要重新授权。"
                ask.addButton(withTitle:"取消");ask.addButton(withTitle:"变更地址")
                guard ask.runModal() == .alertSecondButtonReturn,!ended,scope==engine.libraries.selected,m.sameRoute(LibraryMode.read(dir)) else{throw Problem("已取消")}
                if var routes=m.taskRoutes {for (k,v) in routes where v==id {routes[k]=profile.id};m.taskRoutes=routes}
            }
            let old=LibraryMode.read(dir)
            var list=existingList
            if let idx=list.firstIndex(where:{$0.id==id}) {list[idx]=profile}
            else {list.append(profile)}
            m.profiles=list
            m.normalize83(scope)
            if let proof=verified83, !secret.isEmpty, proof.id==str("profileId"),proof.policy==policy,
               proof.address==address,proof.model==modelName,proof.plan.sameRoute(old),
               proof.digest==Data(SHA256.hash(data:Data(secret.utf8))),proof.until>Date() {
                try m.recordVerification58(profile,ok:true)
            }
            if b["afterProbe83"] as? Bool==true,m.verification58?[profile.id]?.matches(profile) != true {
                throw Problem("验证结果已过期或配置发生变化，未保存。")
            }
            verified83=nil
            if !m.hasAutoAuthorization {m.revoke()}
            if b["preset58"] as? Bool != true,m.policy != "local",let primary=list.filter({$0.enabled && $0.isValid && (m.policy=="cloud" || $0.policy==m.policy)}).sorted(by:{$0.priority<$1.priority}).first {
                m.policy=primary.policy;m.address=primary.address;m.remoteModel=primary.model
            }
            if !old.sameRoute(m) && !(old.path=="local" && m.path=="local") {try engine.releaseModel()}
            try m.write(dir)
            if !secret.isEmpty {
                do {try keyVault?.save(secret)}
                catch {var safe=old;safe.revoke();safe.verification58?[id]=nil;try safe.write(dir);throw error}
            }
            if addressChanged {
                do {try existing?.forget(scope)}
                catch {var safe=old;safe.revoke();safe.verification58?[id]=nil;try safe.write(dir);throw error}
            }
            engine.state=m.statusSummary57
            return options()
        case "deleteProfile57":
            let id=str("profileId")
            var list=m.effectiveProfiles
            guard let idx=list.firstIndex(where:{$0.id==id}) else{throw Problem("未找到该 API 配置。")}
            let target=list[idx]
            let ask=NSAlert()
            ask.messageText="删除 API 配置「\(target.name)」？"
            ask.informativeText="地址：\(target.address)\n模型：\(target.model)\n将同时从本机钥匙串移除此配置的独立密钥，不影响其他配置（包括同地址的其他账号）。"
            ask.addButton(withTitle:"取消");ask.addButton(withTitle:"删除配置")
            guard ask.runModal() == .alertSecondButtonReturn,!ended,scope==engine.libraries.selected else{throw Problem("已取消删除")}
            guard m.sameRoute(LibraryMode.read(dir)) else{throw Problem("配置已改变")}
            try target.forget(scope)
            list.remove(at:idx)
            m.verification58?[id]=nil
            m.profiles=list
            m.normalize83(scope)
            if var routes=m.taskRoutes {
                for (k,v) in routes where v==id {routes[k]="auto"}
                m.taskRoutes=routes
            }
            if m.policy != "local",let primary=list.filter({$0.enabled && $0.isValid && (m.policy=="cloud" || $0.policy==m.policy)}).sorted(by:{$0.priority<$1.priority}).first {
                m.policy=primary.policy;m.address=primary.address;m.remoteModel=primary.model
            } else {
                m.policy="local";m.address="";m.remoteModel=""
                if m.path != "local" {m.strategy="local"}
                m.autoAuthorize=false
            }
            try m.write(dir)
            engine.state=m.statusSummary57
            return options()
        case "forgetProfileKey57":
            let id=str("profileId")
            guard let target=m.effectiveProfiles.first(where:{$0.id==id}) else{throw Problem("未找到该 API 配置。")}
            let ask=NSAlert()
            ask.messageText="移除「\(target.name)」的已存密钥？"
            ask.informativeText=target.address+"\n仅移除此配置对应的钥匙串条目，不影响其他账号。"
            ask.addButton(withTitle:"取消");ask.addButton(withTitle:"移除密钥")
            if ask.runModal() == .alertSecondButtonReturn {
                guard !ended,scope==engine.libraries.selected,m.sameRoute(LibraryMode.read(dir)) else{throw Problem("配置已改变")}
                try target.forget(scope)
                m.verification58?[id]=nil
                if var rows=m.profiles,let i=rows.firstIndex(where:{$0.id==id}) {
                    rows[i].keyRevision58=UUID()
                    rows[i].autoApprove=false
                    m.profiles=rows
                    m.normalize83(scope)
                }
                try m.write(dir)
            }
            return options()
        case "unlockProfile58":
            guard let p=m.effectiveProfiles.first(where:{$0.id==str("profileId")}),
                  p.policy==str("policy"),p.model==str("model"),p.address==str("address") else{throw Problem("配置已变化。")}
            guard !(try m.loadKey(for:p,scope:scope,interactive:true)).isEmpty else{throw Problem("没有找到已保存的密钥，请重新填写。")}
            return true
        case "verifyProfile57":
            verified83=nil
            guard engine.modelShare48 else{throw Problem("私密资料保护中，外部模型已暂停。")}
            let id=str("profileId")
            let profile:APIProfile
            if let existing=m.effectiveProfiles.first(where:{$0.id==id}),existing.address==str("address"),existing.policy==str("policy"),existing.model==str("model") {
                profile=existing
            } else {
                profile=APIProfile(id:"probe-"+UUID().uuidString,name:"待验证配置",policy:str("policy"),address:str("address"),model:str("model"))
            }
            guard profile.isValid else{throw Problem("请检查完整地址、模型名与云端或局域网选项。")}
            let supplied=str("testKey56")
            if m.policy=="local" || m.path=="local" || (m.policy=="lan" && profile.policy=="cloud") {
                let confirm=NSAlert()
                confirm.messageText="仅为测试连接，允许发送一次固定测试词？"
                confirm.informativeText=profile.address+"\n本次验证可能计费，不携带库内资料，不更改本库策略。"
                confirm.addButton(withTitle:"取消");confirm.addButton(withTitle:"仅验证一次")
                guard confirm.runModal() == .alertSecondButtonReturn else{throw Problem("已取消验证。")}
            }
            let storedProfile=m.effectiveProfiles.contains(profile) && supplied.isEmpty
            let single=profile.asLibraryMode()
            let key=try storedProfile ? m.loadKey(for:profile,scope:scope) : supplied
            let request=try single.probe56(key)
            func checkContext()throws {
                guard !ended,scope==engine.libraries.selected,!engine.changingLibrary,engine.modelShare48,
                      dir==engine.libraryDir,m.sameRoute(LibraryMode.read(dir)) else{throw Problem("配置或权限已变化，请重新核对。")}
            }
            try checkContext()
            var failure:Error?
            do {try await LibraryMode.verify56(request)} catch {failure=error}
            try checkContext()
            if storedProfile {
                var latest=LibraryMode.read(dir)
                try latest.recordVerification58(profile,ok:failure==nil)
                do {try latest.write(dir)}
                catch {throw Problem(failure == nil ? "验证通过，但结果未能保存。":"验证失败，结果未能保存。")}
                engine.state=latest.statusSummary57
            }
            if let failure {throw failure}
            if !supplied.isEmpty {
                verified83=(id,profile.policy,profile.address,profile.model,Data(SHA256.hash(data:Data(supplied.utf8))),m,Date().addingTimeInterval(30))
            }
            return true
        case "saveRouting57":
            let routes=b["taskRoutes"] as? [String:String] ?? [:]
            let validKeys=Set(LibraryMode.Work.allCases.map(\.rawValue))
            let validIds=Set(m.effectiveProfiles.map(\.id))
            var clean=[String:String]()
            for (k,v) in routes where validKeys.contains(k) {
                if v=="auto" || v=="local" || validIds.contains(v) {clean[k]=v}
            }
            m.taskRoutes=clean
            if m.path=="api" && m.choice=="off" && clean.values.contains("local"){throw Problem("本机任务需要先选择本机模型。")}
            // Masking belongs to the confirmed grant, never to an ordinary route edit.
            try m.write(dir)
            return options()
        case "authorizeAuto57":
            guard m.policy != "local",m.path != "local",m.validPlan else{throw Problem("请先选择外发权限与使用方式，保存本库设置。")}
            guard engine.modelShare48 else{throw Problem("私密资料保护中，无法开启外部 API 自动授权。")}
            let tasks=(b["tasks"] as? [String] ?? []).filter{LibraryMode.Work(rawValue:$0) != nil}
            let profileIds=Set(b["profileIds"] as? [String] ?? [])
            let autoMask=b["autoMask"] as? Bool ?? true
            let selected=m.effectiveProfiles.filter{p in
                profileIds.contains(p.id) && (m.policy=="cloud" || m.policy==p.policy) &&
                LibraryMode.Work.allCases.contains{tasks.contains($0.rawValue) && p.supports($0)}
            }
            guard !tasks.isEmpty,!selected.isEmpty else{throw Problem("请至少选择一个已启用的 API 配置和一项允许的任务类型。")}
            let taskLabels=tasks.compactMap{LibraryMode.Work(rawValue:$0)?.label}.joined(separator:"、")
            let svcLabels=selected.map{ p in
                let labels=LibraryMode.Work.allCases.filter{tasks.contains($0.rawValue) && p.supports($0)}.map(\.label)
                return "\(p.name)（\(p.model) · \(p.address)）→ "+labels.joined(separator:"、")
            }.joined(separator:"\n")
            let ask=NSAlert()
            ask.messageText="一次性授权所选 API 在指定任务内自动发送？"
            ask.informativeText="授权后，在「\(taskLabels)」任务中将不再逐次弹窗确认。\n\n已选服务：\n\(svcLabels)\n\n隐私保护仍然生效：私密资料、仅本机模式、MCP 检索和联网检索权限均保持独立。发送文字时\(autoMask ? "将自动遮盖邮箱与常见长号码":"不自动遮盖字段")。你可随时一键撤销授权。"
            ask.addButton(withTitle:"取消");ask.addButton(withTitle:"确认一次性授权")
            guard ask.runModal() == .alertSecondButtonReturn,!ended,scope==engine.libraries.selected,engine.modelShare48 else{throw Problem("未更改当前授权。")}
            guard !engine.changingLibrary,dir==engine.libraryDir,m.sameRoute(LibraryMode.read(dir)) else{throw Problem("设置已变化，请重新核对授权范围。")}
            m.revoke()
            for p in selected {
                if let current=m.effectiveProfiles.first(where:{$0.id==p.id}) {m.grant83(current,scope:scope,tasks:tasks)}
            }
            m.autoMask=autoMask

            try m.write(dir)
            engine.state=m.statusSummary57
            return options()
        case "revokeAuto57":
            m.revoke()
            try m.write(dir)
            engine.state=m.statusSummary57
            return options()
        case "zSource":
            guard ["both","local","zot","off"].contains(str("source")) else{break}
            m.zoteroSource=str("source")
            try m.write(dir);engine.objectWillChange.send();return options()
        case "pair":
            let a=str("a"),c=str("b")
            func valid(_ id:String)->Bool {
                if id.hasPrefix("z:"){return StudyLoopback.key(String(id.dropFirst(2)))}
                return UUID(uuidString:id) != nil && (engine.papers.extras[id] != nil || engine.books.contains{$0.id.uuidString==id})
            }
            guard valid(a),valid(c),a != c else{break}
            let pair=[a,c].sorted()
            m.links.removeAll{$0==pair}
            if b["add"] as? Bool==true {m.links.append(pair)}
            try m.write(dir);return m.links
        case "apiGuide56":
            let official=["ali":"https://help.aliyun.com/zh/model-studio/get-api-key/","deep":"https://api-docs.deepseek.com/zh-cn/","glm":"https://docs.bigmodel.cn/cn/guide/start/quick-start"]
            let apply=b["apply59"] as? Bool==true
            let pages=apply ? LibraryMode.applicationPages59:official
            guard engine.public48,let page=pages[str("provider")],let url=URL(string:page) else{break}
            let ask=NSAlert()
            ask.messageText=apply ? "在浏览器打开官方密钥管理页？":"在浏览器打开官方申请指南？"
            ask.informativeText=page
            ask.addButton(withTitle:"取消");ask.addButton(withTitle:"打开官网")
            guard ask.runModal() == .alertSecondButtonReturn,engine.public48,!ended,scope==engine.libraries.selected else{return false}
            return NSWorkspace.shared.open(url)
        case "verify56":
            guard engine.modelShare48 else{throw Problem("私密资料保护中，外部模型已暂停。")}
            var probe=LibraryMode()
            probe.policy=str("policy");probe.address=str("address");probe.remoteModel=str("remoteModel")
            guard LibraryMode.allowed(probe.policy,probe.address,probe.remoteModel) != nil else{throw Problem("请检查完整地址、模型名与云端或局域网选项。")}
            let supplied=str("testKey56")
            let stored=supplied.isEmpty && m.policy==probe.policy && m.address==probe.address && EndpointKey55(m,scope)?.present==true && m.profiles==nil
            if !stored {_ = try probe.probe56(supplied)}
            let key=try stored ? EndpointKey55(m,scope)?.load() ?? "" : supplied
            guard !ended,scope==engine.libraries.selected,!engine.changingLibrary,engine.modelShare48,m.sameRoute(LibraryMode.read(dir)) else{break}
            try await LibraryMode.verify56(probe.probe56(key))
            return true
        case "forgetKey55":
            guard str("address")==m.address,str("policy")==m.policy,let key=EndpointKey55(m,scope) else{break}
            let ask=NSAlert()
            ask.messageText="移除此接口的已存密钥？"
            ask.informativeText=m.address
            ask.addButton(withTitle:"取消");ask.addButton(withTitle:"移除密钥")
            if ask.runModal() == .alertSecondButtonReturn {
                guard !ended,scope==engine.libraries.selected,m.sameRoute(LibraryMode.read(dir)) else{throw Problem("配置已变化")}
                try key.remove()
                m.verification58?["legacy-default"]=nil
                try m.write(dir)
            }
            return options()
        case "preferences":
            let p=str("policy"),choice=str("choice")
            guard ["auto","q4","q9","off"].contains(choice),let n=b["idle"] as? Int,[1,5,15,30].contains(n),
                  p=="local" || LibraryMode.allowed(p,str("address"),str("remoteModel")) != nil else{break}
            let old=m
            m.strategy=str("strategy").isEmpty ? "local":str("strategy")
            m.choice=choice;m.idle=n;m.policy=p;m.address=p=="local" ? "":str("address")
            m.remoteModel=p=="local" ? "":str("remoteModel");m.mcp=p=="cloud" && b["mcp"] as? Bool==true
            if p=="local" || m.path=="local" {m.strategy="local";m.revoke()}
            if p != "local",let rows=old.profiles,!rows.isEmpty {
                if old.policy != p || old.address != m.address || old.remoteModel != m.remoteModel || !str("saveKey55").isEmpty {
                    if !(rows.contains(where:{$0.enabled && $0.policy==p && $0.address==m.address && $0.model==m.remoteModel}) && str("saveKey55").isEmpty){
                        if rows.count==1 && rows[0].id=="legacy-default" {
                            m.profiles=nil;m.taskRoutes=nil;m.revoke()
                        } else {throw Problem("请在独立配置卡片中编辑地址、模型与密钥，再保存本库设置。")}
                    }
                    m.revoke()
                }
            }
            guard m.validPlan else{throw Problem("请先设置模型和允许的 API 地址。")}
            let value=str("saveKey55")
            if !value.isEmpty || old.address != m.address || old.remoteModel != m.remoteModel || old.policy != p {
                m.verification58?["legacy-default"]=nil
            }
            let key=EndpointKey55(m,scope)
            if !value.isEmpty {
                guard key != nil else{throw Problem("仅可为 HTTPS 接口保存密钥。")}
                try EndpointKey55.validate(value)
            }
            if !old.sameRoute(m){try engine.releaseModel()}
            try m.write(dir)
            if !value.isEmpty {
                do{try key?.save(value)}
                catch{var safe=old;safe.revoke();try safe.write(dir);throw error}
            }
            engine.state=m.statusSummary57
            return options()
        case "release":try engine.releaseModel();return options()
        case "removeCompact","compact":
            guard let choice=lightAssets[str("choice")],!choice.name.isEmpty else{break}
            return try await modeAction(op=="compact" ? "modelDownload":"modelRemove",["model":str("choice"),"how":str("how")])
        case "remote":
            guard m.policy != "local",m.path != "local",m.validPlan else{throw Problem("仅本机模式禁止发送。")}
            guard engine.modelShare48 else{throw Problem("私密资料保护中，外部模型已暂停。")}
            let text=str("text")
            let profileId=str("profileId")
            let targetProfile:APIProfile?
            if !profileId.isEmpty {
                guard let chosen=m.effectiveProfiles.first(where:{$0.id==profileId && $0.enabled && $0.isValid && (m.policy=="cloud" || $0.policy==m.policy)}) else{throw Problem("配置已停用或已移除")}
                targetProfile=chosen
            } else {
                targetProfile=nil
            }
            let targetMode:LibraryMode
            let targetLabel:String
            if let p=targetProfile {
                targetMode=p.asLibraryMode()
                targetLabel=p.name+" · "+p.model
            } else {
                guard m.policy==str("policy"),m.address==str("address"),m.remoteModel==str("remoteModel") else{break}
                targetMode=m
                targetLabel=m.remoteModel
            }
            let req=try targetMode.request(text,str("secret"))
            let ask=NSAlert()
            ask.messageText="仅发送下面的文本一次？"
            ask.informativeText="当前库："+engine.libraryName+"\n"+targetMode.address+"\n模型："+targetLabel+(req.url?.scheme=="http" ? "\n警告：HTTP 为明文，局域网服务也可能转发。":"\n对方可能保留内容。请勿发送敏感信息。")
            let scroll=NSScrollView(frame:NSRect(x:0,y:0,width:540,height:260))
            let v=NSTextView(frame:scroll.bounds);v.isRichText=false;v.isEditable=false;v.string=text
            scroll.hasVerticalScroller=true;scroll.documentView=v;ask.accessoryView=scroll
            ask.addButton(withTitle:"取消");ask.addButton(withTitle:"确认发送一次")
            guard ask.runModal() == .alertSecondButtonReturn else{throw Problem("未发送")}
            let current=LibraryMode.read(dir)
            guard engine.modelShare48,!ended,scope==engine.libraries.selected,m.sameRoute(LibraryMode.read(dir)) else{break}
            let resolvedKey:String
            if !str("secret").isEmpty {
                resolvedKey=str("secret")
            } else if let p=targetProfile {
                resolvedKey=try current.loadKey(for:p,scope:scope)
            } else {
                guard current.address==m.address,current.policy==m.policy,current.remoteModel==m.remoteModel else{break}
                resolvedKey=try EndpointKey55(m,scope)?.load() ?? ""
            }
            let finalRequest=try targetMode.request(text,resolvedKey)
            guard engine.modelShare48,!ended,scope==engine.libraries.selected,m.sameRoute(LibraryMode.read(dir)) else{break}
            do{
                let usage=str("secret").isEmpty ? (targetProfile ?? (current.profiles==nil ? current.effectiveProfiles.first:nil))?.usage83(scope):nil
                let reply=try await LibraryMode.send(finalRequest,usage:usage)
                guard engine.modelShare48,!ended,scope==engine.libraries.selected,m.sameRoute(LibraryMode.read(dir)) else{throw Problem("配置已变化。")}
                engine.lastAPIService=targetLabel
                return reply
            }catch{throw Problem("服务未返回有效结果，未切换到其他服务。")}
        default:break
        }
        throw Problem("操作未执行，请核对当前库权限、地址和模型名。")
    }
}

@MainActor extension Engine {
    func confirmedAPI(_ plan:LibraryMode,_ task:LibraryMode.Work,_ text:String,photo:Data?=nil)async throws->String {
        let dir=libraryDir, library=libraries.selected
        @MainActor func check()throws{
            try Task.checkCancellation()
            guard modelShare48 else{throw Problem("私密资料保护中，请使用本机模型。")}
            guard !changingLibrary,dir==libraryDir,library==libraries.selected,
                  plan.sameRoute(LibraryMode.read(dir)) else{throw Problem("模型配置或知识库已改变，请重新操作。")}
        }
        try check()
        guard plan.validPlan,plan.usesAPI(task) else{throw Problem("请在「模型与隐私」中配置 API。")}
        let allCandidates=plan.candidates(for:task)
        guard let selected=allCandidates.first else{
            throw Problem(task == .vision ? "没有支持图片的可用 API 配置，请在「模型与隐私」中启用通义或智谱等视觉模型。":"没有匹配「\(task.label)」任务的可用 API 配置。")
        }
        // One-time authorized path: skip per-request confirmation strictly within authorized scope.
        if plan.grants83?.values.allSatisfy({$0.library==library})==true && plan.autoAuthorize==true && (plan.authorizedTasks ?? []).contains(task.rawValue) {
            let authorized=plan.candidates(for:task,requireAutoAuth:true)
            if !authorized.isEmpty {
                let (reply,used)=try await LibraryMode.executeAutoRoute57(
                    plan:plan,task:task,text:text,photo:photo,modelShare48:modelShare48,
                    recheck:{try check()},keyProvider:{try plan.loadKey(for:$0,scope:library)},
                    usageScope:library
                )
                try check()
                lastAPIService="\(used.name)（\(used.model)）"
                return reply
            }
        }
        // Per-request confirmation path (default & fallback when not authorized for this task/profile).
        if photo != nil && !selected.supportsVision {
            throw Problem("此配置仅支持文字分析，请为图片选择通义或智谱视觉模型。")
        }
        let alert=NSAlert()
        alert.messageText=photo == nil ? "确认本次 API 请求（\(task.label)）":"确认发送文字及这张图片"
        alert.informativeText="配置 · \(selected.name)\n\(selected.address)\n模型 · \(selected.model)\n"+(selected.address.hasPrefix("http:") ? "HTTP 明文，不能使用密钥。":"服务方可能保存内容。")+"请核对并编辑下方文字，遮盖不会处理图片或姓名。"
        let w:CGFloat=510,h:CGFloat=photo == nil ? 318:436
        let box=NSView(frame:NSRect(x:0,y:0,width:w,height:h))
        if let photo {
            guard let image=NSImage(data:photo) else{throw Problem("无法预览图片。")}
            let view=NSImageView(frame:NSRect(x:0,y:318,width:w,height:114))
            view.image=image;view.imageScaling = .scaleProportionallyUpOrDown;box.addSubview(view)
        }
        let scroll=NSScrollView(frame:NSRect(x:0,y:98,width:w,height:215))
        let editor=NSTextView(frame:scroll.bounds)
        editor.isRichText=false;editor.isAutomaticQuoteSubstitutionEnabled=false;editor.isAutomaticDashSubstitutionEnabled=false
        editor.string=text;editor.autoresizingMask=[.width];editor.isVerticallyResizable=true
        scroll.documentView=editor;scroll.hasVerticalScroller=true;box.addSubview(scroll)
        let mask=NSButton(checkboxWithTitle:"发送时遮盖邮箱和常见长号码（请手动核对姓名）",target:nil,action:nil)
        mask.frame=NSRect(x:0,y:64,width:w,height:27);box.addSubview(mask)
        let remember=NSButton(checkboxWithTitle:"记住授权：以后「\(selected.name)」处理「\(task.label)」不再逐次弹窗",target:nil,action:nil)
        remember.frame=NSRect(x:0,y:36,width:w,height:27);box.addSubview(remember)
        let secret=NSSecureTextField(frame:NSRect(x:0,y:0,width:w,height:28))
        secret.isEnabled=selected.address.hasPrefix("https:")
        let hasSavedKey=(ProfileKey57(selected,library)?.present ?? false) || (selected.id=="legacy-default" && EndpointKey55(selected.asLibraryMode(),library)?.present==true)
        secret.placeholderString=secret.isEnabled ? (hasSavedKey ? "已保存密钥 · 留空自动使用，填写仅替换本次":"本次密钥可选 · 可在模型与隐私中保存"):"HTTP 不允许密钥"
        box.addSubview(secret)
        alert.accessoryView=box;alert.addButton(withTitle:"取消");alert.addButton(withTitle:"确认发送一次")
        guard alert.runModal() == .alertSecondButtonReturn else{throw Problem("已取消发送")}
        try check()
        let body=mask.state == .on ? LibraryMode.mask(editor.string):editor.string
        let stored83=secret.stringValue.isEmpty
        let value=secret.stringValue.isEmpty ? (try plan.loadKey(for:selected,scope:library)) : secret.stringValue
        secret.stringValue=""
        let wantRemember=remember.state == .on
        let wantMask=mask.state == .on
        try check()
        guard stored83 || !wantRemember else{throw Problem("临时密钥仅限单次。请取消记住授权后再发送。")}
        let req=try plan.inferenceRequest(for:selected,text:body,photo:photo,key:value,task:task)
        let reply:String
        do{reply=try await LibraryMode.send(req,usage:stored83 ? selected.usage83(library):nil)}
        catch let e as Problem{throw e}
        catch{throw Problem("API 请求失败，未切换服务。请核对网络和接口。")}
        try check()
        if wantRemember && stored83 {
            var updated=LibraryMode.read(dir)
            updated.grant83(selected,scope:library,tasks:[task.rawValue])
            if wantMask {updated.autoMask=true}
            try? updated.write(dir)
            state=updated.statusSummary57
        }
        lastAPIService="\(selected.name)（\(selected.model)）"
        return reply
    }
}
