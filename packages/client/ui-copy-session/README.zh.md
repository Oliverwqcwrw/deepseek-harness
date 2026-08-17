# @deepseek-ai/dsh-client-ui-copy-session

[English](README.md) | 中文

复制会话信息插件的浏览器侧：一个复制按钮，作为 `conversation.session.header.actions` 条带的 `copy-session` 条目（order 20）贡献，由 `ui-conversation` 声明，渲染在会话头部操作行中。Config 的 `format` 字段选择剪贴板内容：`'title'` 将会话显示标题复制为 markdown H1；`'summary'` 在本地化标签下追加第一条用户消息文本。默认值为 `'summary'`。

按钮通过 `useSessions` 读取会话显示标题，通过 `useSession` 读取第一条用户消息，二者均为对话快照上的框架选择器钩子。纯函数 `buildCopyText` 组装器将其与本地化标签拼接；`writeClipboard` 写入结果。会话为空（尚无消息）时按钮禁用。

## 模型体验

无。复制按钮是浏览器侧 UI 控件，不进入 Session 日志、模型上下文或遥测；剪贴板内容派生自已记录的对话状态，对模型不可见。

#### KV Cache 影响

无；任何剪贴板操作都不触碰历史尾部。

## 已知限制与暂缓事项

- **仅限头部条带** —— 复制按钮仅出现在会话头部操作条带中；侧边栏列表项和消息级行不携带该按钮。
- **剪贴板失败静默** —— 当 Async Clipboard API 不可用（不安全上下文或不支持的浏览器）时，`writeClipboard` 返回 `false`，点击不产生可见错误；"已复制"确认不会出现。
