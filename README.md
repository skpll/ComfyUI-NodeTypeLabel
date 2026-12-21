# ComfyUI-NodeTypeLabel

A tiny, front-end-only ComfyUI extension that shows the **original node type** (`type` / `class_type`) of a node, even after its title has been renamed.

Renaming nodes is convenient, but once a title like “Sampler” or “总加载器” replaces the original name, it is hard to tell which node class is actually used. This extension surfaces the raw type without touching your workflow data.

---

## English

### Features

- **Type label on renamed nodes (Canvas nodes)** — a small dark badge above the title bar shows the raw type (e.g. `sum_load_adv`, `KSampler`).
- **Node type in the context menu (Canvas & Vue nodes)** — the first item of the node context menu is `节点类型: <type>` (Node type), followed by a separator. Click it to copy the type to the clipboard.
- **Read-only** — never changes `node.title`, never mutates the graph, and does not mark the workflow tab as dirty.
- **No backend nodes** — nothing is added to the node library and nothing runs during prompt execution.
- **Subgraph aware** — subgraph instances whose `type` is a UUID fall back to `comfyClass` or `Subgraph`.
- **Play well with others** — menu item is inserted at instance level so it stays above prototype-level menu items such as Apt_Preset's “在线PS”; the label automatically moves up 20 px when Apt_Preset's execution-time badge is present.

### Compatibility

- Tested with **ComfyUI 0.49.3** and **frontend 1.61.21**.
- **Canvas nodes**: title label + context menu item.
- **Vue nodes / Nodes 2.0**: context menu item only. Vue nodes are DOM-rendered and do not call `onDrawForeground`, so the canvas title label is intentionally skipped.
- The extension only uses standard litegraph extension hooks (`onDrawForeground`, `getExtraMenuOptions`, `nodeCreated`, `loadedGraphNode`).

### Installation

1. Clone this repository into your `ComfyUI/custom_nodes` directory:

   ```bash
   cd ComfyUI/custom_nodes
   git clone https://github.com/skpll/ComfyUI-NodeTypeLabel.git
   ```

2. **Restart the ComfyUI backend** (a browser refresh alone is not enough for a newly added custom-node folder).
3. Reload the browser page. To verify, open `http://127.0.0.1:8188/extensions` and look for `/extensions/ComfyUI-NodeTypeLabel/node_type_label.js`.

No Python dependencies, no model files, no configuration files.

### Usage

- **Canvas mode**: renamed nodes show a small badge above the title bar with the raw type. Nodes that were never renamed are skipped to keep the canvas clean.
- **Any mode (including Vue nodes)**: right-click a node. The first menu item is `节点类型: <type>`, followed by a separator. Click it to copy the type (same string as `type` in workflow JSON or `class_type` in API format).
- To switch between Canvas and Vue nodes: open the ComfyUI menu and toggle **Nodes 2.0**, or change `Comfy.VueNodes.Enabled` in Settings.

### How it works

1. `beforeRegisterNodeDef` wraps `onDrawForeground` on every node-type prototype. On each redraw, the wrapper checks `node.title && node.title !== node.type`; only renamed nodes get the badge drawn above the title bar.
2. `nodeCreated` / `loadedGraphNode` wrap `getExtraMenuOptions` on each node instance. Doing this at instance level means it runs after all prototype-level menu plugins and can reliably `unshift` `节点类型: <type>` plus a `null` separator into the caller's `options` array.
3. The type is resolved by `getRawType(node)`: `node.type` normally, or `comfyClass` / `"Subgraph"` when `node.type` is a UUID.
4. Everything is read-only: no `node.title` writes, no graph mutations, no `ChangeTracker` events.

### Customization

Edit `web/node_type_label.js` and hard-refresh the browser page:

| Want | Change |
|---|---|
| Show labels on all nodes (not only renamed ones) | Make `shouldShow()` return `true` |
| Move the label | Adjust `const y = -H - height - 3 ...` in `drawTypeLabel()` |
| Change color / font / height | Edit `font`, `height`, `rgba(16, 16, 16, 0.78)`, `#d9d9d9` |
| Change menu wording | Edit ``content: `节点类型: ${type}` `` in `wrapNodeMenu()` |
| Remove the menu item | Delete the `wrapNodeMenu` calls in `nodeCreated` / `loadedGraphNode` |

### Limitations

- The canvas title label is not available in Vue nodes mode; use the context menu there.
- The label is drawn outside the node bounding box, so it may be covered by a node directly above it or overlap other custom badges (the Apt_Preset execution-time badge is handled explicitly).
- Menu order depends on the host frontend's menu implementation; if another plugin completely replaces the node context menu, the menu item may not appear (the canvas label still works).

### FAQ

**The title label does not show up.**
Check that you are in Canvas node mode (disable Nodes 2.0), the node was actually renamed, and the page was hard-refreshed (Ctrl+F5). In Vue nodes mode use the context menu instead.

**Does it modify my workflow or mark the tab as modified?**
No. It only reads node data and draws on the canvas; nothing is written to the workflow JSON.

**Is `节点类型: xxx` the same as the JSON `type`?**
Yes. It matches `"type"` in workflow JSON and `"class_type"` in API-format exports.

**Why is “在线PS” below the type item?**
“在线PS” comes from `ComfyUI-Apt_Preset` (`web/photo-editor2.js`), which inserts it at prototype level. This extension wraps the menu at node-instance level so its item is placed above it.

### License

[MIT](LICENSE)

---

## 中文

一个很小的**纯前端** ComfyUI 扩展：节点改过标题后，仍然能快速看到它真正的节点类型（`type` / `class_type`）。

