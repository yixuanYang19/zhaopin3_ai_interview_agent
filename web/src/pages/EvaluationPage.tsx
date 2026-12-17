import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ClipboardCheck,
  ArrowLeft,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  XCircle,
  FileText,
  Download,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge, ResultBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { Markdown } from "@/components/Markdown";
import { evaluateInterviewStream } from "@/lib/sse";
import { useToastStore } from "@/stores/toastStore";
import { parseEvaluation, formatDateTime } from "@/lib/utils";

interface NavState {
  job?: string;
  company?: string;
  totalQuestions?: number;
}

export function EvaluationPage() {
  const { sessionId = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);
  const navState = (location.state ?? {}) as NavState;

  const [content, setContent] = useState("");
  const [streaming, setStreaming] = useState(true);
  const [errored, setErrored] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!sessionId) {
      navigate("/interview", { replace: true });
      return;
    }
    let cancelled = false;
    const ac = new AbortController();
    abortRef.current = ac;

    (async () => {
      setStreaming(true);
      let buf = "";
      try {
        await evaluateInterviewStream(
          sessionId,
          (evt) => {
            if (cancelled) return;
            if (evt.type === "token") {
              buf += evt.token;
              setContent(buf);
            } else if (evt.type === "error") {
              pushToast("error", `评估生成失败：${evt.message}`);
              setErrored(true);
            }
          },
          ac.signal
        );
        if (cancelled) return;
        if (!buf) {
          pushToast("warning", "评估结果为空");
          setErrored(true);
        }
      } catch {
        if (cancelled) return;
        pushToast("error", "评估生成失败，请重试");
        setErrored(true);
      } finally {
        if (!cancelled) setStreaming(false);
      }
    })();

    return () => {
      cancelled = true;
      ac.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const meta = parseEvaluation(content);
  const pass = meta.result === "通过";

  function download() {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `面试评估报告_${sessionId.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* 顶部信息 */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/history")}
            className="px-2.5"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Bot className="h-4 w-4 text-brand-600" /> AI 评估报告
            </p>
            <p className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Briefcase className="h-3 w-3" /> {navState.job || "面试岗位"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-3 w-3" />{" "}
                {navState.company || "未指定公司"}
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {streaming ? (
            <Badge tone="cyan">
              <span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse-dot rounded-full bg-cyan-500" />
              生成中
            </Badge>
          ) : meta.result ? (
            <ResultBadge tone={pass ? "green" : "rose"}>
              {pass ? "通过" : "未通过"}
            </ResultBadge>
          ) : null}
          {meta.score !== undefined && (
            <Badge tone="brand">
              <FileText className="h-3 w-3" /> 综合得分 {meta.score}
            </Badge>
          )}
        </div>
      </div>

      {/* 评分进度环 */}
      {meta.score !== undefined && !streaming && (
        <Card className="flex items-center justify-between gap-6">
          <div>
            <p className="text-sm text-slate-500">综合评分</p>
            <p className="mt-1 text-4xl font-extrabold text-gradient">
              {meta.score}
              <span className="text-lg text-slate-400">/100</span>
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {pass
                ? "表现优秀，达到录用标准"
                : meta.result
                ? "部分维度需加强，建议复盘提升"
                : ""}
            </p>
          </div>
          <ScoreRing score={meta.score} pass={pass} />
        </Card>
      )}

      {/* 报告正文 */}
      <Card>
        <CardHeader
          title="逐题评估与综合结论"
          subtitle={`生成时间 ${formatDateTime(new Date().toISOString())}`}
          action={
            !streaming && content ? (
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={download}>
                  <Download className="h-4 w-4" /> 下载
                </Button>
                <Button
                  size="sm"
                  variant="subtle"
                  onClick={() => navigate("/history")}
                >
                  查看历史
                </Button>
              </div>
            ) : null
          }
        />
        {content ? (
          <Markdown>{content}</Markdown>
        ) : streaming ? (
          <div className="space-y-3">
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-slate-200" />
            <p className="pt-2 text-sm text-slate-400">
              AI 正在逐题复盘你的回答，请稍候…
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-500">暂无评估内容</p>
        )}
        {streaming && content && (
          <span className="ml-0.5 inline-block h-4 w-2 animate-pulse-dot bg-brand-500 align-middle" />
        )}
      </Card>

      {/* 底部操作 */}
      {!streaming && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            {errored ? (
              <span className="inline-flex items-center gap-1 text-rose-600">
                <XCircle className="h-4 w-4" /> 评估生成异常
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-600">
                <CheckCircle2 className="h-4 w-4" /> 评估已生成并保存到历史记录
              </span>
            )}
          </p>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() => navigate("/interview")}
            >
              <RefreshCw className="h-4 w-4" /> 再来一场
            </Button>
            <Button variant="primary" onClick={() => navigate("/history")}>
              <ClipboardCheck className="h-4 w-4" /> 查看历史记录
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ScoreRing({ score, pass }: { score: number; pass: boolean }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  return (
    <div className="relative h-32 w-32 flex-none">
      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          className="text-slate-100"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
        />
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={pass ? "#10b981" : "#6366f1"} />
            <stop offset="100%" stopColor={pass ? "#34d399" : "#06b6d4"} />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold text-slate-900">
          {score}
        </span>
        <span className="text-[10px] text-slate-400">SCORE</span>
      </div>
    </div>
  );
}
