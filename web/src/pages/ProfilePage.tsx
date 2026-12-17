import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  User as UserIcon,
  Mail,
  Smartphone,
  Calendar,
  Save,
  LogOut,
  ShieldCheck,
  Hash,
  CheckCircle2,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Feedback";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { UserAPI } from "@/lib/api";
import type { ApiError } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { formatDateTime, relativeTime } from "@/lib/utils";

export function ProfilePage() {
  const { user, setUser, clearAuth } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);

  // 兜底：若 store 里没有 user，从接口拉取一次
  const { isLoading } = useQuery({
    queryKey: ["user", "me", user?.id],
    queryFn: async () => {
      const u = await UserAPI.info();
      setUser(u);
      if (!username) setUsername(u.username);
      if (!email) setEmail(u.email);
      if (phone === "" && u.phone) setPhone(u.phone);
      return u;
    },
    enabled: !user,
  });

  function logout() {
    clearAuth();
    pushToast("info", "已退出登录");
    navigate("/login", { replace: true });
  }

  async function save() {
    if (!user) return;
    // 校验
    if (username.trim().length < 2 || username.trim().length > 20) {
      pushToast("warning", "用户名长度需在 2-20 个字符之间");
      return;
    }
    if (!/^[a-zA-Z0-9]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/.test(email)) {
      pushToast("warning", "邮箱格式不正确");
      return;
    }
    if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
      pushToast("warning", "手机号需为 11 位中国大陆手机号");
      return;
    }
    setSaving(true);
    try {
      const updated = await UserAPI.update(user.id, {
        username: username.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
      });
      setUser(updated);
      qc.invalidateQueries({ queryKey: ["user", "me", user.id] });
      pushToast("success", "个人信息已更新");
    } catch (e) {
      const err = e as ApiError;
      pushToast("error", err.detail || "保存失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* 头部 */}
      <div className="card relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-100/60 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gradient text-2xl font-bold text-white shadow-lg">
            {(username || user?.username || "U")[0]?.toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold text-slate-900">
              {user?.username ?? "用户"}
            </h1>
            <p className="mt-0.5 truncate text-sm text-slate-500">
              {user?.email}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {user?.is_active ? (
                <Badge tone="green">
                  <CheckCircle2 className="h-3 w-3" /> 已激活
                </Badge>
              ) : (
                <Badge tone="amber">未激活</Badge>
              )}
              <Badge tone="slate">
                <Hash className="h-3 w-3" /> ID {user?.id}
              </Badge>
            </div>
          </div>
          <Button variant="ghost" onClick={logout}>
            <LogOut className="h-4 w-4" /> 退出登录
          </Button>
        </div>
      </div>

      {/* 编辑表单 */}
      <Card>
        <CardHeader
          title="个人资料"
          subtitle="修改你的账户信息"
          action={
            <Button onClick={save} loading={saving} size="sm">
              <Save className="h-4 w-4" /> 保存
            </Button>
          }
        />
        {isLoading && !user ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="用户名"
              name="username"
              leading={<UserIcon className="h-4 w-4" />}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={20}
            />
            <Input
              label="邮箱"
              name="email"
              type="email"
              leading={<Mail className="h-4 w-4" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={50}
            />
            <Input
              label="手机号"
              name="phone"
              inputMode="numeric"
              leading={<Smartphone className="h-4 w-4" />}
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))
              }
              maxLength={11}
              hint="11 位中国大陆手机号，留空则不修改"
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                账户状态
              </label>
              <div className="input-base flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  {user?.is_active ? "已激活" : "未激活"}
                </span>
                <Badge tone={user?.is_active ? "green" : "amber"}>
                  {user?.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* 账户元数据 */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader title="账户时间线" />
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Calendar className="h-4 w-4" /> 注册时间
              </span>
              <span className="font-medium text-slate-800">
                {formatDateTime(user?.created_at)}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Calendar className="h-4 w-4" /> 最近更新
              </span>
              <span className="font-medium text-slate-800">
                {relativeTime(user?.updated_at)}
              </span>
            </li>
          </ul>
        </Card>
        <Card>
          <CardHeader title="安全建议" />
          <ul className="space-y-2 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500" />
              定期修改密码，避免账号泄露
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500" />
              保持手机号有效，以便使用验证码登录
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500" />
              退出公共设备时记得登出
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
