import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Shield, Plus, Pencil, Trash2, X, Search, Inbox } from "lucide-react";
import { BannedWordAPI } from "@/lib/api";
import type { ApiError } from "@/lib/api";
import type { BannedWordInfo } from "@/types/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, Skeleton } from "@/components/ui/Feedback";
import { useToastStore } from "@/stores/toastStore";
import { formatDateTime } from "@/lib/utils";

export function AdminBannedWordsPage() {
  const pushToast = useToastStore((s) => s.push);
  const qc = useQueryClient();
  const [keyword, setKeyword] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<BannedWordInfo | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "bannedWords"],
    queryFn: BannedWordAPI.list,
  });

  const filtered = (data?.items ?? []).filter((b) => {
    const k = keyword.trim().toLowerCase();
    if (!k) return true;
    return b.word?.toLowerCase().includes(k);
  });

  async function remove(b: BannedWordInfo) {
    if (!confirm(`确定删除屏蔽词「${b.word}」吗？`)) return;
    try {
      await BannedWordAPI.remove(b.id);
      pushToast("success", "已删除");
      qc.invalidateQueries({ queryKey: ["admin", "bannedWords"] });
    } catch (e) {
      const err = e as ApiError;
      pushToast("error", err.detail || "删除失败");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">屏蔽词管理</h1>
          <p className="mt-1 text-sm text-slate-500">
            增删改查禁言词/屏蔽词，用户面试时命中将收到提示并自动屏蔽
          </p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> 新增屏蔽词
        </Button>
      </div>

      <div className="flex items-center gap-3 text-sm text-slate-500">
        <Badge tone="brand">
          <Shield className="h-3 w-3" /> 共 {data?.total ?? 0} 个
        </Badge>
      </div>

      {/* 搜索 */}
      <div className="card flex items-center gap-2 p-2">
        <Search className="ml-2 h-4 w-4 text-slate-400" />
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索屏蔽词"
          className="flex-1 bg-transparent py-2 text-sm outline-none"
        />
      </div>

      <Card className="p-0">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState title="加载失败" description="无法获取屏蔽词列表" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-6 w-6" />}
            title={keyword ? "没有匹配的屏蔽词" : "暂无屏蔽词"}
            description={keyword ? "试试调整搜索关键词" : "点击右上角新增屏蔽词"}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">屏蔽词</th>
                  <th className="px-4 py-3 font-medium">创建时间</th>
                  <th className="px-4 py-3 text-right font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => (
                  <tr
                    key={b.id}
                    className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50"
                  >
                    <td className="px-4 py-3 text-slate-400">{b.id}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-rose-50 px-2 py-1 text-sm font-medium text-rose-700">
                        {b.word}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(b.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setEditing(b)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                        >
                          <Pencil className="h-3.5 w-3.5" /> 编辑
                        </button>
                        <button
                          onClick={() => remove(b)}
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

      {creating && (
        <WordModal
          title="新增屏蔽词"
          initialWord=""
          onClose={() => setCreating(false)}
          onSubmit={async (word) => {
            await BannedWordAPI.create({ word });
            pushToast("success", "已新增屏蔽词");
            qc.invalidateQueries({ queryKey: ["admin", "bannedWords"] });
          }}
        />
      )}
      {editing && (
        <WordModal
          title="编辑屏蔽词"
          initialWord={editing.word}
          onClose={() => setEditing(null)}
          onSubmit={async (word) => {
            await BannedWordAPI.update(editing.id, { word });
            pushToast("success", "已更新屏蔽词");
            qc.invalidateQueries({ queryKey: ["admin", "bannedWords"] });
          }}
        />
      )}
    </div>
  );
}

function WordModal({
  title,
  initialWord,
  onClose,
  onSubmit,
}: {
  title: string;
  initialWord: string;
  onClose: () => void;
  onSubmit: (word: string) => Promise<void>;
}) {
  const pushToast = useToastStore((s) => s.push);
  const [word, setWord] = useState(initialWord);
  const [saving, setSaving] = useState(false);

  async function submit() {
    const w = word.trim();
    if (!w) {
      pushToast("warning", "屏蔽词不能为空");
      return;
    }
    setSaving(true);
    try {
      await onSubmit(w);
      onClose();
    } catch (e) {
      const err = e as ApiError;
      pushToast("error", err.detail || "操作失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <Input
          label="屏蔽词内容"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder="输入需要屏蔽的词"
          autoFocus
        />
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button onClick={submit} loading={saving}>
            保存
          </Button>
        </div>
      </div>
    </div>
  );
}
