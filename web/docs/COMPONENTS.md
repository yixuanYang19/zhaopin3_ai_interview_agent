# 组件文档

本文档说明前端应用的组件分层、Props 契约与使用方式，便于二次开发与维护。

## 组件分层总览

```
components/
├── ui/               基础原子组件（无业务语义，可复用）
│   ├── Button.tsx
│   ├── Input.tsx
│   ├── Card.tsx
│   ├── Badge.tsx
│   └── Feedback.tsx   (Spinner / Loading / EmptyState / Skeleton)
├── MainLayout.tsx     业务布局（导航 + 主体 + 页脚）
├── ProtectedRoute.tsx 路由守卫
├── ToastViewport.tsx  全局通知渲染器
└── Markdown.tsx       富文本渲染
```

页面组件位于 `src/pages/`，详见 [README](../README.md) 路由表。

---

## 基础组件（ui/）

### `<Button />`

通用按钮，支持 4 种变体与 3 种尺寸、加载态、块级宽度。

```tsx
import { Button } from "@/components/ui/Button";

<Button variant="primary" size="lg" loading={false} block onClick={...}>
  确定
</Button>
```

| Prop | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `variant` | `"primary" \| "ghost" \| "danger" \| "subtle"` | `"primary"` | 视觉风格 |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 尺寸 |
| `loading` | `boolean` | `false` | 显示 spinner 并禁用 |
| `block` | `boolean` | `false` | 宽度 100% |
| 其他 | `ButtonHTMLAttributes` | — | 透传原生 button 属性 |

### `<Input />`

带 label / 错误 / 提示 / 前缀图标 / 后缀插槽的输入框。

```tsx
import { Input } from "@/components/ui/Input";
import { User as UserIcon } from "lucide-react";

<Input
  label="用户名"
  name="username"
  leading={<UserIcon className="h-4 w-4" />}
  value={value}
  onChange={(e) => setValue(e.target.value)}
  error="用户名不能为空"
  hint="2-20 个字符"
  trailing={<button>发送</button>}
/>
```

| Prop | 类型 | 说明 |
| --- | --- | --- |
| `label?` | `string` | 字段标签 |
| `error?` | `string` | 错误文案（优先于 hint 展示） |
| `hint?` | `string` | 辅助提示 |
| `leading?` | `ReactNode` | 左侧前缀（图标/文字） |
| `trailing?` | `ReactNode` | 右侧插槽（如「发送验证码」按钮） |
| 其他 | `InputHTMLAttributes` | 透传原生 input 属性 |

### `<Card />` 与 `<CardHeader />`

通用卡片容器。

```tsx
import { Card, CardHeader } from "@/components/ui/Card";

<Card hover>
  <CardHeader title="标题" subtitle="副标题" action={<Button>操作</Button>} />
  <p>内容</p>
</Card>
```

| Prop | 说明 |
| --- | --- |
| `Card.hover` | `boolean`，悬停上浮 + 加深阴影 |
| `CardHeader.title` | 标题（ReactNode） |
| `CardHeader.subtitle?` | 副标题 |
| `CardHeader.action?` | 右侧操作区 |

### `<Badge />` 与 `<ResultBadge />`

```tsx
<Badge tone="brand">已问 3 / 5</Badge>
<ResultBadge tone="green">通过</ResultBadge>
```

| Prop | 取值 | 说明 |
| --- | --- | --- |
| `tone` | `brand \| green \| amber \| rose \| slate \| cyan` | 色调 |
| `ResultBadge.tone` | `green \| rose \| amber \| slate` | 结果色调，自带图标 |

### `<Spinner />` / `<Loading />` / `<EmptyState />` / `<Skeleton />`

```tsx
<Loading label="加载中…" />
<EmptyState icon={<Inbox/>} title="暂无数据" description="去创建一条" action={<Button>新建</Button>} />
<Skeleton className="h-4 w-2/3" />
```

- `Loading`：居中旋转加载。
- `EmptyState`：空状态，支持图标/标题/描述/操作。
- `Skeleton`：骨架屏，自带 shimmer 动画。

