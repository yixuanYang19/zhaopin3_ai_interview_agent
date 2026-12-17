import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Send,
  Sparkles,
  StopCircle,
  ClipboardCheck,
  ArrowLeft,
  Bot,
  User as UserIcon,
  Briefcase,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Loading } from "@/components/ui/Feedback";
import { Markdown } from "@/components/Markdown";
import {
  startInterviewStream,
  chatInterviewStream,
} from "@/lib/sse";
import { useToastStore } from "@/stores/toastStore";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types/api";

interface StartConfig {
  job: string;
  company?: string;
  total_questions?: number;
  pass_threshold?: number;
}

/**
 * 面试对话页（流式）
 *
 * 路由：/interview/live
 * 流程：
 *   1. 读取来自 start 页的 location.state 配置
 *   2. 调用 POST /interview/start（SSE），首个事件下发 session_id
 *   3. 把开场白渲染为 assistant 消息
 *   4. 用户输入回答 -> POST /interview/chat/{session_id}（SSE）流式追问
 *   5. 完成题量后可点击"生成评估报告"跳转到评估页
 */
export function InterviewChatPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);

  const config = (location.state ?? null) as StartConfig | null;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string>("");
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [starting, setStarting] = useState(true);
  const [partial, setPartial] = useState(""); // 当前流式片段
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 没有 config 直达（刷新等）-> 回到开始页
  useEffect(() => {
    if (!config) {
      navigate("/interview", { replace: true });
      return;
    }
    let cancelled = false;
    const ac = new AbortController();
    abortRef.current = ac;
    setStarting(true);

    (async () => {
      try {
        let buf = "";
        await startInterviewStream(
          {
            job: config.job,
            company: config.company ?? "",
            total_questions: config.total_questions ?? 5,
            pass_threshold: config.pass_threshold ?? 3,
          },
          (evt) => {
            if (cancelled) return;
            if (evt.type === "session") {
              setSessionId(evt.session_id);
            } else if (evt.type === "token") {
              buf += evt.token;
              setPartial(buf);
            } else if (evt.type === "error") {
              pushToast("error", `面试启动失败：${evt.message}`);
              setStarting(false);
            }
          },
          ac.signal
        );
        if (cancelled) return;
        if (buf) {
          setMessages((m) => [...m, { role: "assistant", content: buf }]);
        }
        setPartial("");
        setStarting(false);
      } catch (e) {
        if (cancelled) return;
        pushToast("error", "面试启动失败，请稍后重试");
        setStarting(false);
      }
    })();

    return () => {
      cancelled = true;
      ac.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 自动滚到底部
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, partial, streaming]);

  const totalQuestions = config?.total_questions ?? 5;
  const askedQuestions = useMemo(
    () => messages.filter((m) => m.role === "assistant").length,
    [messages]
  );
  const answeredQuestions = useMemo(
    () => messages.filter((m) => m.role === "user").length,
    [messages]
  );
  const canEvaluate =
    !!sessionId &&
    !streaming &&
    !starting &&
    answeredQuestions >= Math.min(totalQuestions, askedQuestions) &&
    askedQuestions > 0;

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || streaming || !sessionId) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    setStreaming(true);
    setPartial("");

    const ac = new AbortController();
    abortRef.current = ac;
    let buf = "";
    try {
      await chatInterviewStream(
        sessionId,
        { user_message: text },
        (evt) => {
          if (evt.type === "token") {
            buf += evt.token;
            setPartial(buf);
          } else if (evt.type === "warning") {
            pushToast("warning", evt.message || "发言包含屏蔽词，已自动屏蔽");
          } else if (evt.type === "error") {
            pushToast("error", `回答发送失败：${evt.message}`);
          }
        },
        ac.signal
      );
      if (buf) {
        setMessages((m) => [...m, { role: "assistant", content: buf }]);
      }
    } catch {
      pushToast("error", "回答发送失败，请重试");
    } finally {
      setPartial("");
      setStreaming(false);
      inputRef.current?.focus();
    }
  }

  function stop() {
    abortRef.current?.abort();
    if (partial) {
      setMessages((m) => [...m, { role: "assistant", content: partial }]);
    }
    setPartial("");
    setStreaming(false);
    setStarting(false);
  }

  function goEvaluate() {
    if (!sessionId) return;
    navigate(`/interview/${sessionId}/evaluation`, {
      state: {
        job: config?.job,
        company: config?.company,
        totalQuestions,
      },
    });
  }

  if (starting && messages.length === 0 && !partial) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <Loading label="AI 面试官正在准备开场白…" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-7rem)] max-w-4xl flex-col">
      {/* 顶部信息条 */}
      <div className="card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/interview")}
            className="px-2.5"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient text-white">
                <Bot className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  AI 面试官 · {config?.job}
                </p>
                <p className="flex items-center gap-2 text-xs text-slate-500">
                  <Building2 className="h-3 w-3" />
                  {config?.company || "通用岗位"}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="brand">
            <Briefcase className="h-3 w-3" />
            已问 {askedQuestions} / {totalQuestions}
          </Badge>
          {streaming && (
            <Badge tone="cyan">
              <span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse-dot rounded-full bg-cyan-500" />
              回答生成中
            </Badge>
          )}
        </div>
      </div>

      {/* 消息区 */}
      <div
        ref={scrollRef}
        className="mt-4 flex-1 overflow-y-auto rounded-2xl border border-slate-200 bg-white/60 p-4 backdrop-blur-sm sm:p-6"
      >
        <div className="space-y-5">
          {messages.map((m, i) => (
            <MessageBubble key={i} role={m.role} content={m.content} />
          ))}
          {/* 流式中的片段 */}
          {partial && (
            <MessageBubble role="assistant" content={partial} streaming />
          )}
          {/* 等待开场白时 */}
          {starting && !partial && (
            <MessageBubble role="assistant" content="" streaming placeholder />
          )}
        </div>
      </div>

      {/* 输入区 */}
      <div className="mt-4 card rounded-2xl p-3">
        <form onSubmit={send} className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={2}
            placeholder={
              streaming
                ? "AI 正在回复…"
                : "输入你的回答，Enter 发送 / Shift+Enter 换行"
            }
            disabled={streaming || starting}
            className="input-base max-h-40 min-h-[3.5rem] flex-1 resize-none py-2.5"
          />
          {streaming ? (
            <Button type="button" variant="ghost" onClick={stop} size="lg">
              <StopCircle className="h-4 w-4" /> 中断
            </Button>
          ) : (
            <Button
              type="submit"
              size="lg"
              disabled={!input.trim() || starting}
              className="self-stretch"
            >
              <Send className="h-4 w-4" /> 发送
            </Button>
          )}
        </form>

        <div className="mt-2 flex items-center justify-between px-1">
          <p className="text-[11px] text-slate-400">
            已回答 {answeredQuestions} 题 · 共 {totalQuestions} 题
          </p>
          <Button
            type="button"
            variant="subtle"
            size="sm"
            disabled={!canEvaluate}
            onClick={goEvaluate}
            title={
              canEvaluate
                ? "生成综合评估报告"
                : "请至少回答一题后再生成评估"
            }
          >
            <ClipboardCheck className="h-4 w-4" />
            结束并生成评估
          </Button>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({
  role,
  content,
  streaming = false,
  placeholder = false,
}: {
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  placeholder?: boolean;
}) {
  const isUser = role === "user";
  return (
    <div
      className={cn(
        "flex items-start gap-3 animate-fade-in",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      <span
        className={cn(
          "flex h-9 w-9 flex-none items-center justify-center rounded-xl shadow-sm",
          isUser
            ? "bg-brand-gradient text-white"
            : "bg-white text-brand-600 ring-1 ring-brand-100"
        )}
      >
        {isUser ? <UserIcon className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
      </span>
      <div
        className={cn(
          "max-w-[78%] rounded-2xl px-4 py-3 shadow-sm",
          isUser
            ? "bg-brand-gradient text-white"
            : "bg-white text-slate-700 ring-1 ring-slate-200"
        )}
      >
        {placeholder && !content ? (
          <span className="flex items-center gap-1.5 text-sm text-slate-400">
            <Sparkles className="h-4 w-4 animate-pulse-dot" />
            正在组织开场白…
          </span>
        ) : isUser ? (
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
            {content}
          </p>
        ) : (
          <Markdown className={streaming ? "after:content-['▋']" : ""}>
            {content || (streaming ? "…" : "")}
          </Markdown>
        )}
      </div>
    </div>
  );
}
