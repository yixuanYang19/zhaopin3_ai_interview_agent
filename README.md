# zhaopin3 · AI 模拟面试系统 —— 完整运行流程

> 运行环境：Windows 11 + 本机 MySQL + Milvus Lite
> 状态：（后端 8000 / 前端 5173 / MySQL 3306 全部在线）

---

## 1. 这个系统是什么

一套「岗位驱动 + 大模型追问」的 AI 模拟面试系统：

1. 用户选好**目标岗位、目标企业、题目数量、通过线**，进入面试房间；
2. 大模型按岗位生成开场白和第一问，之后**根据用户回答继续追问**（流式输出，边说边显示）；
3. 答完点击「生成评估报告」，输出逐题打分 + 简评 + 是否通过的 Markdown 报告；
4. 历史记录、管理端（用户管理、屏蔽词、会话审计）可回看；
5. 另有 RAG 知识库：上传岗位资料 → 切分 → 向量化 → 混合检索 → 带引用地回答。

**技术栈**

| 层 | 选型 |
| --- | --- |
| 后端 | FastAPI + Uvicorn + SQLAlchemy 1.4 + Pydantic v2 + SSE（sse-starlette） |
| 数据库 | MySQL 8.0（用户/岗位/任务/屏蔽词/刷新令牌） |
| 大模型 | OpenAI 兼容接口（阿里云 MaaS，模型 `qwen4-35b-a3b`） |
| 向量库 | Milvus Lite（本地文件 `storage/milvus_lite.db`，无需 Docker） |
| 检索 | 向量检索 + BM25 混合召回 + Rerank（失败自动降级） |
| 前端 | React 18 + Vite 5 + TypeScript + Tailwind + Zustand + react-markdown |

---

## 2. 目录结构（关键部分）

```
zhaopin3/
├─ .env                     # 全部密钥与模型配置（已按本机改写）
├─ .env.example             # 配置模板
├─ pyproject.toml            # Python 依赖（uv 管理，国内镜像）
├─ start_backend.bat         # 后端一键启动（uvicorn :8000，--reload）
├─ start_frontend.bat        # 前端一键启动（vite :5173）
├─ src/
│  ├─ main.py                # 真正的 FastAPI 入口（注册 8 个路由模块）
│  ├─ core/config.py         # 配置读取（.env → Settings）
│  ├─ core/security.py       # JWT / 密码哈希
│  ├─ controller/            # user / job / interview / rag / banned_word / admin
│  ├─ service/  dao/  models/  schema/     # 分层：服务 / 数据访问 / ORM 模型 / 校验模型
│  ├─ database/              # session.py 建连、migration.py 自动迁移
│  ├─ interview/             # chain.py 面试链、prompts.py 提示词、session.py 会话落盘
│  ├─ milvus/                # ingestion（加载/切分/向量化）、retrieval（混合检索/重排）、generation
│  └─ utils/                 # 爬虫、邮件、短信、线程池任务、验证码存储
├─ web/                      # 前端（vite.config.ts 把 /api 代理到 8000 并去掉前缀）
├─ data/                     # 上传的原始文档
├─ storage/                  # milvus_lite.db、sessions/、evaluations/、bm25_docs1.pkl、uploads/
└─ logs/                     # backend.out.log / backend.err.log / frontend.out.log / full_run.log
```

---

## 3. 环境要求

| 项 | 版本 / 端口 | 说明 |
| --- | --- | --- |
| Python | 3.11.9（.venv） | `pyproject.toml` 要求 >=3.11 |
| Node.js | v22.23.2 | 前端构建 |
| MySQL | 8.0，**3306** | 库名 `zhao_pin3_db` |
| 后端 | **8000** | uvicorn，必带 `PYTHONPATH=src` |
| 前端 | **5173** | Vite dev server，`/api` 反代到 8000 |
| 向量库 | 文件态 | `storage/milvus_lite.db`，集合 `zhao_pin34` |

---

## 4. 从零跑通：七步

### 第 1 步 · 装 Python 依赖

```powershell
cd D:\2026AIGC\summer_2026\interview_agent\zhaopin3
uv sync                      # 或 uv pip install -e .
uv pip install milvus-lite   # 向量库本地实现，本次装在 .venv 内
```

> 也可直接双击 `start_backend.bat`，脚本会自动用 `.venv\Scripts\python.exe` 起服务。

### 第 2 步 · 配置 `.env`

核心项（本次实测可用值）：

| 配置项 | 值 | 备注 |
| --- | --- | --- |
| `CHAT_MODEL` | `qwen4-35b-a3b` | 原 `qwen3.7-plus` 已 403 欠费 |
| `CHAT_BASE_URL` / `CHAT_API_KEY` | MaaS 兼容端点 | 与 embedding 共用同一 key |
| `EMBEDDING_MODEL` | `text-embedding-v3` | 硅基流动 bge-m3 已 402 余额不足 |
| `EMBEDDING_BASE_URL` / `EMBEDDING_API_KEY` | 同 CHAT | 同端点换 `/embeddings` |
| `MYSQL_HOST` / `PORT` / `USER` / `PASSWORD` / `DB` | 127.0.0.1 / **3306** / root / … / `zhao_pin3_db` | 原配置写的是 3307，本机没有 |
| `VECTOR_STORE_URI` | `./storage/milvus_lite.db` | **不能用 `MILVUS_URI` 这个名字**，见第 8 节 |
| `MILVUS_COLLECTION` | `zhao_pin34` | 集合名 |
| `BM25_CACHE_PATH` | `./storage/bm25_docs1.pkl` | BM25 缓存 |
| `UPLOAD_PATH` | `./data` | 上传目录 |

