[English](./README.md) | [中文](./README.zh-CN.md)

# docs-to-context

![docs-to-context social preview](./docs/assets/social-preview.png)

把分散的文档整理成一份 agent 真正能直接吃下去的 Markdown 上下文包。

`docs-to-context` 是一个零运行时依赖的 Node.js CLI，可以遍历一个或多个文本型输入，输出一个带稳定文件标题的 Markdown bundle。

## 快速看点

- 一条命令就能把多个文件和目录打成一个 bundle，不用再手工复制粘贴文档。
- 默认会根据输入集合的共同根目录生成稳定标题，也可以用 `--root` 强制指定基准路径。
- 可以输出到 stdout，也可以通过 `-o, --output` 写入文件，而且会自动创建父目录。
- 自动跳过不支持的文件、`.git` 和 `node_modules`，同时保持零运行时依赖。

## 从这里开始

```bash
npx docs-to-context samples/docs -o dist/context.md
```

如果你经常要把仓库文档喂给 AI 系统或 coding agent，这个工具就是把“整理上下文”这件事一次性做干净。要是它缩短了你的上下文准备时间，欢迎 Star 支持。

![docs-to-context demo](./docs/assets/demo.gif)

## 功能

- 一条命令支持多个文件和目录输入
- 默认基于输入集合的共同根目录生成相对路径标题
- 可以用 `--root` 显式指定标题路径基准
- 可以输出到 stdout，或者通过 `-o, --output` 写入文件
- 输出文件的父目录会自动创建
- 自动跳过不支持的文件，以及 `.git` 和 `node_modules`
- 保持零运行时依赖，便于发布和分发

## 安装

直接在仓库里运行：

```bash
node src/cli.mjs samples/docs
```

发布后也可以直接用 `npx` 运行：

```bash
npx docs-to-context samples/docs
```

如果你希望把 `docs-to-context` 常驻到 `PATH`，可以全局安装：

```bash
npm install -g docs-to-context
```

## 使用方式

下面这些命令假设你通过 `npx`、全局安装，或者仓库里的 `node src/cli.mjs` 入口来运行 `docs-to-context`。

把一个目录打包到 stdout：

```bash
docs-to-context samples/docs
```

把多个输入打包到文件：

```bash
docs-to-context samples/docs README.md README.zh-CN.md -o dist/context.md
```

强制让标题路径相对于指定工作区根目录：

```bash
docs-to-context samples/docs --root samples
```

查看帮助：

```bash
docs-to-context --help
```

## CLI 选项

```text
Usage: docs-to-context <file-or-directory> [...more] [options]

Options:
  -o, --output <file>  Write the bundle to a file instead of stdout
      --root <path>    Override the base path used in bundle headings
  -h, --help           Show this help message
```

## 支持的文件类型

`.md`, `.txt`, `.json`, `.html`, `.yml`, `.yaml`, `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.jsx`, `.css`, `.sh`

## 限制

- 二进制文件会被忽略，不会尝试转换或提取内容
- 目前还不支持 glob；需要显式传文件或目录
- 很大的仓库仍然可能产出超过模型上下文窗口的 bundle
- 目前还没有 frontmatter 过滤、分块输出或 token 预算控制

## 示例

仓库里新增了 [`samples/docs`](./samples/docs) 这套嵌套示例文档，可以直接观察 bundle 后的路径表现。

## 项目文档

- [参与贡献](./CONTRIBUTING.md)
- [行为准则](./CODE_OF_CONDUCT.md)
- [安全策略](./SECURITY.md)
- [支持与反馈](./SUPPORT.md)
- [Release Notes: v0.1.0](./docs/releases/v0.1.0.md)

## 开发

生成示例 bundle：

```bash
npm run bundle:sample
```

运行测试：

```bash
npm test
```

## 路线图

- 增加轻量级的 include/exclude 模式支持
- 为大文档集增加分块输出模式
- 暴露结构化元数据给下游工具链
- 继续完善发布元数据和 release automation