---

## 业务组件

### `<MainLayout />`

应用外壳，作为受保护路由的 `element`，通过 `<Outlet />` 渲染子路由。

- 顶部 `Navbar`：Logo、桌面端导航、用户下拉菜单、移动端汉堡菜单。
- 主体：`max-w-7xl` 居中容器。
- 底部 `Footer`。
- 内置 `<ToastViewport />`。

无需传参，直接作为路由 `element` 使用。

### `<ProtectedRoute />`

路由守卫。无 token → 跳转 `/login?redirect=<原路径>`；有 token → 调用 `UserAPI.info()` 预取用户信息并写入 store。

```tsx
<Route element={<ProtectedRoute><MainLayout/></ProtectedRoute>}>
  <Route path="/interview" element={<InterviewStartPage/>} />
  ...
</Route>
```

### `<ToastViewport />`

全局通知容器，固定在视口顶部。配合命令式 API 使用：

```ts
import { toast } from "@/stores/toastStore";
toast.success("保存成功");
toast.error("网络异常");
toast.warning("请先登录");
toast.info("已退出");
```

Toast 状态由 `useToastStore` 管理，3.2s 自动消失。

### `<Markdown />`

基于 `react-markdown + remark-gfm` 的受控渲染器，统一样式（标题/列表/代码/表格/引用块）。支持流式追加（配合 `after:content-['▋']` 光标）。

```tsx
<Markdown>{evaluationContent}</Markdown>
```

---

## 页面组件要点

### `InterviewStartPage`（开始面试）

- 表单字段：`job`、`company`、`total_questions`（1-20 步进器）、`pass_threshold`（1-总题数步进器）。
- 4 个预设岗位卡片一键填充。
- 提交后 `navigate("/interview/live", { state: {...config} })`，**不直接调用 API**，由 Chat 页发起流式请求。

### `InterviewChatPage`（面试对话 · 核心）

- 读取 `location.state` 配置；无配置则回退到开始页（防止刷新失效）。
- 挂载时调用 `startInterviewStream`，首个 `session` 事件拿到 `session_id`，`token` 事件实时拼接到 `partial` 渲染。
- 用户发送回答 → `chatInterviewStream` 流式追问；Enter 发送 / Shift+Enter 换行。
- 「中断」按钮：`AbortController.abort()` 终止 fetch，已收到的片段保留为 assistant 消息。
- 顶部徽标：已问 X / 总数、流式状态指示。
- 达到题量后启用「结束并生成评估」→ 跳转评估页。

### `EvaluationPage`（AI 评估）

- 挂载即调用 `evaluateInterviewStream` 流式生成报告。
- `parseEvaluation(content)` 容错解析「总分」「结论」。
- 综合得分环（SVG `strokeDasharray` 过渡动画）。
- 支持下载 `.md` 报告。

### `HistoryListPage` / `HistoryDetailPage`

- 列表用 React Query 缓存 `GET /interview/evaluations`，关键词过滤。
- 列表卡片显示岗位/公司/摘要/相对时间/通过结论/得分，点击进详情，支持删除（二次确认）。
- 详情页展示关键指标卡 + Markdown 正文 + 下载/删除。

### `ProfilePage`

- 编辑用户名/邮箱/手机号，前端校验与后端规则一致（手机号 `^1[3-9]\d{9}$`）。
- 账户状态、注册时间、安全建议。

### `LoginPage` / `RegisterPage`

- 双栏品牌 + 表单布局，`lg` 以下折叠单栏。
- 登录支持「密码 / 验证码」Tab 切换，验证码 60s 倒计时。
- 注册含手机号字段（项目硬约束），密码可显隐切换。

---

## 新增组件建议

1. 原子组件放 `components/ui/`，保持无业务语义、可复用。
2. 页面级组件放 `pages/`，组合原子组件与 API 调用。
3. 跨页共享状态走 Zustand store；服务端数据走 React Query。
4. 流式接口统一用 `lib/sse.ts` 的三个辅助函数，不要在组件内直接 `fetch`。
