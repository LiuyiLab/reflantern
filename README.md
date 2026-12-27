# 卷中灯 RefLantern Lite 3.3.1 R3

Mac 和 Windows 这次都更新了。两个平台采用相同的侧栏和三栏阅读布局，新增手动语料库。已安装旧版 Lite 的用户也请下载对应的 **R3** 安装包。免费试用，无需注册或激活。

| 平台 | 安装包 | 使用指南 |
| --- | --- | --- |
| Apple 芯片 Mac · macOS 14 或更高版本 | **[下载 Mac Lite R3（ZIP，5.9 MiB）](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-lite.3/reflantern-3.3.1-Lite-R3-macOS-arm64.zip)** | [在线](https://github.com/LiuyiLab/reflantern/blob/main/macos/README.md) · [离线](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-lite.3/Mac-Lite-Guide.html) |
| Windows x64 · Windows 10 2004 及以上，或支持 x64 仿真的 Windows 11 ARM64 | **[下载 Windows Lite R3（EXE，67.5 MiB）](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-lite.3/reflantern-3.3.1-Lite-R3-Windows-x64-Setup.exe)** | [在线](https://github.com/LiuyiLab/reflantern/blob/main/windows/README.md) · [离线](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-lite.3/Windows-Lite-Guide.html) |

[查看界面与使用说明](https://liuyilab.github.io/reflantern/#editions) · [下载 SHA-256 校验清单](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-lite.3/SHA256SUMS)

## 从找到原文到保存摘录

1. 在「研究首页」导入本机资料，按分类和题名找到文献，在右侧阅读原文。侧栏可以查看收藏夹和阅读历史。Zotero 入口已移到研究首页内，按需只读查看个人库。
2. 选中文字并复制，点「手动摘录」，在空白正文框粘贴、核对出处并保存。在「语料库」可以按内容或出处查找、编辑、删除摘录。
3. 使用时点所需条目的「复制原文」，再手动粘贴到目标文档。每次只复制一条正文，不附带出处。Lite 不自动提取文字、生成引文或写入文档。

检索、PDF 阅读和手动摘录无需模型。需要问答时，在「本地模型」另行下载或导入模型与引擎，然后打开「对话工作区」。安装包不含模型权重。Lite 不含 Pro 科研项目、论文写作、系统综述、WPS 联动、批量全文分析和外部模型 API。

## 安装与升级

- 更新前请先备份重要记录并退出旧版。Lite 独立保存本地数据，首次使用不会自动导入完整版资料。
- Mac 请解压 ZIP，将「卷中灯 reflantern Lite.app」拖入「应用程序」。仅支持 Apple 芯片。应用使用本机临时签名，未经 Apple 公证。
- Windows 请运行 EXE。此版安装器支持可运行 x64 应用的 Windows 11 ARM64 虚拟机。文献库需要 Microsoft Edge WebView2，模型推理还需要 AVX2 支持。安装包未做商业代码签名。
- 请核对文件名和 SHA-256，按设备与所在单位的安全要求安装。GitHub 自动生成的 Source code 压缩包只含发布说明、指南、许可和校验清单，安装请使用上表的 ZIP 或 EXE。

| 安装包 | SHA-256 |
| --- | --- |
| Mac ZIP | `1c3617c5887e3556e05458d0fd0b21bfc4fe8088a6a880b78790dcac0dd341e1` |
| Windows EXE | `e38ace902b1e5c4ff60decefe5b973b48084d3145be36bcb5b68a86fcc268393` |

本版使用合成资料验证了 Mac 和 Windows 11 ARM64 虚拟机的阅读、手动摘录和界面操作。Windows 测试中曾出现一次 WebView2 启动超时，使用安装包还原文件连续复测四次通过。尚未覆盖所有 Windows 实机、升级安装环境和大模型配置。[反馈使用问题](https://github.com/LiuyiLab/reflantern/issues)时请隐去文件路径、个人信息和文献内容。
