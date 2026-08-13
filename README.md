# zeroxB

> Windows 本地优先的 AI 画布与笔记工作台。

## 项目状态

本项目已停止开发和维护。当前仓库版本仍可用于基本的画布、笔记、资料整理和 AI 配置流程，并已完成仓库内自动化验证；不再承诺新增功能、持续兼容性或问题修复。

## 基本能力

- 无限画布：文本、图片、笔记引用、缩放、平移和关系连线
- Markdown 编辑与资料整理
- AI 对话、画布内容定位和图片识别（需要用户自行配置服务）
- 本地数据保存、备份与恢复
- Windows Credential Manager 凭据存储

## 使用方式

建议从 [Releases](https://github.com/zhuxice-ctrl/huabu/releases) 获取 Windows 10/11 x64 安装包。首次使用时，请在应用设置中填写你自己的 AI 服务配置；仓库不包含任何 API key、访问令牌、密码或个人数据。

应用数据由程序保存在当前 Windows 用户的本地应用数据目录。请在迁移、卸载或升级前自行备份重要内容，不要把本地数据库、附件、导出文件或同步凭据提交到 Git。

## 从源码运行

环境要求：Windows 10/11 x64、Node.js、pnpm、Rust stable、Visual Studio 2022 Build Tools（MSVC 与 Windows SDK）以及 WebView2 Runtime。

```powershell
corepack enable
pnpm install --frozen-lockfile
pnpm tauri dev
```

可用验证命令：

```powershell
pnpm test:canvas
pnpm verify:foundation
.\node_modules\.bin\tsc.CMD --noEmit
cargo test --manifest-path src-tauri\Cargo.toml --locked
cargo check --manifest-path src-tauri\Cargo.toml --locked
```

## 已知限制

- 仅维护 Windows 10/11 x64 使用路径；不提供 Android、iOS、macOS 或 Linux 的持续维护。
- AI、云端同步和图片服务依赖用户自己的账户与凭据，项目作者不会代为提供。
- 自动化测试不能替代每台设备上的桌面安装包验收。

## 来源与许可

本项目基于 [NoteGen](https://github.com/codexu/note-gen) 开发，归属信息见 [NOTICE.md](NOTICE.md)，代码遵循 [GPL-3.0](LICENSE)。
