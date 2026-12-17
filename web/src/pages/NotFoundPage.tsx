import { Link } from "react-router-dom";
import { Compass, ArrowLeft } from "lucide-react";

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-hero-mesh px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-lg">
        <Compass className="h-8 w-8" />
      </span>
      <p className="mt-6 text-6xl font-extrabold text-gradient">404</p>
      <h1 className="mt-2 text-xl font-bold text-slate-900">
        页面走丢了
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        你访问的页面不存在或已被移动
      </p>
      <Link to="/" className="btn-primary mt-6 text-sm">
        <ArrowLeft className="h-4 w-4" /> 返回首页
      </Link>
    </div>
  );
}
