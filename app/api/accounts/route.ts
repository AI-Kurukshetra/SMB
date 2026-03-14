import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ApiResponse, UserProfileRow } from "@/types";
import type { Tables, TablesInsert } from "@/types/database";

const createAccountSchema = z.object({
  accountType: z.enum(["checking", "savings"]),
  name: z
    .string()
    .trim()
    .min(2, "Account name must be at least 2 characters.")
    .max(64, "Account name must be 64 characters or fewer."),
});

type AccountListItem = Pick<
  Tables<"accounts">,
  | "id"
  | "account_mask"
  | "account_type"
  | "available_balance_cents"
  | "business_id"
  | "created_at"
  | "name"
  | "status"
>;

function jsonResponse<T>(
  status: number,
  payload: ApiResponse<T>
) {
  return NextResponse.json(payload, { status });
}

function generateAccountMask() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

async function getCurrentProfile() {
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { error: "Unauthorized.", profile: null, supabase };
  }

  const { data: profileData, error: profileError } = await supabase
    .from("users")
    .select("id, business_id")
    .eq("auth_user_id", user.id)
    .single();

  if (profileError || !profileData) {
    return { error: "User profile was not found.", profile: null, supabase };
  }

  return {
    error: null,
    profile: profileData as Pick<NonNullable<UserProfileRow>, "business_id" | "id">,
    supabase,
  };
}

export async function GET() {
  const { error, profile, supabase } = await getCurrentProfile();

  if (error || !profile) {
    return jsonResponse<AccountListItem[]>(401, {
      success: false,
      data: null,
      error: error ?? "Unauthorized.",
    });
  }

  if (!profile.business_id) {
    return jsonResponse<AccountListItem[]>(200, {
      success: true,
      data: [],
      error: null,
    });
  }

  const { data, error: accountsError } = await supabase
    .from("accounts")
    .select(
      "id, account_mask, account_type, available_balance_cents, business_id, created_at, name, status"
    )
    .eq("business_id", profile.business_id)
    .in("account_type", ["checking", "savings"])
    .order("is_primary", { ascending: false })
    .order("opened_at", { ascending: false });

  if (accountsError) {
    return jsonResponse<AccountListItem[]>(500, {
      success: false,
      data: null,
      error: "Unable to load accounts.",
    });
  }

  return jsonResponse<AccountListItem[]>(200, {
    success: true,
    data: (data ?? []) as AccountListItem[],
    error: null,
  });
}

export async function POST(request: Request) {
  const { error, profile, supabase } = await getCurrentProfile();

  if (error || !profile) {
    return jsonResponse<AccountListItem>(401, {
      success: false,
      data: null,
      error: error ?? "Unauthorized.",
    });
  }

  if (!profile.business_id) {
    return jsonResponse<AccountListItem>(400, {
      success: false,
      data: null,
      error: "Link a business before creating an account.",
    });
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return jsonResponse<AccountListItem>(400, {
      success: false,
      data: null,
      error: "Invalid request body.",
    });
  }

  const parsed = createAccountSchema.safeParse(payload);

  if (!parsed.success) {
    return jsonResponse<AccountListItem>(400, {
      success: false,
      data: null,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    });
  }

  const { accountType, name } = parsed.data;
  const accountInsert: TablesInsert<"accounts"> = {
    account_mask: generateAccountMask(),
    account_type: accountType,
    business_id: profile.business_id,
    created_by: profile.id,
    name,
    status: "active",
  };

  const { data: createdAccount, error: createError } = await supabase
    .from("accounts")
    .insert(accountInsert as never)
    .select(
      "id, account_mask, account_type, available_balance_cents, business_id, created_at, name, status"
    )
    .single();

  if (createError) {
    const message =
      createError.code === "23505"
        ? "An account with this name already exists for your business."
        : createError.code === "42501" || createError.message?.includes("row-level security")
          ? "You don't have permission to create accounts for this business. Make sure your user is linked to the business."
          : createError.message ?? "Unable to create the account.";

    return jsonResponse<AccountListItem>(400, {
      success: false,
      data: null,
      error: message,
    });
  }

  return jsonResponse<AccountListItem>(200, {
    success: true,
    data: createdAccount as AccountListItem,
    error: null,
  });
}
