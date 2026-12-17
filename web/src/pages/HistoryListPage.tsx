import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  History,
  Search,
  Trash2,
  Briefcase,
  Building2,
  Calendar,
  ChevronRight,
  Inbox,
} from "lucide-react";
import { InterviewAPI } from "@/lib/api";
import type { ApiError } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, Skeleton } from "@/components/ui/Feedback";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { parseEvaluation, relativeTime } from "@/lib/utils";

export function HistoryListPage() {
  const [keyword, setKeyword] = useState("");
  const pushToast = useToastStore((s) => s.push);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["evaluations", userId],
    queryFn: InterviewAPI.listEvaluations,
    enabled: !!userId,
  });

  const filtered = useMemo(() => {
    if (!data?.items) return [];
    const k = keyword.trim().toLowerCase();
    if (!k) return data.items;
    return data.items.filter(
      (e) =>
        e.job?.toLowerCase().includes(k) ||
        e.company?.toLowerCase().includes(k) ||
        e.content?.toLowerCase().includes(k)
    );
  }, [data, keyword]);

  async function remove(sessionId: string) {
    if (!confirm("确定删除这条面试记录吗？此操作不可恢复。")) return;
    try {
      await InterviewAPI.deleteEvaluation(sessionId);
      pushToast("success", "已删除该面试记录");
      qc.invalidateQueries({ queryKey: ["evaluations", userId] });
    } catch (e) {
      const err = e as ApiError;
      pushToast("error", err.detail || "删除失败");
    }
  }

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">面试记录</h1>
          <p className="mt-1 text-sm text-slate-500">
            回顾历次模拟面试的评估报告，复盘成长轨迹
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <Badge tone="brand">
            <History className="h-3 w-3" /> 共 {data?.total ?? 0} 份
          </Badge>
        </div>
      </div>

      {/* 搜索 */}
      <div className="card flex items-center gap-2 p-2">
        <Search className="ml-2 h-4 w-4 text-slate-400" />
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索岗位、公司或评估内容"
          className="flex-1 bg-transparent py-2 text-sm outline-none"
        />
        {keyword && (
          <button
            onClick={() => setKeyword("")}
            className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-slate-100"
          >
            清除
          </button>
        )}
      </div>

      {/* 列表 */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="space-y-3">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-20 w-full" />
            </Card>
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" />}
          title="加载失败"
          description="无法获取历史记录，请稍后重试"
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title={keyword ? "没有匹配的记录" : "还没有面试记录"}
          description={
            keyword
              ? "试试调整搜索关键词"
              : "完成一场模拟面试后，评估报告会出现在这里"
          }
          action={
            !keyword && (
              <Link
                to="/interview"
                className="btn-primary mt-2 text-sm"
              >
                去开始面试
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((e) => {
            const meta = parseEvaluation(e.content);
            const pass = meta.result === "通过";
            return (
              <Card
                key={e.session_id}
                hover
                className="cursor-pointer p-5"
                onClick={() => navigate(`/history/${e.session_id}`)}
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 flex-none text-brand-600" />
                      <h3 className="truncate text-base font-semibold text-slate-900">
                        {e.job || "未知岗位"}
                      </h3>
                    </div>
                    {e.company && (
                      <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                        <Building2 className="h-3 w-3" />
                        {e.company}
                      </p>
                    )}
                  </div>
                  {meta.result ? (
                    <Badge tone={pass ? "green" : "rose"}>
                      {meta.result}
                    </Badge>
                  ) : null}
                </div>

                <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">
                  {e.content?.slice(0, 140) || "暂无评估内容"}
                  {e.content && e.content.length > 140 ? "…" : ""}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {relativeTime(e.create_time)}
                  </span>
                  {meta.score !== undefined && (
                    <Badge tone="brand">得分 {meta.score}</Badge>
                  )}
                  <span className="inline-flex items-center gap-1 text-brand-600">
                    查看详情
                    <ChevronRight className="h-3 w-3" />
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-end">
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      remove(e.session_id);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> 删除
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {!isLoading && !isError && data && (
        <p className="text-center text-xs text-slate-400">
          显示 {filtered.length} / {data.total} 条记录
        </p>
      )}
    </div>
  );
}