> 改配置前务必备份：`.env.env.bak.20261217` 就是原始版本的备份。

### 第 3 步 · 建库

```sql
CREATE DATABASE IF NOT EXISTS zhao_pin3_db DEFAULT CHARSET utf8mb4;
```

表不用手工建：后端启动时 `Base.metadata.create_all` + `run_migrations()` 会自动建出 5 张表
（`user`、`job`、`task`、`banned_word`、`refresh_tokens`），并把**第一个注册用户自动提升为 admin**。

### 第 4 步 · 起后端（8000）

```powershell
cd D:\2026AIGC\summer_2026\interview_agent\zhaopin3
$env:PYTHONPATH="$PWD\src"
.\.venv\Scripts\python.exe -m uvicorn src.main:app --host 127.0.0.1 --port 8000
```

后台静默方式（推荐演示时用，不弹黑窗）：

```powershell
Start-Process .\.venv\Scripts\python.exe -ArgumentList '-m','uvicorn','src.main:app','--host','127.0.0.1','--port','8000' `
  -WorkingDirectory 'D:\2026AIGC\summer_2026\interview_agent\zhaopin3' `
  -RedirectStandardOutput 'logs\backend.out.log' -RedirectStandardError 'logs\backend.err.log' `
  -WindowStyle Hidden -Environment @{PYTHONPATH='D:\2026AIGC\summer_2026\interview_agent\zhaopin3\src'}
```

启动成功标志（`logs\backend.err.log`）：

```
INFO:     Started server process [25456]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8000
```

### 第 5 步 · 起前端（5173）

```powershell
cd D:\2026AIGC\summer_2026\interview_agent\zhaopin3\web
npm run dev
```

`web` 下不需要额外 `.env`；`vite.config.ts` 已把 `/api` 代理到 `http://127.0.0.1:8000` 并去掉 `/api` 前缀。

### 第 6 步 · 健康检查（3 个 200 才算通）

```powershell
Invoke-WebRequest http://127.0.0.1:8000/openapi.json -UseBasicParsing | % StatusCode   # 200
Invoke-WebRequest http://127.0.0.1:5173 -UseBasicParsing | % StatusCode                # 200
Invoke-WebRequest http://127.0.0.1:5173/api/openapi.json -UseBasicParsing | % StatusCode # 200（验证代理）
```

接口文档：<http://127.0.0.1:8000/docs>（Swagger）、`/redoc`。

### 第 7 步 · 打开系统

浏览器访问 <http://127.0.0.1:5173> → 注册（首个账号自动成为 admin）→ 登录 → 开始面试。

> 注册时邮箱本地部分**不能带点**：`demo.yang@test.com` 会 422，要用 `demoyang@test.com`（正则限制）。

---

## 5. 六段功能链路（现场演示顺序）

| 段 | 操作 | 实测结果 |
| --- | --- | --- |
| 1 登录 | 注册 → 登录 | HTTP 200，JWT 长度 159，用户 `demo_yang`（role=admin） |
| 2 开始面试 | 岗位「Python 后端开发」/ 企业「演示科技」/ 3 题 / 通过线 2 | SSE 先回 `session` 事件再流 token，**首问约 5 秒**出完整开场白 + 第一问 |
| 3 多轮追问 | 连续作答两轮 | 每轮 **4.6–5.7 秒**；AI 能抓住回答漏洞追问（如指出「pool_pre_ping 对连接池打满帮助有限」） |
| 4 生成评估 | 点「生成评估报告」 | SSE 流式，**约 26 秒**产出 **2470 字** Markdown 报告（逐题评估 + 简评 + 通过判定） |
| 5 历史 / 管理端 | 评估列表、会话列表、用户统计 | `evaluations total=9`、`admin/sessions total=11`、`users/stats/overview {total:1, admin:1, active:1}` |
| 6 RAG 知识库 | 上传 `python_backend.txt` → 提问「Redis 缓存穿透怎么处理？」 | 上传 `{documents:1, chunks:1}`；提问 200，模型基于片段**正确拒答**并列出 sources |

完整运行记录见 `logs\full_run.log`（含首问、两轮追问原文、评估报告前 500 字、RAG 回答与来源）。

---

## 6. 接口清单（30 个）

