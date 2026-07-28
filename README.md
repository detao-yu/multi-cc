<p align="center">
  <img src="icon-source.svg" alt="multi-cc" width="128" height="128">
</p>

# multi-cc

同时运行多个 Claude Code 实例，每个实例独立使用不同的 API Provider。

## 功能

- **Provider 库** — 添加/编辑/删除 API Provider，内置常用预设（阿里云百炼、硅基流动、火山引擎、OpenRouter 等）
- **项目绑定** — 为每个项目目录绑定独立 Provider，自动写入 `.claude/settings.local.json`
- **一键启动** — 点击 Launch 打开新终端窗口，环境变量已注入，直接运行 `claude`
- **系统托盘** — 关闭窗口后最小化到托盘，右键菜单快速启动任意项目
- **主题切换** — 深色 / 浅色 / 跟随系统
- **语言切换** — 简体中文 / English

## 安装

从 [Releases](https://github.com/detao-yu/multi-cc/releases) 下载最新 `multi-cc_x.x.x_x64-setup.exe`，双击安装即可。

## 从源码构建

**环境要求：**
- [Node.js](https://nodejs.org/) 18+
- [pnpm](https://pnpm.io/) 8+
- [Rust](https://rustup.rs/) 1.70+
- [Tauri 2 前置依赖](https://tauri.app/start/prerequisites/)（Windows: Microsoft C++ Build Tools + WebView2）

```bash
git clone https://github.com/detao-yu/multi-cc.git
cd multi-cc
pnpm install
pnpm tauri build
```

安装包输出在 `src-tauri/target/release/bundle/nsis/`。

## 工作原理

Claude Code 读取配置的优先级：进程环境变量 > 项目 `.claude/settings.local.json` > 全局 `~/.claude/settings.json`。

multi-cc 利用项目级 `settings.local.json` 覆盖全局配置，实现每个项目独立使用不同 Provider，互不干扰。

## 数据存储

Provider 和项目配置存储在：
```
%APPDATA%\io.github.multi-cc\config.json
```

不包含任何遥测，数据完全本地。

## License

[MIT](LICENSE)
