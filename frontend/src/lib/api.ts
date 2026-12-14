export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api";

export type AgeBand = "early_5_7" | "explorer_8_12";

export interface UserAccount {
  id: string;
  email: string;
  phone: string;
  full_name: string;
  role: "parent" | "educator" | "admin";
  has_parent_pin: boolean;
  created_at: string;
}

export interface ChildProfile {
  id: string;
  display_name: string;
  age_band: AgeBand;
  interests: string[];
  language: string;
  avatar_id: string;
  xp: number;
  level: number;
  coins: number;
  consent_status: "pending" | "granted" | "withdrawn";
}

export interface AuditEventItem {
  id: string;
  actor_email: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SubjectItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon_name: string;
  color_theme: string;
  course_count: number;
}

export interface ActivityItem {
  id: string;
  topic: string;
  topic_title: string;
  subject_slug: string;
  title: string;
  summary: string;
  activity_type: "video" | "story" | "lesson" | "puzzle" | "game";
  content_data: {
    game_mode?: string;
    youtube_id?: string;
    embed_url?: string;
    steps?: Array<{ title: string; body: string }>;
  };
  thumbnail_url: string;
  duration_minutes: number;
  xp_reward: number;
  coin_reward: number;
  status: string;
}

export interface QuizSummary {
  id: string;
  title: string;
  pass_score: number;
  xp_reward: number;
  coin_reward: number;
  is_boss_challenge: boolean;
  question_count: number;
}

export interface TopicItem {
  id: string;
  course: string;
  subject_slug: string;
  subject_title: string;
  title: string;
  description: string;
  difficulty: string;
  activities: ActivityItem[];
  quizzes: QuizSummary[];
}

export interface CourseItem {
  id: string;
  subject: string;
  subject_title: string;
  subject_slug: string;
  title: string;
  description: string;
  age_band: string;
  topics: TopicItem[];
}

export interface QuizDetail {
  id: string;
  topic: string;
  topic_title: string;
  title: string;
  description: string;
  pass_score: number;
  xp_reward: number;
  coin_reward: number;
  is_boss_challenge: boolean;
  questions: Array<{
    id: string;
    question_type: string;
    prompt: string;
    options: string[];
    hint: string;
    difficulty: number;
    order: number;
  }>;
}

export interface RecommendationItem {
  topic_id: string;
  topic_title: string;
  subject: string;
  subject_slug: string;
  activity_id: string;
  activity_title: string;
  activity_type: string;
  thumbnail_url: string;
  duration_minutes: number;
  similarity_score?: number;
  rule_tag: string;
  reason: string;
}

export interface YouTubeVideoItem {
  youtube_id: string;
  title: string;
  channel: string;
  thumbnail_url: string;
  embed_url: string;
  source: string;
}

export interface RewardsPayload {
  child_id: string;
  xp: number;
  level: number;
  coins: number;
  gamification_breakdown?: {
    p_v: number;
    p_q: number;
    p_g: number;
    mission_bonus: number;
    formula_total: number;
  };
  badges: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    icon_symbol: string;
    color_class: string;
    unlocked: boolean;
  }>;
  avatar_items: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    coin_cost: number;
    icon_symbol: string;
    color_class: string;
    unlocked: boolean;
    equipped: boolean;
  }>;
  missions: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    cadence: "daily" | "weekly";
    target_count: number;
    current_count: number;
    completed: boolean;
    claimed: boolean;
    xp_reward: number;
    coin_reward: number;
  }>;
}

export interface UsageSummaryPayload {
  child_id: string;
  display_name: string;
  used_minutes_today: number;
  daily_limit_minutes: number;
  remaining_minutes_today: number;
  average_quiz_score: number;
  topics_mastered: number;
  badges_count: number;
  weekly_usage: Array<{ date: string; label: string; minutes: number }>;
  notifications: Array<{ type: string; message: string }>;
}

export interface ScreenPolicyPayload {
  daily_limit_minutes: number;
  allowed_start_hour: number;
  allowed_end_hour: number;
  rest_reminder_minutes: number;
  blocked_subject_slugs: string[];
}

export interface ParentChildAnalytics {
  id: string;
  display_name: string;
  age_band: AgeBand;
  avatar_id: string;
  level: number;
  xp: number;
  coins: number;
  consent_status: "pending" | "granted" | "withdrawn";
  is_active_now: boolean;
  last_active_at: string | null;
  current_subject: string;
  used_minutes_today: number;
  daily_limit_minutes: number;
  remaining_minutes_today: number;
  usage_percent: number;
  average_quiz_score: number;
  quiz_pass_rate: number;
  quizzes_taken: number;
  topics_mastered: number;
  topics_in_progress: number;
  completed_activities_count: number;
  badges_count: number;
  blocked_subject_slugs: string[];
  weekly_usage: Array<{ date: string; label: string; minutes: number }>;
  subject_mastery: Array<{
    subject_slug: string;
    subject: string;
    average_mastery: number;
    topics_tracked: number;
    minutes_7d: number;
  }>;
  alerts: Array<{
    level: "warning" | "info" | "attention" | "success";
    type: string;
    message: string;
  }>;
}

export interface ParentRealtimeAnalyticsPayload {
  server_time: string;
  overview: {
    total_children: number;
    active_now_count: number;
    total_minutes_today: number;
    total_daily_limit_minutes: number;
    average_quiz_score: number;
    total_topics_mastered: number;
    total_xp: number;
    total_badges: number;
  };
  children: ParentChildAnalytics[];
  weekly_family_usage: Array<{
    date: string;
    label: string;
    total_minutes: number;
    by_child: Record<string, number>;
  }>;
  subject_breakdown: Array<{
    subject_slug: string;
    subject: string;
    minutes_7d: number;
    average_mastery: number;
    topics_tracked: number;
  }>;
  live_feed: Array<{
    id: string;
    child_id: string;
    child_name: string;
    event_kind: "activity" | "quiz" | "reward";
    title: string;
    detail: string;
    subject_slug: string;
    timestamp: string;
  }>;
  insights: Array<{
    kind: "live" | "strength" | "focus" | "trend";
    title: string;
    body: string;
  }>;
}

const STORAGE_KEYS = {
  parentAccess: "mindgrow_parent_access",
  childAccess: "mindgrow_child_access",
  activeChild: "mindgrow_active_child",
  parentUser: "mindgrow_parent_user",
};

export function saveParentSession(access: string, user: UserAccount) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEYS.parentAccess, access);
  localStorage.setItem(STORAGE_KEYS.parentUser, JSON.stringify(user));
}

export function saveChildSession(access: string, child: ChildProfile) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEYS.childAccess, access);
  localStorage.setItem(STORAGE_KEYS.activeChild, JSON.stringify(child));
}

export function getParentToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STORAGE_KEYS.parentAccess);
}

export function getChildToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STORAGE_KEYS.childAccess);
}

export function getStoredActiveChild(): ChildProfile | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(STORAGE_KEYS.activeChild);
  return raw ? (JSON.parse(raw) as ChildProfile) : null;
}

export function getStoredParentUser(): UserAccount | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(STORAGE_KEYS.parentUser);
  return raw ? (JSON.parse(raw) as UserAccount) : null;
}

export function clearAllSessions() {
  if (typeof window === "undefined") return;
  Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      body.detail ||
      (typeof body === "object" ? Object.values(body).flat().join(" ") : "") ||
      `Request failed (${res.status})`;
    const err = new Error(message) as Error & { code?: string; status?: number };
    err.code = body.code;
    err.status = res.status;
    throw err;
  }
  return res.json() as Promise<T>;
}