把节点重命名成“采样器”“总加载器”之后，很难一眼看出它原本是哪个节点类。这个扩展只做显示，不改工作流数据。

### 功能

- **改过名的节点标题栏上方显示类型标签（Canvas 节点）**：一个小深色标签，内容为原始类型名，如 `sum_load_adv`、`KSampler`。
- **右键菜单第一行显示类型（Canvas 与 Vue 节点都可用）**：右键节点，第一项为 `节点类型: <type>`，下面带分割线，点击即可复制到剪贴板。
- **只读显示**：不修改 `node.title`、不改 `graph`，不会让工作流页签变脏。
- **不提供后端节点**：不会出现在节点库，也不参与执行。
- **兼容子图**：子图节点的 `type` 是 UUID 时回退显示 `comfyClass` 或 `Subgraph`。
- **与其他插件兼容**：菜单项在节点实例层包装，会排在 Apt_Preset 的“在线PS”等原型层菜单项上面；检测到 Apt_Preset 的执行时间徽章时标签自动上移 20px。

### 兼容性

- 已在 **ComfyUI 0.49.3 / 前端 1.61.21** 上核对。
- **Canvas 节点**：标题标签 + 右键菜单项。
- **Vue 节点（Nodes 2.0）**：只有右键菜单项。Vue 节点是 DOM 渲染，不走 `onDrawForeground`，所以不会显示标题标签。
- 仅使用 litegraph 标准扩展钩子（`onDrawForeground`、`getExtraMenuOptions`、`nodeCreated`、`loadedGraphNode`）。

### 安装

1. 克隆到 `ComfyUI/custom_nodes` 目录：

   ```bash
   cd ComfyUI/custom_nodes
   git clone https://github.com/skpll/ComfyUI-NodeTypeLabel.git
   ```

2. **重启 ComfyUI 后端**（新加的 custom_nodes 目录只刷新浏览器不够）。
3. 刷新浏览器页面。可访问 `http://127.0.0.1:8188/extensions` 确认包含 `/extensions/ComfyUI-NodeTypeLabel/node_type_label.js`。

不需要 Python 依赖、模型文件或配置文件。

### 用法

- **Canvas 模式**：改过名的节点在标题栏上方显示原始类型小标签；没改名的节点不显示，避免画布太乱。
- **任意模式（含 Vue 节点）**：右键节点，第一项就是 `节点类型: <type>`，下方有分割线；点击可复制类型名（与工作流 JSON 的 `type`、导出 API 的 `class_type` 是同一个字符串）。
- 切换 Canvas / Vue 节点：左上角 ComfyUI 菜单 → **Nodes 2.0** 开关，或设置里的 `Comfy.VueNodes.Enabled`。

### 实现原理

1. `beforeRegisterNodeDef` 包装每种节点类型原型的 `onDrawForeground`。每次重绘时判断 `node.title && node.title !== node.type`，只有改过名的节点才在标题栏上方画标签。
2. `nodeCreated` / `loadedGraphNode` 在节点实例层包装 `getExtraMenuOptions`。实例层包装晚于所有原型层菜单插件执行，可以稳定地把 `节点类型: <type>` 和一条 `null` 分割线 `unshift` 到调用方传入的 `options` 数组最前面。
3. 类型由 `getRawType(node)` 解析：普通节点取 `node.type`；`node.type` 是 UUID（子图）时回退 `node.comfyClass` / `"Subgraph"`。
4. 全程只读：不写 `node.title`、不改 `graph`、不触发 `ChangeTracker`。

### 自定义

改 `web/node_type_label.js`，然后强制刷新页面：

| 需求 | 改哪里 |
|---|---|
| 所有节点都显示标签（不只改名的） | 让 `shouldShow()` 返回 `true` |
| 调整标签位置 | 改 `drawTypeLabel()` 里的 `const y = -H - height - 3 ...` |
| 调整颜色 / 字体 / 高度 | 改 `font`、`height`、`rgba(16, 16, 16, 0.78)`、`#d9d9d9` |
| 修改菜单文案 | 改 `wrapNodeMenu()` 里的 ``content: `节点类型: ${type}` `` |
| 去掉右键菜单项 | 删掉 `nodeCreated` / `loadedGraphNode` 里的 `wrapNodeMenu` 调用 |

### 限制

- Vue 节点模式下没有标题栏标签，用右键菜单查看。
- 标签画在节点 bbox 之外，可能被正上方节点遮挡，或与其他自定义徽章重叠（Apt_Preset 的执行时间徽章已做避让）。
- 菜单顺序依赖宿主前端的菜单实现；如果某个插件完全接管了右键菜单，菜单项可能不出现（Canvas 标题标签仍可用）。

### 常见问题

**标题标签没显示？**
确认处于 Canvas 节点模式（关闭 Nodes 2.0）、节点确实改过名、页面已强刷（Ctrl+F5）。Vue 节点模式下请用右键菜单。

**会改工作流或让页签变脏吗？**
不会。只读节点数据、在画布上绘制，不写工作流 JSON。

**`节点类型: xxx` 和 JSON 里的 `type` 一样吗？**
一样，对应工作流 JSON 的 `"type"` 和 API 格式的 `"class_type"`。

**为什么“在线PS”在节点类型下面？**
“在线PS”来自 `ComfyUI-Apt_Preset` 的 `web/photo-editor2.js`，它在原型层插入菜单。本扩展在节点实例层包装菜单，所以 `节点类型` 会排在它上面。

### 许可

[MIT](LICENSE)
