import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Mail,
  Smartphone,
  User as UserIcon,
  Lock,
  KeyRound,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { UserAPI } from "@/lib/api";
import type { ApiError } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "@/stores/toastStore";
import { ToastViewport } from "@/components/ToastViewport";
import { ParticleBackground } from "@/components/ParticleBackground";

type Mode = "password" | "code";

export function LoginPage() {
  const [mode, setMode] = useState<Mode>("password");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const navigate = useNavigate();
  const [params] = useSearchParams();
  const setAuth = useAuthStore((s) => s.setAuth);

  useEffect(() => {
    if (!countdown) return;
    const t = window.setInterval(() => {
      setCountdown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [countdown]);

  function redirectAfter() {
    const r = params.get("redirect");
    navigate(r ? decodeURIComponent(r) : "/interview", { replace: true });
  }

  async function sendCode() {
    if (!username) {
      toast.warning("请先输入用户名");
      return;
    }
    if (countdown > 0) return;
    setSending(true);
    try {
      const res = await UserAPI.sendCode({ username, method: "email" });
      toast.success(res.message || "验证码已发送至邮箱，请查收");
      setCountdown(60);
    } catch (e) {
      const err = e as ApiError;
      toast.error(err.detail || "验证码发送失败");
    } finally {
      setSending(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "password") {
        const tokens = await UserAPI.login({ username, password });
        setAuth(tokens);
        toast.success("登录成功，欢迎回来！");
        redirectAfter();
      } else {
        if (!code) {
          toast.warning("请输入验证码");
          setLoading(false);
          return;
        }
        const tokens = await UserAPI.loginWithCode({ username, code });
        setAuth(tokens);
        toast.success("登录成功，欢迎回来！");
        redirectAfter();
      }
    } catch (e) {
      const err = e as ApiError;
      toast.error(err.detail || "登录失败，请检查账号密码");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen lg:grid lg:grid-cols-2">
      {/* 左侧品牌区 + 粒子动效 */}
      <aside className="relative hidden overflow-hidden bg-brand-gradient text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <ParticleBackground />
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute -right-10 bottom-10 h-80 w-80 rounded-full bg-cyan-300/30 blur-3xl" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <span className="text-xl font-bold">AI 模拟面试</span>
          </div>
        </div>
        <div className="relative z-10 space-y-6">
          <h1 className="text-4xl font-extrabold leading-tight">
            让 AI 成为
            <br />
            你的私人面试官
          </h1>
          <p className="max-w-md text-white/80">
            沉浸式 1v1 面试对话，岗位匹配、流式问答、智能评分复盘。
            随时随地，开启一场真实感的模拟面试。
          </p>
          <ul className="space-y-2 text-sm text-white/90">
            <li className="flex items-center gap-2">
              <ArrowRight className="h-4 w-4" /> 基于岗位 RAG 检索，问题贴合实战
            </li>
            <li className="flex items-center gap-2">
              <ArrowRight className="h-4 w-4" /> 流式对话，自然追问，逐题评估
            </li>
            <li className="flex items-center gap-2">
              <ArrowRight className="h-4 w-4" /> 历史报告沉淀，复盘持续提升
            </li>
          </ul>
        </div>
        <p className="relative z-10 text-xs text-white/60">
          © {new Date().getFullYear()} AI Interview Agent
        </p>
      </aside>

      {/* 右侧登录卡片 */}
      <div className="flex min-h-screen items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg">
          <div className="mb-8 text-center lg:hidden">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-gradient shadow-lg">
              <ShieldCheck className="h-7 w-7 text-white" />
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">AI 模拟面试</h1>
          </div>

          <div className="card p-10 animate-slide-up">
            <h2 className="text-2xl font-bold text-slate-900">欢迎回来</h2>
            <p className="mt-1 text-sm text-slate-500">登录账号开始今日的练习</p>

            {/* 切换 tab */}
            <div className="mt-6 inline-flex w-full rounded-xl bg-slate-100 p-1">
              {(["password", "code"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    mode === m
                      ? "bg-white text-brand-700 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {m === "password" ? (
                    <>
                      <Lock className="h-4 w-4" /> 密码登录
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" /> 验证码登录
                    </>
                  )}
                </button>
              ))}
            </div>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <Input
                label="用户名"
                name="username"
                placeholder="请输入用户名"
                leading={<UserIcon className="h-4 w-4" />}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />

              {mode === "password" ? (
                <Input
                  label="密码"
                  name="password"
                  type={showPwd ? "text" : "password"}
                  placeholder="请输入密码"
                  leading={<Lock className="h-4 w-4" />}
                  trailing={
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600"
                      aria-label={showPwd ? "隐藏密码" : "显示密码"}
                    >
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              ) : (
                <Input
                  label="邮箱验证码"
                  name="code"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6 位验证码"
                  leading={<KeyRound className="h-4 w-4" />}
                  trailing={
                    <Button
                      type="button"
                      size="sm"
                      variant="subtle"
                      loading={sending}
                      disabled={countdown > 0}
                      onClick={sendCode}
                    >
                      {countdown > 0 ? `${countdown}s 后重发` : "发送验证码"}
                    </Button>
                  }
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                />
              )}

              <p className="text-xs text-slate-400">
                {mode === "code"
                  ? "验证码将发送至账号绑定的邮箱"
                  : "若账号未激活，请使用验证码登录。"}
              </p>

              <Button type="submit" block size="lg" loading={loading}>
                登录
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              还没有账号？
              <Link
                to="/register"
                className="ml-1 font-semibold text-brand-600 hover:text-brand-700"
              >
                立即注册
              </Link>
            </p>
          </div>

          <div className="mt-4 flex items-center justify-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Mail className="h-3.5 w-3.5" /> 邮箱验证
            </span>
            <span className="inline-flex items-center gap-1">
              <Smartphone className="h-3.5 w-3.5" /> 短信验证
            </span>
          </div>
        </div>
      </div>
      <ToastViewport />
    </div>
  );
}
