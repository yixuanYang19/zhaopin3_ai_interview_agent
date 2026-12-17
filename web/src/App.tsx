import { Navigate, Route, Routes } from "react-router-dom";
import { MainLayout } from "@/components/MainLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminRoute } from "@/components/AdminRoute";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { InterviewStartPage } from "@/pages/InterviewStartPage";
import { InterviewChatPage } from "@/pages/InterviewChatPage";
import { EvaluationPage } from "@/pages/EvaluationPage";
import { HistoryListPage } from "@/pages/HistoryListPage";
import { HistoryDetailPage } from "@/pages/HistoryDetailPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { AdminUsersPage } from "@/pages/admin/AdminUsersPage";
import { AdminSessionsPage } from "@/pages/admin/AdminSessionsPage";
import { AdminBannedWordsPage } from "@/pages/admin/AdminBannedWordsPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/interview" element={<InterviewStartPage />} />
        <Route path="/interview/live" element={<InterviewChatPage />} />
        <Route
          path="/interview/:sessionId/evaluation"
          element={<EvaluationPage />}
        />
        <Route path="/history" element={<HistoryListPage />} />
        <Route path="/history/:sessionId" element={<HistoryDetailPage />} />
        <Route path="/profile" element={<ProfilePage />} />

        {/* 管理员后台路由 */}
        <Route
          path="/admin/users"
          element={
            <AdminRoute>
              <AdminUsersPage />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/sessions"
          element={
            <AdminRoute>
              <AdminSessionsPage />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/banned-words"
          element={
            <AdminRoute>
              <AdminBannedWordsPage />
            </AdminRoute>
          }
        />
      </Route>

      <Route path="/" element={<Navigate to="/interview" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
