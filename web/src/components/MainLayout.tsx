import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LogOut,
  User as UserIcon,
  History,
  Sparkles,
  Menu,
  X,
  MessageSquare,
  ChevronDown,
  Shield,
} from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "@/stores/toastStore";
import { ToastViewport } from "@/components/ToastViewport";
import { cn, relativeTime } from "@/lib/utils";

const nav = [
  { to: "/interview", label: "开始面试", icon: Sparkles },
  { to: "/history", label: "面试记录", icon: History },
  { to: "/profile", label: "个人中心", icon: UserIcon },
];

const adminNav = [
  { to: "/admin/users", label: "用户管理", icon: Shield },
  { to: "/admin/sessions", label: "会话管理", icon: MessageSquare },
  { to: "/admin/banned-words", label: "屏蔽词", icon: Shield },
];

export function MainLayout() {
  return (
    <div className="min-h-screen bg-hero-mesh">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
      <Footer />
      <ToastViewport />
    </div>
  );
}

function Navbar() {
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false); // 移动端菜单
  const [menu, setMenu] = useState(false); // 用户下拉

  const isAdmin = user?.role === "admin";
  const allNav = isAdmin ? [...nav, ...adminNav] : nav;

  function logout() {
    clearAuth();
    toast.info("已退出登录");
    navigate("/login", { replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/interview" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient shadow-md">
            <MessageSquare className="h-5 w-5 text-white" />
          </span>
          <div className="leading-none">
            <p className="text-base font-bold text-slate-900">AI 模拟面试</p>
            <p className="text-[11px] text-slate-400">智能面试官 · 沉浸式练习</p>
          </div>
        </Link>

        {/* 桌面端导航 */}
        <nav className="hidden items-center gap-1 md:flex">
          {allNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* 用户区 */}
        <div className="flex items-center gap-2">
          <div className="relative hidden md:block">
            <button
              onClick={() => setMenu((v) => !v)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm transition hover:bg-slate-50"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-gradient text-xs font-bold text-white">
                {user?.username?.[0]?.toUpperCase() ?? "U"}
              </span>
              <span className="max-w-[7rem] truncate font-medium text-slate-700">
                {user?.username ?? "用户"}
              </span>
              {isAdmin && (
                <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">
                  管理员
                </span>
              )}
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </button>
            {menu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setMenu(false)}
                />
                <div className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg animate-fade-in">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user?.username}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user?.email}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      注册于 {relativeTime(user?.created_at)}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setMenu(false);
                      navigate("/profile");
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <UserIcon className="h-4 w-4" /> 个人中心
                  </button>
                  <button
                    onClick={logout}
                    className="flex w-full items-center gap-2 border-t border-slate-100 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" /> 退出登录
                  </button>
                </div>
              </>
            )}
          </div>

          {/* 移动端汉堡按钮 */}
          <button
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
            onClick={() => setOpen((v) => !v)}
            aria-label="菜单"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* 移动端展开菜单 */}
      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white animate-fade-in">
          <nav className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3">
            {allNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium",
                    isActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-slate-700 hover:bg-slate-50"
                  )
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
            <div className="my-2 h-px bg-slate-100" />
            <button
              onClick={logout}
              className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" /> 退出登录
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="mx-auto max-w-7xl px-4 pt-8 text-center text-xs text-slate-400 sm:px-6 lg:px-8">
      <p>
        AI 模拟面试智能体 · 基于 React + FastAPI 构建 · 数据本地存储于服务端
      </p>
    </footer>
  );
}
