import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User as UserIcon,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  Check,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { UserAPI } from "@/lib/api";
import type { ApiError } from "@/lib/api";
import { toast } from "@/stores/toastStore";
import { ToastViewport } from "@/components/ToastViewport";
import { ParticleBackground } from "@/components/ParticleBackground";

interface FormState {
  username: string;
  password: string;
  confirm: string;
  email: string;
}

const initial: FormState = {
  username: "",
  password: "",
  confirm: "",
  email: "",
};

export function RegisterPage() {
  const [form, setForm] = useState<FormState>(initial);
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const set = (k: keyof FormState, v: string) =>
    setForm((s) => ({ ...s, [k]: v }));

  function validate(): string | null {
    const { username, password, confirm, email } = form;
    if (username.trim().length < 2 || username.trim().length > 20)
      return "用户名长度需在 2-20 个字符之间";
    if (password.length < 8 || password.length > 20)
      return "密码长度需在 8-20 个字符之间";
    if (password !== confirm) return "两次输入的密码不一致";
    if (!/^[a-zA-Z0-9]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/.test(email))
      return "邮箱格式不正确";
    return null;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validate();
    if (err) {
      toast.warning(err);
      return;
    }
    setLoading(true);
    try {
      const user = await UserAPI.register({
        username: form.username.trim(),
        password: form.password,
        email: form.email.trim(),
      });
      toast.success(`注册成功，欢迎 ${user.username}！请登录`);
      navigate("/login", { replace: true });
    } catch (e) {
      const err = e as ApiError;
      toast.error(err.detail || "注册失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen lg:grid lg:grid-cols-[1.1fr_1fr]">
      {/* 左侧注册卡片 */}
      <div className="relative order-2 flex min-h-screen items-center justify-center px-4 py-10 lg:order-1">
        <div className="w-full max-w-xl">
          <div className="mb-8 text-center lg:hidden">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-gradient shadow-lg">
              <UserIcon className="h-7 w-7 text-white" />
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">AI 模拟面试</h1>
          </div>

          <div className="card p-8 animate-slide-up">
            <h2 className="text-2xl font-bold text-slate-900">创建账号</h2>
            <p className="mt-1 text-sm text-slate-500">填写信息开启你的面试练习之旅</p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <Input
                label="用户名"
                name="username"
                placeholder="2-20 个字符"
                leading={<UserIcon className="h-4 w-4" />}
                value={form.username}
                onChange={(e) => set("username", e.target.value)}
                maxLength={20}
                required
              />
              <Input
                label="密码"
                name="password"
                type={showPwd ? "text" : "password"}
                placeholder="8-20 位"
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
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                maxLength={20}
                hint="至少 8 位，建议数字+字母组合"
                required
              />
              <Input
                label="确认密码"
                name="confirm"
                type={showPwd ? "text" : "password"}
                placeholder="再次输入密码"
                leading={<Lock className="h-4 w-4" />}
                value={form.confirm}
                onChange={(e) => set("confirm", e.target.value)}
                maxLength={20}
                required
              />
              <Input
                label="邮箱"
                name="email"
                type="email"
                placeholder="name@example.com"
                leading={<Mail className="h-4 w-4" />}
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                maxLength={50}
                hint="用于接收邮箱验证码登录"
                required
              />

              <Button type="submit" block size="lg" loading={loading}>
                注册并开始
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              已有账号？
              <Link
                to="/login"
                className="ml-1 font-semibold text-brand-600 hover:text-brand-700"
              >
                直接登录
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* 右侧品牌区 + 粒子动效 */}
      <aside className="relative order-1 hidden overflow-hidden bg-brand-gradient text-white lg:order-2 lg:flex lg:flex-col lg:justify-between">
        <ParticleBackground />
        <div className="relative z-10 flex items-center gap-3 p-12">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <Sparkles className="h-6 w-6" />
          </span>
          <span className="text-xl font-bold">AI 模拟面试</span>
        </div>
        <div className="relative z-10 space-y-6 px-12">
          <h1 className="text-4xl font-extrabold leading-tight">
            注册即享
            <br />
            全套面试能力图谱
          </h1>
          <ul className="space-y-3 text-sm text-white/90">
            {[
              "1v1 沉浸式 AI 面试，真实追问",
              "基于岗位知识库的精准出题",
              "逐题评分 + 综合结论报告",
              "历史记录沉淀，成长可追溯",
            ].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-300" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-10 flex items-center gap-2 px-12 pb-12 text-xs text-white/70">
          <ArrowRight className="h-3.5 w-3.5" />
          注册邮箱可用于接收验证码登录
        </p>
      </aside>
      <ToastViewport />
    </div>
  );
}
