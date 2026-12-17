# 接口调用说明

本文档列出前端调用的全部后端接口、对应代码位置、请求/响应结构与鉴权要求。

## 通用约定

| 项 | 值 |
| --- | --- |
| 基址 | 开发：`/api`（Vite 代理转发到 `http://127.0.0.1:8000`，去掉 `/api` 前缀）<br>生产：`VITE_API_BASE_URL` 或同源 `/api` + Nginx 反代 |
| 数据格式 | `application/json`（上传为 `multipart/form-data`） |
| 鉴权 | `Authorization: Bearer <access_token>`，由 Axios 请求拦截器自动注入 |
| 错误格式 | `{ "detail": "string" \| [{msg}] }`，由响应拦截器归一化为 `{ detail, status }` |
| 401 处理 | 自动清除登录态并跳转 `/login?redirect=<原路径>` |
| 流式端点 | `text/event-stream`，每帧 `data: <json>`，用 `lib/sse.ts` 的 fetch+ReadableStream 读取 |

## 鉴权机制

- 登录成功返回 `{ access_token, refresh_token, token_type }`。
- `access_token` 存入 `useAuthStore`（`zustand/persist`，localStorage key: `interview-auth`）。
- `refresh_token` 暂存但当前后端未提供刷新接口，token 过期后需重新登录。
- 所有受保护接口由 `core/security.get_current_user` 校验 `Bearer` Token。

---

## 1. 用户模块

### 1.1 注册  `POST /user/register`

**前端**：`UserAPI.register` → `LoginPage` / `RegisterPage`
**鉴权**：无
**请求体**（`UserCreate`）：

```json
{
  "username": "zhangsan",
  "password": "12345678",
  "email": "name@example.com",
  "phone": "13800138000"
}
```

校验：用户名 2-20；密码 8-20；邮箱正则；手机号 `^1[3-9]\d{9}$`（**项目硬约束**）。

**响应**（`UserCreateResponse`）：

```json
{
  "id": 1,
  "username": "zhangsan",
  "email": "name@example.com",
  "phone": "13800138000",
  "created_at": "2026-08-19T12:00:00",
  "updated_at": "2026-08-19T12:00:00",
  "is_active": true
}
```

### 1.2 发送验证码  `POST /user/send_code`

**前端**：`UserAPI.sendCode` → `LoginPage`（验证码 Tab）
**鉴权**：无
**请求体**（`SendCodeRequest`）：

```json
{ "username": "zhangsan", "method": "sms" }   // 或 "email"
```

**响应**（`MessageResponse`）：`{ "message": "验证码已发送" }`

> 注意：后端短信接收手机号取自注册时填写的 `phone`，故注册必须含手机号。

### 1.3 验证码登录  `POST /user/login_with_code`

**前端**：`UserAPI.loginWithCode`
**请求体**（`CodeLoginRequest`）：

```json
{ "username": "zhangsan", "password": "12345678", "code": "123456" }
```

**响应**：见 1.5 `LoginResponse`。

### 1.4 密码登录  `POST /user/login`

**前端**：`UserAPI.login`
**请求体**（`UserLogin`）：

```json
{ "username": "zhangsan", "password": "12345678" }
```

### 1.5 登录响应  `LoginResponse`

```json
{ "access_token": "eyJ...", "refresh_token": "eyJ...", "token_type": "bearer" }
```

### 1.6 获取当前用户  `GET /user/info`

**前端**：`UserAPI.info` → `ProtectedRoute` 启动预取 / `ProfilePage`
**鉴权**：✅ Bearer
**响应**：`UserCreateResponse`（见 1.1）

### 1.7 用户 CRUD  `GET|PUT|DELETE /users/{id}`、`GET /users`

**前端**：`UserAPI.getById / list / update / remove` → `ProfilePage`（update）
**鉴权**：接口本身未在 controller 显式加 `Depends(get_current_user)`，但前端在登录态下调用。

- `PUT /users/{id}` 请求体（`UserUpdate`，字段可选）：

```json
{ "username": "新用户名", "email": "new@example.com", "phone": "13900139000", "is_active": true }
```

- `DELETE /users/{id}` 响应 `{ "message": "..." }`

---

## 2. 面试模块（核心 · SSE 流式 + REST）

### 2.1 开始面试（流式）  `POST /interview/start`

**前端**：`startInterviewStream`（`lib/sse.ts`）→ `InterviewChatPage`
**鉴权**：接口未显式要求 Bearer，但 `authedFetchConfig` 仍会注入（如后端加守卫自动兼容）。
**请求体**（`StartInterviewRequest`）：

```json
{
  "job": "Python 后端工程师",
  "company": "字节跳动",
  "total_questions": 5,
  "pass_threshold": 3
}
```

**SSE 事件序列**（每帧 `data: <json>`）：

```jsonc
{ "type": "session", "session_id": "6e2dc053-..." }   // 第一帧
{ "type": "token", "token": "你好" }                  // 开场白逐 token
{ "type": "token", "token": "，欢迎" }
...
{ "type": "done" }                                    // 结束帧
{ "type": "error", "message": "..." }                 // 异常帧
```

