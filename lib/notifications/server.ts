import type { Tables, TablesInsert } from "@/types/database";

type NotificationType = "transaction" | "team" | "security";

type SupabaseServerClient = {
  from: (table: "users" | "notifications") => {
    select: (columns: string) => {
      eq: (column: string, value: string) => Promise<{
        data: Array<Pick<Tables<"users">, "id">> | null;
        error: { message?: string } | null;
      }>;
    };
    insert: (values: unknown) => Promise<{ error: { message?: string } | null }>;
  };
};

function buildTitle(type: NotificationType) {
  switch (type) {
    case "team":
      return "Team update";
    case "security":
      return "Security update";
    default:
      return "Transaction update";
  }
}

export async function createNotificationForUsers(
  supabase: SupabaseServerClient,
  params: {
    businessId: string;
    userIds: string[];
    message: string;
    type: NotificationType;
  }
) {
  if (params.userIds.length === 0) return;

  const rows: TablesInsert<"notifications">[] = params.userIds.map((userId) => ({
    business_id: params.businessId,
    delivery_channel: "in_app",
    message: params.message,
    notification_type: params.type,
    read_at: null,
    severity: params.type === "security" ? "warning" : "info",
    sent_at: new Date().toISOString(),
    status: "unread",
    title: buildTitle(params.type),
    user_id: userId,
  }));

  const { error } = await supabase.from("notifications").insert(rows as never);
  if (error) {
    throw new Error(error.message ?? "Unable to create notifications.");
  }
}

export async function createNotificationForBusiness(
  supabase: SupabaseServerClient,
  params: {
    businessId: string;
    message: string;
    type: NotificationType;
  }
) {
  const { data: users, error } = await supabase
    .from("users")
    .select("id")
    .eq("business_id", params.businessId);

  if (error) {
    throw new Error(error.message ?? "Unable to load business users.");
  }

  const userIds = (users ?? []).map((row) => row.id);
  await createNotificationForUsers(supabase, {
    businessId: params.businessId,
    message: params.message,
    type: params.type,
    userIds,
  });
}

