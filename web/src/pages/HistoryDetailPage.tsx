import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Trash2,
  Download,
  RefreshCw,
  Inbox,
} from "lucide-react";
import { InterviewAPI } from "@/lib/api";
import type { ApiError } from "@/lib/api";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge, ResultBadge } from "@/components/ui/Badge";
import { Loading, EmptyState } from "@/components/ui/Feedback";
import { Markdown } from "@/components/Markdown";
import { useToastStore } from "@/stores/toastStore";
import { useAuthStore } from "@/stores/authStore";
import { parseEvaluation, formatDateTime } from "@/lib/utils";

export function HistoryDetailPage() {
  const { sessionId = "" } = useParams();
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["evaluation", sessionId, userId],
    queryFn: () => InterviewAPI.getEvaluation(sessionId),
    enabled: !!sessionId && !!userId,
    retry: 1,
  });

  async function remove() {
    if (!confirm("确定删除这条面试记录吗？")) return;
    try {
      await InterviewAPI.deleteEvaluation(sessionId);
      pushToast("success", "已删除");
      qc.invalidateQueries({ queryKey: ["evaluations", userId] });
      navigate("/history", { replace: true });
    } catch (e) {
      const err = e as ApiError;
      pushToast("error", err.detail || "删除失败");
    }
  }

  function download() {
    if (!data) return;
    const blob = new Blob([data.content], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `面试评估报告_${sessionId.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl">
        <Loading label="正在加载评估报告…" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-4xl">
        <Card>
          <EmptyState
            icon={<Inbox className="h-6 w-6" />}
            title="未找到该面试记录"
            description="该记录可能已被删除，或会话尚未生成评估"
            action={
              <Link to="/history" className="btn-primary mt-2 text-sm">
                返回列表
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const meta = parseEvaluation(data.content);
  const pass = meta.result === "通过";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* 头部 */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/history")}
            className="btn-ghost px-2.5 py-2"
            aria-label="返回"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Bot className="h-4 w-4 text-brand-600" /> 面试评估详情
            </p>
            <p className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Briefcase className="h-3 w-3" /> {data.job || "面试岗位"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-3 w-3" /> {data.company || "未指定"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" />{" "}
                {formatDateTime(data.create_time)}
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {meta.result && (
            <ResultBadge tone={pass ? "green" : "rose"}>
              {meta.result}
            </ResultBadge>
          )}
          {meta.score !== undefined && (
            <Badge tone="brand">综合得分 {meta.score}</Badge>
          )}
        </div>
      </div>

      {/* 关键指标 */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="总题数" value={String(data.total_questions)} />
        <Stat label="通过阈值" value={String(data.pass_threshold)} />
        <Stat
          label="实际题量"
          value={String(data.question_count)}
          tone="brand"
        />
        <Stat
          label="评估结论"
          value={meta.result ?? "—"}
          tone={pass ? "green" : "rose"}
        />
      </div>

      {/* 报告正文 */}
      <Card>
        <CardHeader
          title="评估报告正文"
          subtitle={`会话 ID：${data.session_id}`}
          action={
            <div className="flex gap-2">
              <button
                onClick={download}
                className="btn-ghost px-3 py-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" /> 下载
              </button>
              <button
                onClick={remove}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" /> 删除
              </button>
            </div>
          }
        />
        {data.content ? (
          <Markdown>{data.content}</Markdown>
        ) : (
          <p className="text-sm text-slate-500">暂无评估内容</p>
        )}
      </Card>

      {/* 底部操作 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1 text-sm text-emerald-600">
          <CheckCircle2 className="h-4 w-4" /> 该记录已永久保存
        </span>
        <div className="flex gap-2">
          <Link to="/interview" className="btn-ghost text-sm">
            <RefreshCw className="h-4 w-4" /> 再来一场
          </Link>
          <Link to="/history" className="btn-primary text-sm">
            返回列表
          </Link>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone = "slate",
}: {
  label: string;
  value: string;
  tone?: "slate" | "brand" | "green" | "rose";
}) {
  const tones = {
    slate: "text-slate-900",
    brand: "text-brand-600",
    green: "text-emerald-600",
    rose: "text-rose-600",
  };
  return (
    <div className="card p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-bold ${tones[tone]}`}>{value}</p>
    </div>
  );
}