| 模块 | 端点 |
| --- | --- |
| 用户 | `POST /user/register`、`POST /user/login`、`POST /user/send_code`、`POST /user/login_with_code`、`GET /user/info` |
| 用户管理 | `GET/POST /users`、`GET/PUT/DELETE /users/{user_id}`、`GET /users/stats/overview` |
| 岗位爬取 | `POST /job/create_task`、`POST /job/ingest_jobs`、`GET /job/status/{task_id}`、`GET /job/jobs/{task_id}` |
| 面试 | `POST /interview/start`、`POST /interview/chat/{session_id}`、`POST /interview/evaluate/{session_id}`、`GET /interview/evaluation/{session_id}`、`GET /interview/evaluations`、`DELETE /interview/evaluation/{session_id}` |
| RAG | `POST /rag/upload`、`POST /rag/ask` |
| 屏蔽词 | `GET/POST /banned_words`、`PUT/DELETE /banned_words/{id}` |
| 管理端 | `GET /admin/sessions`、`GET/DELETE /admin/sessions/{session_id}` |

> `/interview/chat/*` 与 `/interview/evaluate/*` 都是 **SSE 流式响应**，不是普通 JSON，客户端要按事件流解析。

---

## 7. 数据落在哪

| 数据 | 存储位置 |
| --- | --- |
| 用户 / 岗位 / 任务 / 屏蔽词 / 刷新令牌 | MySQL `zhao_pin3_db`（5 张表） |
| 面试会话（逐轮对话） | `storage/sessions/*.json`（现有 11 个） |
| 评估报告 | `storage/evaluations/*.json`（现有 15 份） |
| 向量 | `storage/milvus_lite.db`，集合 `zhao_pin34` |
| BM25 索引缓存 | `storage/bm25_docs1.pkl` |
| 上传原文 | `data/`、`storage/uploads/` |

> 注意：历史列表/评估列表读的是 `storage/` 下的 JSON 文件，**不是 MySQL**。换机器只带数据库会看到"历史为空"。

---

## 8. 这次踩过的坑（照抄即可避开）

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| `ConnectionConfigException: Illegal uri: [./storage/milvus_lite.db]`，`import pymilvus` 就崩 | pymilvus 自带 `load_dotenv()`，会抢读 `MILVUS_URI` 当远程地址 | `.env` 键名改 `VECTOR_STORE_URI`，并在 `src/core/config.py` 把该字段 alias 改成 `VECTOR_STORE_URI`（Python 侧属性名不变） |
| 对话接口 403 `insufficient_quota` | 原 `qwen3.7-plus` 免费额度耗尽 | 换 `qwen4-35b-a3b`（另可用 `glm-5.4`、`deepseek-v4.1-flash-1214`） |
| embedding 402 余额不足 | 硅基流动 key 欠费 | 改用同一 MaaS 的 `text-embedding-v3`，复用 CHAT 的 key |
| `/rerank` 404 | 该 MaaS 不提供 rerank | 代码已 try/except 降级为 `docs[:top_n]`，不阻塞主流程 |
| 3307 连不上 | `.env` 写 3307，本机 MySQL 在 3306 | 改 `MYSQL_PORT=3306` |
| Docker 起不了 Milvus | Docker 引擎持续 500（`com.docker.service` 已停） | 放弃 Docker，改 Milvus Lite 文件库 |
| 评估接口报 JSON 解析错 | `evaluate/{id}` 是 SSE 流 | 按 SSE 逐行收 `data:` |
| 注册 422 | 邮箱正则不允许本地部分带点 | 用 `demoyang@test.com` 这类账号 |

---

## 9. 现场演示脚本（约 5 分钟）

1. **30 秒讲定位**：不是"题库 + 固定答案"，而是大模型读岗位 → 现场出题 → 听你答 → 追着漏洞问 → 出报告。
2. **登录注册**（30 秒）：注册即 admin，展示 JWT 鉴权生效。
3. **开面试**（1 分钟）：填岗位「Python 后端开发」，题目 3 道、通过线 2；讲解 SSSE 流式，首问 5 秒内出现。
4. **答两轮**（2 分钟）：第一轮正常答，第二轮故意说一个不严谨的说法（如"pool_pre_ping 解决连接池打满"），让 AI 当场指出来 —— 这是最能体现"会追问"的一幕。
5. **出报告**（1 分钟）：26 秒生成 2470 字报告，滚动展示逐题评估与通过判定。
6. **RAG**（30 秒）：上传一份岗位/技术资料，提一个资料里没有的问题，展示"资料不足无法回答 + 列出来源"的抗幻觉能力。
7. **收尾**：打开 `logs\full_run.log` 或管理端会话列表，证明每一步都有落盘记录。

**答辩可强调的三个技术点**：① 面试状态机 + 流式输出（SSE）；② 混合检索（向量 + BM25 + Rerank 降级）；③ 分层架构（controller/service/dao/model/schema）与自动迁移。

---

## 10. 已知限制

- 评估报告耗时 20–30 秒，属正常（长文生成），演示前提前说明，避免以为卡死。
- rerank 目前是降级状态，检索精度弱于完整三段式。
- 会话与评估是文件态存储，不支持并发写锁与大数量分页。
- 岗位爬虫依赖外部站点结构，站点改版会失效。