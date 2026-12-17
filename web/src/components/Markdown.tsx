import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * 受控的 Markdown 渲染组件，统一面试官/评估报告等富文本样式。
 * 评估报告 content 是普通文本（含 \n），先用预处理让它更友好。
 */
export function Markdown({ children, className }: { children: string; className?: string }) {
  // 规范化：把 \n 转 markdown 软换行；保留原文已有的 markdown 语法
  const content = children.replace(/\r\n/g, "\n");
  return (
    <div className={`markdown-body ${className ?? ""}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: (props) => (
            <a {...props} target="_blank" rel="noreferrer" className="text-brand-600 underline" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
