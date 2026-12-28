export interface User {
  id: string;
  auth_id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: "admin" | "parent" | "child";
  status: "active" | "inactive" | "pending";
  created_at: string;
  grade_level?: string;
  parent_id?: string | number | null;
  child_age?: number;
  avatar?: string;
  equipped_border?: string | null;
  last_login_ip?: string;
  last_login_city?: string;
  last_login_country?: string;
  last_logout_ip?: string;
  last_logout_city?: string;
  last_logout_country?: string;
  last_logout_at?: string;
  latitude?: number;
  longitude?: number;
  last_active_at?: string;
}

export type PlanOption = { id: number; name: string; price: string | number; billing_interval: string };

const ONLINE_THRESHOLD_MS = 5 * 60 * 1000;

export const isOnline = (u: User) =>
  !!u.last_active_at && Date.now() - new Date(u.last_active_at).getTime() < ONLINE_THRESHOLD_MS;