> 后端 `start_session` 会把开场白追加到 session.messages 并持久化。

### 2.2 面试对话（流式）  `POST /interview/chat/{session_id}`

**前端**：`chatInterviewStream` → `InterviewChatPage`
**请求体**（`ChatRequest`）：`{ "user_message": "我的回答…" }`
**SSE 事件**：`token` * N → `done`（同 2.1，无 `session` 帧）。

### 2.3 生成评估（流式）  `POST /interview/evaluate/{session_id}`

**前端**：`evaluateInterviewStream` → `EvaluationPage`
**请求体**：`{}`（空 JSON，后端用 path 的 session_id）
**SSE 事件**：`token` * N → `done`。后端同时把评估写入 `storage/evaluations/*.json` 并建立 `_link_{session_id}.json` 映射。

### 2.4 按会话获取评估  `GET /interview/evaluation/{session_id}`

**前端**：`InterviewAPI.getEvaluation` → `HistoryDetailPage`（React Query key: `["evaluation", sessionId]`）
**响应**（`EvaluationInfo`）：

```json
{
  "evaluation_id": "...",
  "session_id": "6e2dc053-...",
  "content": "1.逐题评估\n第一题:...",
  "job": "英语老师",
  "company": "成都艾尚...",
  "total_questions": 5,
  "pass_threshold": 3,
  "question_count": 5,
  "create_time": "2026-08-19 12:42:35"
}
```

### 2.5 评估列表  `GET /interview/evaluations`

**前端**：`InterviewAPI.listEvaluations` → `HistoryListPage`（React Query key: `["evaluations"]`，删除后 `invalidateQueries`）
**响应**（`EvaluationListResponse`）：

```json
{ "total": 1, "items": [ /* EvaluationInfo[] */ ] }
```

### 2.6 删除评估  `DELETE /interview/evaluation/{session_id}`

**前端**：`InterviewAPI.deleteEvaluation`
**响应**：`{ "message": "评估已删除", "session_id": "..." }`

---

## 3. 岗位采集模块（已封装，UI 暂未接入）

| 接口 | 方法 | 说明 |
| --- | --- | --- |
| `/job/create_task` | POST | 创建采集任务，请求体 `JobSchema`（task_name/keyword/city/page_index/page_size） |
| `/job/status/{task_id}` | GET | 查任务状态，响应 `JobTaskStatus` |
| `/job/jobs/{task_id}` | GET | 取任务岗位列表，响应 `TaskJobs` |
| `/job/ingest_jobs` | POST | 入库岗位，请求体 `{ job_ids: number[] }` |

**前端封装**：`JobAPI`（`lib/api.ts`），可直接在后续页面接入。

---

## 4. RAG 模块（已封装，UI 暂未接入）

| 接口 | 方法 | 说明 |
| --- | --- | --- |
| `/rag/ask` | POST | 提问，请求体 `AskRequest`（question/k/retriever），响应 `AskResponse` |
| `/rag/upload` | POST | 上传文档（multipart），响应 `IngestResponse` |

**前端封装**：`RagAPI`（`lib/api.ts`），可直接在后续页面接入。

---

## 流式接口前端实现要点

`lib/sse.ts` 通过 `fetch` + `ReadableStream.getReader()` 手动解析 `text/event-stream`，原因：

1. 原生 `EventSource` 只支持 GET，而面试接口是 POST。
2. 需要自定义请求头（`Authorization`、`Content-Type`）。
3. 支持通过 `AbortController` 中断流式（「中断」按钮）。

解析逻辑：按 `\n\n` 分帧 → 取 `data:` 行 → JSON.parse → 路由到 `onEvent` 回调。

```ts
// 使用示例
await startInterviewStream(
  { job, company, total_questions, pass_threshold },
  (evt) => {
    if (evt.type === "session") setSessionId(evt.session_id);
    else if (evt.type === "token") setPartial((p) => p + evt.token);
    else if (evt.type === "error") toast.error(evt.message);
  },
  abortController.signal
);
```

## 错误处理一览

| 场景 | 处理 |
| --- | --- |
| 网络异常 / 超时 | Axios 拦截器归一化为 `{ detail: "网络异常…", status: 0 }` |
| 422 参数校验 | 提取 `detail[].msg` 拼接展示 |
| 401 未授权 | 清除登录态 + 跳登录页（带 redirect） |
| 404 资源不存在 | `EvaluationPage` / `HistoryDetailPage` 渲染 EmptyState |
| SSE `error` 帧 | `toast.error` 提示并标记异常状态 |

## 联调核对清单

- [ ] 注册请求体包含 `phone` 字段（11 位）
- [ ] 登录后 `Authorization: Bearer` 自动注入
- [ ] 面试开始 → 对话 → 评估 的 session_id 全链路一致
- [ ] 历史列表 / 详情的 React Query key 与删除后的失效联动
- [ ] SSE 在 Nginx 下关闭 `proxy_buffering` 否则会一次性返回
