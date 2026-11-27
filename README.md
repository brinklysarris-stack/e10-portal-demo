# Weaver e10 门户首页 HTML 组件 · 即贴即用三文件 + 兼容性实验台

一套可直接粘贴进 **泛微 e10 门户 HTML 组件** 的企业 OA 高管门户首页：问候头部、4 张 KPI 卡、待办审批中心、部门季度业绩图、公司公告、快捷应用九宫格、日程提醒。
**零外部依赖**（无 CDN / 无 Web 字体 / 无外链图片），全部图形为内联 SVG，纯 ES5 脚本。

> 本项目为独立开发者作品，非泛微官方产品；“泛微”“Weaver”“e10”为其权利人商标。演示数据全部为虚构。

## 文件清单

| 文件 | 用途 |
| --- | --- |
| `index.html` | 兼容性实验台（双击即可离线打开），内嵌组件 + 4 个可验证控件 |
| `portal-widget.html` | 粘贴到 HTML 组件的 **HTML** 区域 |
| `portal-widget.css` | 粘贴到 **CSS** 区域（全部选择器以 `.e10-portal-root` 开头） |
| `portal-widget.js` | 粘贴到 **JS** 区域（IIFE + 幂等挂载） |
| `_build/` | `build.js` 把三文件逐字节内联进 `index.html`；`verify.js` 交付前自检 |

## 实验台里的 4 个控件

1. **模拟泛微 e10 宿主 AntD 全局样式冲突**：向整个页面注入 13 条无作用域规则（`* { box-sizing: content-box }`、`ul { list-style: disc; padding-left: 40px }`、`table { border-collapse: separate }`、`p { margin: 14px 0 }`、`a { color: #1890ff }`、`div { line-height: 2 }`、`button / input` 等）。虚线对照区的宿主元素立即被改写，而状态栏的 **组件布局指纹**（组件内所有元素 offset 几何的哈希）切换前后保持一致。
2. **模拟 SPA 路由切换 / 二次挂载**：清空挂载容器 → 重新写入组件 HTML → 原样重新执行组件 IIFE。状态栏可见 IIFE 执行次数递增，而 **存活实例恒为 1、监听器数恒定**，旧实例的监听器 / 定时器 / ResizeObserver 全部回收。
3. **Mock JSON 热编辑**：右侧抽屉直接编辑 `window.PORTAL_MOCK_DATA`，350ms 防抖实时重渲染；支持格式化、随机业绩数据、恢复默认，JSON 出错时组件保持上一次有效渲染。
4. **查看可复制三文件源码**：HTML / CSS / JS 三个标签页（另含“合并单文件”），一键复制或下载，内容与目录中的独立文件逐字节一致。

## 粘贴到 e10

1. 在 e10 门户设计器中添加 HTML 类组件（不同版本菜单名称可能略有差异）。
2. 将 `portal-widget.html`、`portal-widget.css`、`portal-widget.js` 分别粘贴到对应区域；若只有一个输入框，使用实验台中的“合并单文件”。
3. 保存预览。脚本 **不依赖 `DOMContentLoaded`**：执行时立即查找 `[data-e10-portal]` 容器挂载，找不到则短轮询重试（约 6 秒）。

## 运行时 API

```js
E10PortalMount(target?, data?)   // 挂载或重新挂载；target 为选择器或元素，返回实例
E10PortalUnmount(target?)        // 卸载（不传则卸载全部）
E10PortalStats()                 // { iifeRuns, mounts, instances, listeners, timers, lastMountMs }
E10PortalDefaults()              // 默认 Mock 数据深拷贝
window.PORTAL_MOCK_DATA          // 当前数据源
```

接入真实数据：使用 e10 提供的数据源或同源接口取到数据后，按 `PORTAL_MOCK_DATA` 的结构组装，调用 `E10PortalMount('.e10-portal-root', data)` 即可。待办 / 公告 / 应用项可加 `link` 字段（仅接受以 `/` 开头的同源相对路径），点击即跳转到对应流程或文档。

## 工程保证

- **样式隔离**：作用域内防御性 reset（box-sizing / margin / padding / font / line-height / color / list-style / appearance），选择器优先级高于宿主的标签选择器；动画名称以 `e10p-` 为前缀；SVG 渐变 id 按实例随机生成，多实例不冲突。
- **幂等挂载**：同一容器重复挂载先销毁；脚本重复执行先回收全部旧实例；容器脱离文档时由时钟自动回收。每个实例固定 5 个委托监听器。
- **自适应**：按组件自身宽度（ResizeObserver）切换 `lg / md / sm` 三档布局，适配门户中不同栏宽。
- **安全**：所有数据渲染前做 HTML 转义，颜色字段走白名单校验，`link` 只允许同源相对路径。

## 重新构建与自检

```bash
node _build/build.js     # 生成 index.html
node --check portal-widget.js
node _build/verify.js    # 外链白名单、UTF-8、敏感信息、内联一致性
```

## 定制服务

想把你们的 e10 门户首页做成这样？发来截图或需求，24 小时内交付按你业务数据结构适配的三文件：

- **[24h 极速定制 / 门户组件适配下单入口](https://afdian.com/a/daringotter)**
- GitHub：[brinklysarris-stack](https://github.com/brinklysarris-stack)
