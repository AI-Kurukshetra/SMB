import type { Tables } from "./database";

export type ApiResponse<T> = {
  success: boolean;
  data: T | null;
  error: string | null;
  meta?: {
    page?: number;
    total?: number;
  };
};

/** Profile row from users table (select subset). Null when no row. */
export type UserProfileRow = Pick<
  Tables<"users">,
  "id" | "legal_first_name" | "legal_last_name" | "work_email" | "business_id"
> | null;

/** Business row subset for display. Null when no row. */
export type BusinessDisplayRow = Pick<
  Tables<"businesses">,
  "display_name" | "legal_name"
> | null;