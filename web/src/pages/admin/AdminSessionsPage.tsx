import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MessageSquare,
  Briefcase,
  Building2,
  Trash2,
  X,
  Bot,
  User as UserIcon,
  Search,
  Inbox,
} from "lucide-react";
import { AdminAPI } from "@/lib/api";
import type { ApiError } from "@/lib/api";
import type { AdminChatMessage } from "@/types/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/Feedback";
import { useToastStore } from "@/stores/toastStore";
import { cn } from "@/lib/utils";

export function AdminSessionsPage() {
  const pushToast = useToastStore((s) => s.push);
  const qc = useQueryClient();
  const [keyword, setKeyword] = useState("");
  const [viewing, setViewing] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "sessions"],
    queryFn: AdminAPI.listSessions,
  });

  const filtered = (data?.items ?? []).filter((s) => {
    const k = keyword.trim().toLowerCase();
    if (!k) return true;
    return (
      s.job?.toLowerCase().includes(k) ||
      s.company?.toLowerCase().includes(k) ||
      s.username?.toLowerCase().includes(k) ||
      s.session_id?.toLowerCase().includes(k)
    );
  });

  async function remove(sessionId: string) {
    if (!confirm("确定删除该面试会话及其评估吗？此操作不可恢复。")) return;
    try {
      await AdminAPI.deleteSession(sessionId);
      pushToast("success", "会话已删除");
      qc.invalidateQueries({ queryKey: ["admin", "sessions"] });
    } catch (e) {
      const err = e as ApiError;
      pushToast("error", err.detail || "删除失败");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">会话管理</h1>
        <p className="mt-1 text-sm text-slate-500">
          管理所有用户的面试会话记录，可查看完整对话内容并删除
        </p>
      </div>

      {/* 搜索 */}
      <div className="card flex items-center gap-2 p-2">
        <Search className="ml-2 h-4 w-4 text-slate-400" />
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索岗位、公司、用户名或会话ID"
          className="flex-1 bg-transparent py-2 text-sm outline-none"
        />
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="space-y-3">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-16 w-full" />
            </Card>
          ))}
        </div>
      ) : isError ? (
        <EmptyState title="加载失败" description="无法获取会话列表" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" />}
          title="暂无会话记录"
          description={keyword ? "试试调整搜索关键词" : "用户完成面试后记录会出现在这里"}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((s) => (
            <Card key={s.session_id} className="space-y-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 flex-none text-brand-600" />
                    <h3 className="truncate text-base font-semibold text-slate-900">
                      {s.job || "未知岗位"}
                    </h3>
                  </div>
                  {s.company && (
                    <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                      <Building2 className="h-3 w-3" />
                      {s.company}
                    </p>
                  )}
                </div>
                <Badge tone="cyan">{s.username || "未绑定"}</Badge>
              </div>
              <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                <Badge tone="slate">题数 {s.question_count}/{s.total_questions}</Badge>
                <Badge tone="slate">消息 {s.message_count}</Badge>
                <Badge tone="slate">通过阈值 {s.pass_threshold}</Badge>
              </div>
              <p className="truncate font-mono text-[11px] text-slate-400">
                {s.session_id}
              </p>
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  onClick={() => setViewing(s.session_id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-brand-600 hover:bg-brand-50"
                >
                  <MessageSquare className="h-3.5 w-3.5" /> 查看对话
                </button>
                <button
                  onClick={() => remove(s.session_id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" /> 删除
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && !isError && data && (
        <p className="text-center text-xs text-slate-400">
          显示 {filtered.length} / {data.total} 条会话
        </p>
      )}

      {viewing && (
        <SessionDetailModal
          sessionId={viewing}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  );
}

function SessionDetailModal({
  sessionId,
  onClose,
}: {
  sessionId: string;
  onClose: () => void;
}) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "session", sessionId],
    queryFn: () => AdminAPI.getSession(sessionId),
    enabled: !!sessionId,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">面试对话详情</h3>
            <p className="text-xs text-slate-500">
              {data?.username ?? "—"} · {data?.job ?? "—"}
              {data?.company ? ` · ${data.company}` : ""}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : isError || !data ? (
            <EmptyState title="加载失败" description="无法获取会话详情" />
          ) : data.messages.length === 0 ? (
            <EmptyState title="暂无对话内容" />
          ) : (
            <div className="space-y-4">
              {data.messages.map((m, i) => (
                <MessageRow key={i} message={m} />
              ))}
            </div>
          )}
        </div>
        <div className="border-t border-slate-100 p-4 text-right">
          <Button variant="ghost" onClick={onClose}>
            关闭
          </Button>
        </div>
      </div>
    </div>
  );
}

function MessageRow({ message }: { message: AdminChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex items-start gap-3", isUser ? "flex-row-reverse" : "flex-row")}>
      <span
        className={cn(
          "flex h-8 w-8 flex-none items-center justify-center rounded-lg",
          isUser ? "bg-brand-gradient text-white" : "bg-white text-brand-600 ring-1 ring-brand-100"
        )}
      >
        {isUser ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </span>
      <div
        className={cn(
          "max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          isUser
            ? "bg-brand-gradient text-white"
            : "bg-white text-slate-700 ring-1 ring-slate-200"
        )}
      >
        {message.content || "（空）"}
      </div>
    </div>
  );
}
