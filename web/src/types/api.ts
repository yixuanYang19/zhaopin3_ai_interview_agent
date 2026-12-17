// 与后端 schema/ 对齐的 TypeScript 类型定义
// 参考: src/schema/user_schema.py | interview_schema.py | job_schema.py | rag_schema.py

// ============== 用户相关 ==============
export interface UserCreateRequest {
  username: string;
  password: string;
  email: string;
  phone?: string; // 选填，11 位中国手机号 ^1[3-9]\d{9}$
}

export interface UserInfo {
  id: number;
  username: string;
  email: string;
  phone?: string | null;
  created_at: string;
  updated_at: string;
  is_active: boolean;
  role: string; // admin / user
}

export interface UserUpdateRequest {
  username?: string;
  email?: string;
  phone?: string;
  is_active?: boolean;
  role?: string;
}

export interface AdminUserCreateRequest {
  username: string;
  password: string;
  email: string;
  phone?: string;
  role?: string;
}

export interface UserLoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface MessageResponse {
  message: string;
}

export interface SendCodeRequest {
  username: string;
  method?: "email"; // 当前仅支持邮箱
}

export interface CodeLoginRequest {
  username: string;
  code: string; // 6 位验证码
}

// ============== 面试相关 ==============
export interface StartInterviewRequest {
  job: string;
  company?: string;
  total_questions?: number;
  pass_threshold?: number;
}

export interface ChatRequest {
  user_message: string;
}

// SSE 流式事件（后端通过 data: json 字符串推送）
export type InterviewStreamEvent =
  | { type: "session"; session_id: string }
  | { type: "token"; token: string }
  | { type: "error"; message: string }
  | { type: "warning"; message: string; words?: string[] }
  | { type: "done" };

export interface EvaluationInfo {
  evaluation_id: string;
  session_id: string;
  content: string;
  job: string;
  company: string;
  total_questions: number;
  pass_threshold: number;
  question_count: number;
  create_time: string;
  user_id?: number | null;
}

export interface EvaluationListResponse {
  total: number;
  items: EvaluationInfo[];
}

// 本地面试会话消息结构（对应 storage/sessions/*.json 的 messages）
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// ============== 岗位采集相关 ==============
export interface JobSchema {
  id?: string;
  task_name: string;
  keyword: string;
  city: string;
  page_index: number;
  page_size: number;
}

export interface JobTaskStatus {
  task_id: string;
  status: string;
}

export interface JobInfo {
  id: number;
  job_name: string;
  company_name: string;
  address: string;
  salary: string;
  experience: string;
  education: string;
  description: string;
  create_time: string;
  task_id: string;
}

export interface TaskJobs {
  task_id: string;
  job_infos: JobInfo[];
}

export interface IngestJobRequest {
  job_ids: number[];
}

// ============== RAG 相关 ==============
export interface AskRequest {
  question: string;
  k?: number;
  retriever?: string;
}

export interface SourceItem {
  id: number;
  source: string;
  snippet: string;
}

export interface AskResponse {
  answer: string;
  sources: SourceItem[];
}

export interface IngestResponse {
  message: string;
  documents: number;
  chunks: number;
}

// ============== 屏蔽词相关 ==============
export interface BannedWordInfo {
  id: number;
  word: string;
  created_at: string;
  created_by?: number | null;
}

export interface BannedWordListResponse {
  total: number;
  items: BannedWordInfo[];
}

export interface BannedWordCreateRequest {
  word: string;
}

export interface BannedWordUpdateRequest {
  word: string;
}

// ============== 管理员-会话管理相关 ==============
export interface AdminSessionSummary {
  session_id: string;
  job: string;
  company: string;
  total_questions: number;
  pass_threshold: number;
  question_count: number;
  user_id: number | null;
  username: string;
  message_count: number;
}

export interface AdminSessionListResponse {
  total: number;
  items: AdminSessionSummary[];
}

export interface AdminChatMessage {
  role: string;
  content: string;
}

export interface AdminSessionDetail {
  session_id: string;
  job: string;
  company: string;
  total_questions: number;
  pass_threshold: number;
  user_id: number | null;
  username: string;
  messages: AdminChatMessage[];
}

export interface UserStatsOverview {
  total: number;
  admin_count: number;
  user_count: number;
  active_count: number;
}
