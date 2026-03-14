import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { ApiResponse } from "@/types";
import type { Tables } from "@/types/database";

type NotificationItem = {
  id: string;
  message: string;
  type: "transaction" | "team" | "security";
  isRead: boolean;
  createdAt: string;
};

type NotificationPayload = {
  items: NotificationItem[];
  unreadCount: number;
};

function jsonResponse<T>(status: number, payload: ApiResponse<T>) {
  return NextResponse.json(payload, { status });
}

async function getCurrentProfile() {
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { error: "Unauthorized.", profileId: null, businessId: null, supabase };
  }

  const { data: profileData, error: profileError } = await supabase
    .from("users")
    .select("id, business_id")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  const profile = (profileData ?? null) as Pick<Tables<"users">, "business_id" | "id"> | null;

  if (profileError || !profile) {
    return { error: "User profile was not found.", profileId: null, businessId: null, supabase };
  }

  return {
    error: null,
    profileId: profile.id,
    businessId: profile.business_id ?? null,
    supabase,
  };
}

export async function GET() {
  const { error, profileId, businessId, supabase } = await getCurrentProfile();

  if (error || !profileId || !businessId) {
    return jsonResponse<NotificationPayload>(401, {
      success: false,
      data: null,
      error: error ?? "Unauthorized.",
    });
  }

  const [{ data: rows, error: rowsError }, { count, error: countError }] =
    await Promise.all([
      supabase
        .from("notifications")
        .select("id, message, notification_type, status, created_at")
        .eq("business_id", businessId)
        .eq("user_id", profileId)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("business_id", businessId)
        .eq("user_id", profileId)
        .eq("status", "unread"),
    ]);

  if (rowsError || countError) {
    return jsonResponse<NotificationPayload>(500, {
      success: false,
      data: null,
      error: "Unable to load notifications.",
    });
  }

  const notifications = ((rows ?? []) as Array<
    Pick<
      Tables<"notifications">,
      "created_at" | "id" | "message" | "notification_type" | "status"
    >
  >).map((row) => {
    const type = ["transaction", "team", "security"].includes(row.notification_type)
      ? (row.notification_type as "transaction" | "team" | "security")
      : "security";
    return {
      id: row.id,
      message: row.message,
      type,
      isRead: row.status === "read",
      createdAt: row.created_at,
    };
  });

  return jsonResponse<NotificationPayload>(200, {
    success: true,
    data: {
      items: notifications,
      unreadCount: count ?? 0,
    },
    error: null,
  });
}

export async function PATCH() {
  const { error, profileId, businessId, supabase } = await getCurrentProfile();

  if (error || !profileId || !businessId) {
    return jsonResponse<null>(401, {
      success: false,
      data: null,
      error: error ?? "Unauthorized.",
    });
  }

  const now = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("notifications")
    .update({
      read_at: now,
      status: "read",
    } as never)
    .eq("business_id", businessId)
    .eq("user_id", profileId)
    .eq("status", "unread");

  if (updateError) {
    return jsonResponse<null>(500, {
      success: false,
      data: null,
      error: "Unable to mark notifications as read.",
    });
  }

  return jsonResponse<null>(200, {
    success: true,
    data: null,
    error: null,
  });
}
