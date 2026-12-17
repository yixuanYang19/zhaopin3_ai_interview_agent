import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Users,
  Shield,
  UserCheck,
  Search,
  Pencil,
  Trash2,
  X,
  Plus,
} from "lucide-react";
import { UserAPI, AdminAPI } from "@/lib/api";
import type { ApiError } from "@/lib/api";
import type { UserInfo, UserUpdateRequest } from "@/types/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, Skeleton } from "@/components/ui/Feedback";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { formatDateTime } from "@/lib/utils";

export function AdminUsersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);
  const qc = useQueryClient();
  const [keyword, setKeyword] = useState("");
  const [editing, setEditing] = useState<UserInfo | null>(null);
  const [creating, setCreating] = useState(false);

  const { data: stats } = useQuery({
    queryKey: ["admin", "userStats"],
    queryFn: AdminAPI.userStats,
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => UserAPI.list({ limit: 1000 }),
  });

  const filtered = (data ?? []).filter((u) => {
    const k = keyword.trim().toLowerCase();
    if (!k) return true;
    return (
      u.username?.toLowerCase().includes(k) ||
      u.email?.toLowerCase().includes(k)
    );
  });

  async function remove(u: UserInfo) {
    if (u.id === currentUser?.id) {
      pushToast("warning", "不能删除当前登录的管理员账号");
      return;
    }
    if (!confirm(`确定删除用户「${u.username}」吗？此操作不可恢复。`)) return;
    try {
      await UserAPI.remove(u.id);
      pushToast("success", "已删除用户");
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      qc.invalidateQueries({ queryKey: ["admin", "userStats"] });
    } catch (e) {
      const err = e as ApiError;
      pushToast("error", err.detail || "删除失败");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">用户管理</h1>
        <p className="mt-1 text-sm text-slate-500">
          查看用户数量与信息，对普通用户进行增删改查
        </p>
      </div>

      <div className="flex justify-end">
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> 新增用户
        </Button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="用户总数"
          value={stats?.total ?? 0}
          tone="brand"
        />
        <StatCard
          icon={<Shield className="h-5 w-5" />}
          label="管理员"
          value={stats?.admin_count ?? 0}
          tone="cyan"
        />
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="普通用户"
          value={stats?.user_count ?? 0}
          tone="slate"
        />
        <StatCard
          icon={<UserCheck className="h-5 w-5" />}
          label="活跃用户"
          value={stats?.active_count ?? 0}
          tone="green"
        />
      </div>

      {/* 搜索 */}
      <div className="card flex items-center gap-2 p-2">
        <Search className="ml-2 h-4 w-4 text-slate-400" />
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索用户名或邮箱"
          className="flex-1 bg-transparent py-2 text-sm outline-none"
        />
      </div>

      {/* 用户表格 */}
      <Card className="p-0">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState title="加载失败" description="无法获取用户列表" />
        ) : filtered.length === 0 ? (
          <EmptyState title="暂无用户" description="没有匹配的用户记录" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">用户名</th>
                  <th className="px-4 py-3 font-medium">邮箱</th>
                  <th className="px-4 py-3 font-medium">角色</th>
                  <th className="px-4 py-3 font-medium">状态</th>
                  <th className="px-4 py-3 font-medium">注册时间</th>
                  <th className="px-4 py-3 text-right font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr
                    key={u.id}
                    className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50"
                  >
                    <td className="px-4 py-3 text-slate-400">{u.id}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {u.username}
                      {u.id === currentUser?.id && (
                        <span className="ml-1 text-[10px] text-brand-600">
                          （我）
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <Badge tone={u.role === "admin" ? "cyan" : "slate"}>
                        {u.role === "admin" ? "管理员" : "普通用户"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={u.is_active ? "green" : "rose"}>
                        {u.is_active ? "活跃" : "禁用"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(u.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setEditing(u)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                        >
                          <Pencil className="h-3.5 w-3.5" /> 编辑
                        </button>
                        <button
                          onClick={() => remove(u)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> 删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editing && (
        <EditUserModal
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            qc.invalidateQueries({ queryKey: ["admin", "users"] });
            qc.invalidateQueries({ queryKey: ["admin", "userStats"] });
          }}
        />
      )}

      {creating && (
        <CreateUserModal
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            qc.invalidateQueries({ queryKey: ["admin", "users"] });
            qc.invalidateQueries({ queryKey: ["admin", "userStats"] });
          }}
        />
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone: "brand" | "cyan" | "slate" | "green";
}) {
  const tones = {
    brand: "bg-brand-50 text-brand-600",
    cyan: "bg-cyan-50 text-cyan-600",
    slate: "bg-slate-100 text-slate-600",
    green: "bg-emerald-50 text-emerald-600",
  };
  return (
    <Card className="flex items-center gap-3 p-4">
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-xl ${tones[tone]}`}
      >
        {icon}
      </span>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
      </div>
    </Card>
  );
}

function EditUserModal({
  user,
  onClose,
  onSaved,
}: {
  user: UserInfo;
  onClose: () => void;
  onSaved: () => void;
}) {
  const pushToast = useToastStore((s) => s.push);
  const [role, setRole] = useState(user.role || "user");
  const [isActive, setIsActive] = useState(user.is_active);
  const [email, setEmail] = useState(user.email || "");
  const [saving, setSaving] = useState(false);

  async function save() {
    const payload: UserUpdateRequest = { role, is_active: isActive, email };
    setSaving(true);
    try {
      await UserAPI.update(user.id, payload);
      pushToast("success", "用户信息已更新");
      onSaved();
    } catch (e) {
      const err = e as ApiError;
      pushToast("error", err.detail || "更新失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            编辑用户 · {user.username}
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4">
          <Input label="邮箱" value={email} onChange={(e) => setEmail(e.target.value)} />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              角色
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => setRole("user")}
                className={`flex-1 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                  role === "user"
                    ? "border-brand-400 bg-brand-50 text-brand-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                普通用户
              </button>
              <button
                onClick={() => setRole("admin")}
                className={`flex-1 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                  role === "admin"
                    ? "border-brand-400 bg-brand-50 text-brand-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                管理员
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              账号状态
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => setIsActive(true)}
                className={`flex-1 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                活跃
              </button>
              <button
                onClick={() => setIsActive(false)}
                className={`flex-1 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                  !isActive
                    ? "border-rose-400 bg-rose-50 text-rose-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                禁用
              </button>
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button onClick={save} loading={saving}>
            保存
          </Button>
        </div>
      </div>
    </div>
  );
}

function CreateUserModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const pushToast = useToastStore((s) => s.push);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("user");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!username.trim() || !password || !email.trim()) {
      pushToast("warning", "请填写用户名、密码和邮箱");
      return;
    }
    if (password.length < 8) {
      pushToast("warning", "密码至少 8 位");
      return;
    }
    setSaving(true);
    try {
      await UserAPI.create({ username: username.trim(), password, email: email.trim(), role });
      pushToast("success", "用户创建成功");
      onSaved();
    } catch (e) {
      const err = e as ApiError;
      pushToast("error", err.detail || "创建失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">新增用户</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4">
          <Input
            label="用户名"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="2-20 位"
            maxLength={20}
          />
          <Input
            label="密码"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="至少 8 位"
            maxLength={20}
          />
          <Input
            label="邮箱"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@domain.com"
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              角色
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => setRole("user")}
                className={`flex-1 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                  role === "user"
                    ? "border-brand-400 bg-brand-50 text-brand-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                普通用户
              </button>
              <button
                onClick={() => setRole("admin")}
                className={`flex-1 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                  role === "admin"
                    ? "border-brand-400 bg-brand-50 text-brand-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                管理员
              </button>
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button onClick={save} loading={saving}>
            创建
          </Button>
        </div>
      </div>
    </div>
  );
}
