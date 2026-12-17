import { Navigate, useLocation } from "react-router-dom";
import { useEffect, useRef, type ReactNode } from "react";
import { useAuthStore } from "@/stores/authStore";
import { UserAPI } from "@/lib/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loading } from "@/components/ui/Feedback";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  const accessToken = useAuthStore((s) => s.accessToken);

  if (!accessToken) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  return <AuthBootstrap>{children}</AuthBootstrap>;
}

function AuthBootstrap({ children }: { children: ReactNode }) {
  const setUser = useAuthStore((s) => s.setUser);
  const qc = useQueryClient();
  const lastUserIdRef = useRef<number | undefined | null>(undefined);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["auth", "bootstrap"],
    queryFn: UserAPI.info,
    refetchOnMount: true,
    staleTime: 0,
  });

  useEffect(() => {
    if (data) {
      // 登录用户发生变化（包括从无到有 / 从A账号切换到B账号）：清空所有缓存，防止看到他人数据
      const last = lastUserIdRef.current;
      if (last !== data.id) {
        qc.clear();
        lastUserIdRef.current = data.id;
      }
      setUser(data);
    }
  }, [data, setUser, qc]);

  if (isError) {
    return <Navigate to="/login" replace />;
  }
  if (isLoading || !data) return <Loading label="正在校验登录状态…" />;
  return <>{children}</>;
}
