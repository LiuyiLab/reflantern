# 卷中灯 reflantern · Windows 3.3.1 R2 / macOS 3.3.1 Build 57

Windows 从 Shell.xaml 打开 WebView2 工作区。Study.cs 和 desktop.js 对接共享的 study 脚本。设置、加密凭据、模型、批注和项目文件分别由 Settings、Routing、ModelManager、PdfNotes、Workspace 与 ProjectDocument 处理。wps.json 保存配套的离线加载项。修改共享脚本时同时核对 Windows 消息、数据结构与 Mac 实现。

发布前先在独立环境运行 Windows 工作流和 Mac 完整验收。Windows 工作流在安装前后用原生解析器读取合成 DOCX，按照原 A/B/C 示例和预期结果复验。切勿将真实文档、授权配置和测试日志打包。R2 使用同一个应用标识，文件版本 3.3.1.2。版本附件和清单必须对应同一轮验证，不覆盖历史标签。

GitHub 双端发布使用 [reflantern](https://github.com/LiuyiLab/reflantern)。应用显示名统一为「卷中灯 reflantern」。Windows 的 WebView2 共用 study 脚本与模板，平台设置入口在 windows/desktop.js，按库保存显示名。Windows 独立安测与 macOS 完整验收均须通过。下面章节保留过去的开发记录，旧版号和旧分支仅用于追溯。

# 卷中灯 reflantern · Mac 开发交接

## 本轮审查修复

本轮在 b37f9f1 上开出 agent/reflantern-audit-fixes。下方旧打包分支说明仅供历史核对。沿用现有版本号、应用身份、主程序、库位置和 MCP 兼容路径。请按本次交付报告的提交和包摘要辨认候选版。

- 从「研究首页」进入文献工作区，模型与 API 从独立设置页管理。验证只做固定词测试。登录钥匙串按账号隔离，旧版文件仅用于迁移和清理。「授权读取」可能出现系统确认。遇到损坏的旧文件时保留原件，勿用空文件替代。升级备份不会复制旧密钥文件，历史备份不清理。已迁移账号回到旧版本后可能需要重新输入。
- 旧的服务列表与任务列表不能还原逐项授权。用户需要在高级授权中核对具体服务与任务。更换密钥、地址或模型以及停用服务后，重新核对授权。余额手动刷新，旧版按域名统计的记录不归入任一新账号。
- 检索页只在本机建议关键词，确认后查询公开目录。内置期刊数据仅作示例。WPS 需重新生成插件并配对，每次开启只对应当前库和窗口。未关联可见文献的摘录不对插件提供。
- 保留原文时使用 DOCX 另存重排。仅支持带完整占位符或新引用控件的工作稿。损坏、外部关系、超限、标记拆散或歧义时停止。导入编辑器只提取文字，备份旧草稿。不要用导入替代原件重排。
- 新回归分布在 tests/study.js、macos/HistoryTests.swift、tests/mac_install.py。测试用模拟凭据、临时插件目录和合成 DOCX。真实厂商、旧密钥迁移、WPS/Word 及日用库仍需分开授权验证。

## 接手先做什么

日常开发目录是 `~/工作/RefLantern/source`，这是 Git 根目录。先读上级目录的 `AGENTS.md`、最新交付的 REPORT.md 和本文件。父目录历史压缩包、旧工作区和备份仅供恢复。别从 Build 56 或旧 Glimmer 仓重新开始。接手时以用户最新要求和实际 Git 状态为准。

```sh
cd "$HOME/工作/RefLantern/source"
git status --short --branch
git remote -v
git log -5 --oneline
git rev-parse HEAD 'HEAD^{tree}' 'handoff/build56^{tree}'
shasum -a 256 -c tools/office.sha256
./一键验收.command --quick
```

- 历史打包任务从 `e5c670e` 的设置页版本分出 `agent/reflantern-packaging`。最终提交见本轮 REPORT.md。历史交接树为 `045f983a7d4c6babda7b6b56ced8efd26ed2ea41`，只用于累计补丁复验。不要重置现有分支。发现未提交成果先核对归属。
- 从最新已验收提交另开工作分支，保留已有开发。仅用临时目录、模拟服务和合成资料。不要读取真实文献、密钥、用户配置、模型或对话，不连接真实 API、下载模型或操作日用软件。单独授权只覆盖指定的动作和版本。安装、发布、推送均不随代码任务自动授权。
- 当前开发面为 Apple 芯片 Mac，3.3.0 Build 56。本轮审查修复仅适用于 Mac。Windows 及历史下载仍以 Glimmer 命名。旧网址、模型名、内部标识不要全局替换。

## 不能改错的名称

| 对象 | 必须保留 |
|---|---|
| 用户可见名 | `卷中灯 reflantern`，中间一个半角空格。以 macos/Info.plist 两项名称为源。tools/mac_product.py 统一校验和生成外层文件名 |
| 本机唯一实体 | `~/Applications/卷中灯 reflantern.app`。Dock 悬停也依赖外层文件名。不要往 /Applications 再装一份 |
| 旧路径 | `~/Applications/Glimmer.app` 是隐藏的相对符号链接，目标为同级 `卷中灯 reflantern.app`。不可把链接作为应用替换目标 |
| 应用身份 | `org.museglimmer.mac`、`Contents/MacOS/MuseGlimmer`、`Muse.icns`，图标原件在上级 design/RefLantern-v1 |
| MCP | `org.museglimmer.mac.mcp`、`Contents/Helpers/GlimmerMCP.app/Contents/MacOS/GlimmerMCP`、参数 `--mcp`，协议名 glimmer、工具 glimmer_search。主程序兼容转发，后台程序独立授权 |
| 数据 | `~/Library/Application Support/Muse Glimmer/Chats` 及同一数据根的其他内容，库内 GlimmerMode25.settings，偏好设置 org.museglimmer.mac.plist。禁止另建空库或迁移目录来改品牌 |
| 密钥和模型 | 钥匙串服务 org.museglimmer.mac.endpoint，保留按库、配置身份和地址隔离。模型和引擎沿用各自的外部路径，应用包不带权重。升级不读写密钥或删除模型 |

## 源码导航

- `macos/Muse.swift` 管窗口、聊天和外发策略，`Study.swift` 连接 WebKit，`Modes.swift` 管多接口、验证、钥匙串及任务路由。`study/library.js`、`desk.js`、`study.html` 管独立设置页。设置不展示文献列表。私密资料、仅本机策略、文献联网及 MCP 授权边界独立。超时或执行不明确时不自动重发。
- `macos/LocalModel.swift`、`Download.swift` 管下载、校验、运行和删除。`MCP.swift` 管 stdio 接口。模型目录和历史许可证名称含 Glimmer 属正常情况。
- 科研 A 为项目和证据，B 为综述写作，C 为原始研究和结果溯源。见 `study/{research,trace,synthesis,review}.js`、`macos/{Research,ProjectWord,Original}.swift` 及 `tests/research-*.js`。继续科研前按顺序读本地 out/research-spec/Research-START.md 和各阶段目录的 README、TASK、DESIGN、ACCEPTANCE。按阶段独立验收。旧 Word 操作授权不可复用。
- `macos/build.sh` 负责 DMG，`tools/accept.py` 负责独立临时环境及验收 ZIP，`tools/mac_update.py` 负责用户目录安装。不要再执行 out 下历史版本的安装、退出或启动脚本，它们可能写死旧名称、提交和检查项数。

## 验收、交付和独立复验

需要 macOS 14+、Xcode 命令行工具、Python 3、Node 22、图形会话和已核验的两份本地 Office 组件。详见 [验收说明](tools/验收说明.md)。组件在 out/runtime，不能提交。先做针对性测试，显式暂存并本地提交。保持验收标准、隐私检查和所有原回归。生成报告使用新目录，保留旧交付。

```sh
git diff --check handoff/build56 HEAD
git status --porcelain
./一键验收.command --quick
shasum -a 256 -c tools/office.sha256
./一键验收.command
```

完整验收现有 36 步。最后一项在临时用户目录验证中文空格路径、旧版迁移、重复更新、备份、失败回退、异常路径拒绝和旧入口 MCP 通信。必须另看界面快照与日志。QUICK_ONLY、FAIL、INCOMPLETE、脏工作树、摘要不匹配均不得安装。测试中模拟的授权与实际 API、真实 Word 及真机更新要分开说明。

在 source 中运行下列命令生成可重放的独立副本。先确认当前工作树干净。上级交付目录另存两种补丁和报告，标明各自基线。下方演示累计补丁，增量补丁改用上一轮验收提交作基线。两者只用其一。

```sh
set -eu
test -z "$(git status --porcelain)"
head=$(git rev-parse HEAD)
base=$(git rev-parse handoff/build56)
trial=$(mktemp -d "$PWD/out/verify.XXXXXX")
git diff --binary --full-index handoff/build56 HEAD > "$trial/changes.patch"
git clone -q --no-local . "$trial/source"
mkdir -p "$trial/source/out/runtime"
cp out/runtime/glimmer-office out/runtime/Office-Licenses.txt "$trial/source/out/runtime/"
(
  cd "$trial/source"
  git remote remove origin
  git checkout -q --detach "$base"
  git apply --check ../changes.patch
  git apply --index ../changes.patch
  test "$(git write-tree)" = "$(git rev-parse "$head^{tree}")"
  git checkout -q --detach "$head"
  test -z "$(git status --porcelain)"
  shasum -a 256 -c tools/office.sha256
  ./一键验收.command
)
```

本机另有 out/retest.sh、out/b-files、out/c-word 及科研合成样本时，先审阅脚本再运行 `bash out/retest.sh handoff/build56 C`，可一并复验 A/B/C。缺失时说明限制。复用样本只代表回读，不能报告成新操作 Word。

## 打包和升级

将 REPORT_DIR 设为**本次**完整 PASS 的目录，须来自可信的本机独立复验，包含 report.json 和 `卷中灯 reflantern.zip`。以下命令不安装。打包使用 Pandoc 3。先归档旧的同名 dist 产物或在干净副本打包。

```sh
./macos/build.sh --accepted "$REPORT_DIR"
(cd macos/dist && shasum -a 256 -c SHA256SUMS)
python3 -B tools/mac_update.py "$REPORT_DIR"
```

打包复用同一份已验收应用，校验签名、MCP、隐私和磁盘映像。另可按[从源码构建](macos/docs/build.md)用 Cargo 编译。手工核对 DMG 里的实体应用名称、图标及使用说明。保留报告中 SHA-256、提交、文件树、复验日志、限制和回退方法，不记录个人路径或凭据。

**仅在用户单独同意该版更新后**，保存工作并正常退出应用。拒绝退出时停止，不强退。核对备份空间、原安装位置和可信包的独立 SHA-256。命令 `python3 -B tools/mac_update.py "$REPORT_DIR" --apply "$REVIEWED_SHA256"` 会实际写入。不要自动从未知包旁的报告取值作为授权。工具只处理当前用户目录，遇到系统级安装、更早版本、冲突或异常链接就停。更新时会在 `~/Library/Application Support/Glimmer Backups` 下新建私有目录，核对旧应用、数据和偏好设置，交换应用后复验。已存在的正确链接会原样保留。

更新后从新路径启动，核对实际运行路径、完成启动、签名、图标、访达及 Dock 悬停文字。只核对该条目的名称，不截全屏。旧路径和新路径下的 MCP 二进制必须指向同一个文件。不要调用真实库验证。数据比对只记录差异数量，区分启动后缓存变化。日用版不要同时保留两个可见入口。

**回退**　安装后置校验失败会尝试恢复原应用。若更新后还需回退，先单独确认并退出，另行备份最新应用与数据。在本次备份目录核对 Original.bundle 或 Previous.bundle 的签名、身份和摘要，将其复制到同卷临时目录并命名为 `卷中灯 reflantern.app`。核对后只换回实体应用，保留旧路径链接，重新检查启动与 MCP。不要把旧数据自动覆盖到正在使用的资料目录。若遇到中断或状态不明，先清点备份和 Stage，禁止盲目重试。
