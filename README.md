# 卷中灯 RefLantern Lite 3.3.1 · Mac 与 Windows 免费试用

这次新增 Mac 版，Windows 安装包沿用上一版，已装 Windows Lite 3.3.1 的用户无需重装。两端均无需注册或激活。

| 选择系统 | 安装文件 | 使用指南 |
| --- | --- | --- |
| Mac · Apple 芯片，macOS 14 及以上 | **[下载 Mac Lite（ZIP，5.8 MiB）](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-lite.2/reflantern-3.3.1-Lite-macOS-arm64.zip)** | [在线](https://github.com/LiuyiLab/reflantern/blob/main/macos/README.md) · [离线](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-lite.2/reflantern-3.3.1-Lite-macOS-Guide.html) |
| Windows 10 2004 及以上或 Windows 11 · x64 | **[下载 Windows Lite（EXE，67.5 MiB）](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-lite.2/reflantern-3.3.1-Lite-Windows-x64-Setup.exe)** | [在线](https://github.com/LiuyiLab/reflantern/blob/main/windows/README.md) · [离线](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-lite.2/reflantern-3.3.1-Lite-Windows-Guide.html) |

**第一次使用**

1. Mac 用户请先退出其他版本，解压 ZIP，将「卷中灯 reflantern Lite」拖入「应用程序」。不支持 Intel Mac。Windows 用户请运行 EXE，文献库界面需要 Microsoft Edge WebView2。
2. 在「个人知识库」导入一个文件夹，检索 PDF 或 Office 文档，阅读单篇原文、记录笔记。无需安装模型。在本机打开 Zotero 并允许本机 API 访问后，可只读查看个人库题录和已索引文本。
3. 如需本机问答，请在「本地模型」另行下载或导入模型和引擎。安装包不含大模型权重。下载组件需要联网，Windows 本机推理需支持 AVX2。

两端的 Lite 版都使用独立的本地记录，首次启动是空库。卸载后保留资料、记录和另行下载的模型。请只导入有权处理的文档。

Lite 不含 Pro 科研项目、系统综述与原始研究工作区、论文写作、WPS 联动、批量全文分析或外部模型 API。

**安装前请核对 [SHA-256 校验清单](https://github.com/LiuyiLab/reflantern/releases/download/v3.3.1-lite.2/SHA256SUMS)**

Mac 应用采用本机临时签名，未经 Apple 公证。Windows 安装包未做商业代码签名。请遵循系统和所在单位的软件安装要求。

- Mac ZIP　`3481e739c57b4b206b2e57fa1098b26723480fe505b2c0219ed7cbb482f25860`
- Windows EXE　`a246db5c4d583925ecf03312bcdb4df60acc2f179fc8300716975f8b18e778c3`

Mac 版已用合成资料验证界面操作、检索阅读、数据隔离和模型管理。问答使用本机模拟服务。Windows 版此前已在 Windows Server 2025 自动化环境验证安装、界面、文档处理、小型 GGUF 本机推理和卸载。大模型、真实 Zotero 库及 Windows 10/11 实机兼容性尚未全面验证。

GitHub 自动生成的 Source code 压缩包仅收录本次发布说明、指南、许可与校验清单。安装请使用上表中的 ZIP 或 EXE。
