# AI 模拟面试 · 前端应用

> 面试智能体项目的配套前端，基于 **React 18 + TypeScript + Vite + Tailwind CSS** 构建，与 FastAPI 后端接口完全适配。

![tech](https://img.shields.io/badge/React-18-blue) ![tech](https://img.shields.io/badge/TypeScript-5-blue) ![tech](https://img.shields.io/badge/Vite-5-purple) ![tech](https://img.shields.io/badge/Tailwind-3-cyan)

## ✨ 功能模块

| 模块 | 路由 | 说明 |
| --- | --- | --- |
| 用户登录 | `/login` | 密码登录 + 验证码登录（邮箱/短信），含 60s 倒计时 |
| 用户注册 | `/register` | 用户名/密码/邮箱/**11 位手机号**，前端校验与后端规则一致 |
| 开始面试 | `/interview` | 岗位/公司/题量/通过阈值配置，预设岗位一键填充 |
| 面试对话 | `/interview/live` | **SSE 流式** 1v1 对话，逐题追问、实时打字效果、可中断 |
| AI 评估 | `/interview/:sessionId/evaluation` | **流式生成** 评估报告，综合得分环 + 通过结论 |
| 历史记录 | `/history` | 评估列表，支持关键词搜索、卡片预览、删除 |
| 记录详情 | `/history/:sessionId` | 报告正文 + 关键指标 + 下载 Markdown |
| 个人中心 | `/profile` | 资料编辑、账户状态、时间线、登出 |

## 🧱 技术栈与工程特性

- **框架**：React 18 + TypeScript 5（严格模式）
- **构建**：Vite 5（开发代理转发 `/api` → 后端 `:8000`，SSE 长连接友好）
- **样式**：Tailwind CSS 3 + 自定义品牌渐变体系，响应式断点覆盖移动/平板/桌面
- **路由**：React Router v6（嵌套路由 + 路由守卫）
- **状态管理**：Zustand（带 `persist` 中间件持久化登录态）
- **数据缓存**：TanStack React Query v5（评估列表/详情自动缓存与失效）
- **HTTP**：Axios + 请求/响应拦截器（自动注入 Bearer Token、401 自动登出、统一错误提取）
- **流式**：基于 `fetch + ReadableStream` 自研 SSE 解析器，支持 POST 流式端点
- **图标**：lucide-react；**Markdown**：react-markdown + remark-gfm

## 🚀 快速开始

### 1. 环境要求

- Node.js ≥ 18（推荐 20+）
- 后端服务运行在 `http://127.0.0.1:8000`（项目根 `src/main.py`）

### 2. 安装与启动

```bash
cd web
npm install          # 或 pnpm install / yarn
cp .env.example .env.local   # 按需修改后端地址
npm run dev         # 默认 http://localhost:5173
```

打开浏览器访问 http://localhost:5173 ，未登录会自动跳转到 `/login`。

### 3. 生产构建

```bash
npm run build       # 产物输出到 web/dist
npm run preview     # 本地预览生产包
```

## 🔌 与后端联调

开发环境通过 Vite 代理转发，无需处理跨域：

```
浏览器  http://localhost:5173/api/user/login
   ↓ vite proxy (rewrite 去掉 /api)
后端    http://127.0.0.1:8000/user/login
```

如后端不在本机，修改 `.env.local`：

```bash
VITE_API_TARGET=http://你的后端地址:8000
```

> 后端 `main.py` 已配置 `CORSMiddleware(allow_origins=["*"])`，生产直连也安全。

## 📁 目录结构

```
web/
├── public/               静态资源（favicon）
├── src/
│   ├── main.tsx          应用入口（QueryClientProvider + BrowserRouter）
│   ├── App.tsx           路由表
│   ├── index.css         Tailwind + 全局样式 + Markdown 主题
│   ├── types/api.ts      与后端 schema 一一对应的 TS 类型
│   ├── lib/
│   │   ├── api.ts        Axios 实例 + 拦截器 + API 模块
│   │   ├── sse.ts        SSE 流式读取器（fetch + ReadableStream）
│   │   └── utils.ts      工具函数（cn/日期/评估解析）
│   ├── stores/
│   │   ├── authStore.ts  鉴权状态（persist）
│   │   └── toastStore.ts 全局 Toast
│   ├── components/
│   │   ├── MainLayout.tsx      顶部导航 + 主体 + 页脚
│   │   ├── ProtectedRoute.tsx  路由守卫 + 用户信息预取
│   │   ├── ToastViewport.tsx   Toast 渲染容器
│   │   ├── Markdown.tsx        富文本渲染
│   │   └── ui/                 Button/Input/Card/Badge/Feedback 基础组件
│   └── pages/             8 个页面组件
├── docs/
│   ├── COMPONENTS.md     组件文档
│   └── API.md            接口调用说明
├── tailwind.config.js
├── vite.config.ts
└── package.json
```

## 📚 文档

- 组件文档：[docs/COMPONENTS.md](docs/COMPONENTS.md)
- 接口调用说明：[docs/API.md](docs/API.md)
- 部署指南：见下方 [部署指南](#-部署指南)

## 📦 部署指南

### 方式 A：Nginx + 静态托管（推荐生产）

1. 构建：`npm run build`，产物在 `web/dist`。
2. 将 `dist` 上传到服务器，例如 `/var/www/interview-web`。
3. Nginx 配置（关键：`/api/` 反代到后端，重写去掉前缀）：

```nginx
server {
    listen 80;
    server_name interview.example.com;
    root /var/www/interview-web;
    index index.html;

    # SPA history 路由回退
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API 反代到 FastAPI
    location /api/ {
        proxy_pass http://127.0.0.1:8000/;   # 末尾 / 会去掉 /api 前缀
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        # SSE 必需：禁用缓冲、延长超时
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
    }

    # 静态资源长缓存
    location ~* \.(js|css|png|svg|woff2?)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

4. 构建时可通过环境变量指定运行时 API 基址（不走代理时）：

```bash
VITE_API_BASE_URL=https://api.example.com npm run build
```

### 方式 B：Docker

在 `web/` 下新增 `Dockerfile`：

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

`nginx.conf` 参考方式 A 的 server 配置（去掉外层 `server{}` 包裹即可）。

```bash
docker build -t interview-web .
docker run -d -p 8080:80 interview-web
```

### 方式 C：Vercel / Netlify 等托管平台

- 构建命令 `npm run build`，输出目录 `dist`。
- SPA 需配置 fallback：Vercel 自动识别 Vite；Netlify 在 `public/_redirects` 写 `/* /index.html 200`。
- API 通过平台 Rewrite 转发到后端，或直接用 `VITE_API_BASE_URL` 指向后端域名（需后端开启 CORS）。

## 🛠️ 开发命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动开发服务器（HMR） |
| `npm run build` | 类型检查 + 生产构建 |
| `npm run preview` | 预览生产构建 |
| `npm run lint` | TypeScript 类型检查（`tsc --noEmit`） |

## 🎨 设计要点

- 品牌渐变 `bg-brand-gradient`（靛蓝→紫→青）贯穿主操作、头像、Hero。
- 视觉层次：卡片阴影 + 毛玻璃导航 + 渐变光斑 Hero。
- 动效：`fade-in` / `slide-up` 进入动画、流式打字光标、得分环过渡。
- 响应式：`md` 断点切换桌面导航 ↔ 移动端汉堡菜单；登录/注册双栏在 `lg` 以下折叠为单栏。

## 📄 License

MIT
