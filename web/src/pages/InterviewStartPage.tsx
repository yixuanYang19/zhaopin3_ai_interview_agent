import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Briefcase,
  Building2,
  ListChecks,
  Target,
  Sparkles,
  Rocket,
  Lightbulb,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useToastStore } from "@/stores/toastStore";

const PRESETS = [
  { job: "Python 后端工程师", company: "字节跳动" },
  { job: "前端开发工程师", company: "阿里巴巴" },
  { job: "数据分析师", company: "美团" },
  { job: "产品经理", company: "腾讯" },
];

export function InterviewStartPage() {
  const navigate = useNavigate();
  const pushToast = useToastStore((s) => s.push);

  const [job, setJob] = useState("");
  const [company, setCompany] = useState("");
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [passThreshold, setPassThreshold] = useState(3);

  function onStart(e: React.FormEvent) {
    e.preventDefault();
    if (!job.trim()) {
      pushToast("warning", "请输入目标岗位");
      return;
    }
    if (passThreshold > totalQuestions) {
      pushToast("warning", "通过阈值不能大于题目总数");
      return;
    }
    // 仅携带配置跳转到 chat 页，由 chat 页发起 /interview/start 流式请求
    navigate("/interview/live", {
      state: {
        job: job.trim(),
        company: company.trim(),
        total_questions: totalQuestions,
        pass_threshold: passThreshold,
      },
    });
  }

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-brand-gradient p-8 text-white shadow-lg sm:p-12">
        <div className="absolute -right-10 -top-10 h-60 w-60 rounded-full bg-white/15 blur-3xl" />
        <div className="absolute -bottom-10 left-10 h-60 w-60 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="relative">
          <Badge className="bg-white/15 text-white ring-white/20">
            <Sparkles className="h-3 w-3" /> AI 驱动
          </Badge>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">
            开启一场模拟面试
          </h1>
          <p className="mt-2 max-w-xl text-white/80">
            设置目标岗位与公司，AI 面试官将基于岗位知识库出题，
            流式追问、逐题评估，结束后给出综合评分与录用建议。
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* 表单 */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader
              title="面试配置"
              subtitle="填写岗位信息，自定义题量与通过标准"
            />
            <form onSubmit={onStart} className="space-y-5">
              <Input
                label="目标岗位 *"
                name="job"
                placeholder="例如：Python 后端工程师"
                leading={<Briefcase className="h-4 w-4" />}
                value={job}
                onChange={(e) => setJob(e.target.value)}
                maxLength={50}
                required
              />
              <Input
                label="目标公司"
                name="company"
                placeholder="例如：字节跳动（可选）"
                leading={<Building2 className="h-4 w-4" />}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                maxLength={50}
                hint="填写后 AI 会基于公司知识库定制问题"
              />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                    <ListChecks className="h-4 w-4 text-slate-400" /> 题目总数
                  </label>
                  <Stepper
                    value={totalQuestions}
                    min={1}
                    max={20}
                    onChange={setTotalQuestions}
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                    <Target className="h-4 w-4 text-slate-400" /> 通过阈值
                  </label>
                  <Stepper
                    value={passThreshold}
                    min={1}
                    max={totalQuestions}
                    onChange={setPassThreshold}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
                <span className="inline-flex items-center gap-2">
                  <Lightbulb className="h-4 w-4" />
                  需答对 {passThreshold} / {totalQuestions} 题方可通过
                </span>
              </div>

              <Button type="submit" size="lg" block>
                <Rocket className="h-4 w-4" /> 开始面试
              </Button>
            </form>
          </Card>
        </div>

        {/* 预设 + 说明 */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="快速开始" subtitle="点击预设一键填充" />
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.job}
                  onClick={() => {
                    setJob(p.job);
                    setCompany(p.company);
                  }}
                  className="group rounded-xl border border-slate-200 p-3 text-left transition hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <p className="text-sm font-semibold text-slate-800">
                    {p.job}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                    <Building2 className="h-3 w-3" />
                    {p.company}
                    <ChevronRight className="ml-auto h-3 w-3 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
                  </p>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="面试流程" />
            <ol className="space-y-3 text-sm text-slate-600">
              {[
                "AI 面试官开场并抛出第一个问题",
                "你输入回答，AI 流式追问下一题",
                "完成全部题量后可生成评估报告",
                "历史记录随时复盘、提升",
              ].map((t, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                    {i + 1}
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Stepper({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        className="flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-slate-300 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
        disabled={value <= min}
        aria-label="减少"
      >
        −
      </button>
      <div className="input-base flex h-10 flex-1 items-center justify-center font-semibold text-slate-800">
        {value}
      </div>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        className="flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-slate-300 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
        disabled={value >= max}
        aria-label="增加"
      >
        +
      </button>
    </div>
  );
}
