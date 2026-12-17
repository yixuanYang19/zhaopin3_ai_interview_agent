import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";

/**
 * 管理员路由守卫：仅 role === "admin" 可访问，否则跳转回面试首页
 */
export function AdminRoute({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== "admin") {
    return <Navigate to="/interview" replace state={{ from: location }} />;
  }
  return <>{children}</>;
}
