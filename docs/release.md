# 卷中灯 reflantern · Windows 3.3.1 R2 与 macOS 3.3.1

本次更新针对 Windows。两端沿用原来的数据目录、模型位置和 MCP 协议。先保存工作，退出旧应用，备份应用及数据，再在原位置更新。

| 平台 | 安装包 | 离线说明 |
| --- | --- | --- |
| Apple 芯片 Mac，macOS 14 或更高 | [DMG](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-r2/reflantern-3.3.1-arm64.dmg) | [Mac 指南](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-r2/reflantern-3.3.1-Guide.html) |
| Windows R2，Windows 10 2004+、x64、AVX2、WebView2 | [EXE](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-r2/reflantern-3.3.1-r2-Windows-x64-Setup.exe) | [Windows 指南](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-r2/reflantern-3.3.1-r2-Windows-Guide.html) |

- 两端文献列表新增批量显示名和恢复功能。只在本库保存显示名，不移动 PDF，不修改 Zotero 或引用题名。题名不明时跳过。
- Mac 仍为 3.3.1 Build 57，安装包保持不变，已安装该版的 Mac 用户无需重复升级。
- Windows R2 新增多接口配置与任务授权、PDF 批注、私密阅读、综述筛选、原始研究溯源、写作与 DOCX 回读。密钥使用 Windows DPAPI 按账号、库、配置与地址隔离。请先在合成资料上试用插件和分类写回。
- 模型和推理引擎按需另装。仅整理、检索或改显示名无需下载模型。Mac 使用临时签名，Windows 未商业签名。请先核对 [SHA-256](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-r2/SHA256SUMS)，如安全策略阻止安装，请联系管理员。

Windows 自动化验证覆盖安装与卸载、离线小模型、模拟 API、合成文档与研究工作区。未连接个人 Zotero、真实付费接口或真实 WPS 账号，未测试大模型速度和所有显卡。

[产品主页](https://liuyilab.github.io/reflantern/) · [MCP 兼容说明](https://github.com/LiuyiLab/reflantern/blob/main/docs/mcp.md) · [历史版本](https://github.com/LiuyiLab/reflantern/releases)
