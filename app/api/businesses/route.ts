import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ApiResponse, UserProfileRow } from "@/types";
import type { Tables, TablesInsert } from "@/types/database";

const createBusinessSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Business display name must be at least 2 characters.")
    .max(80, "Business display name must be 80 characters or fewer."),
  legalName: z
    .string()
    .trim()
    .min(2, "Legal business name must be at least 2 characters.")
    .max(120, "Legal business name must be 120 characters or fewer."),
  accountName: z
    .string()
    .trim()
    .min(2, "Account name must be at least 2 characters.")
    .max(64, "Account name must be 64 characters or fewer.")
    .optional()
    .or(z.literal("")),
  accountType: z.enum(["checking", "savings"]).optional(),
});

type SetupResponse = {
  accountId: string | null;
  businessId: string;
};

function jsonResponse<T>(status: number, payload: ApiResponse<T>) {
  return NextResponse.json(payload, { status });
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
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

async function buildUniqueSlug(
  supabase: ReturnType<typeof createClient>,
  baseValue: string
) {
  const baseSlug = slugify(baseValue) || "business";
  let attempt = 0;

  while (attempt < 10) {
    const candidate =
      attempt === 0 ? baseSlug : `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}`;
    const { data } = await supabase
      .from("businesses")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();

    if (!data) {
      return candidate;
    }

    attempt += 1;
  }

  return `${baseSlug}-${Date.now().toString().slice(-6)}`;
}

export async function POST(request: Request) {
  const { error, profile, supabase } = await getCurrentProfile();

  if (error || !profile) {
    return jsonResponse<SetupResponse>(401, {
      success: false,
      data: null,
      error: error ?? "Unauthorized.",
    });
  }

  if (profile.business_id) {
    return jsonResponse<SetupResponse>(409, {
      success: false,
      data: null,
      error: "A business is already linked to this user.",
    });
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return jsonResponse<SetupResponse>(400, {
      success: false,
      data: null,
      error: "Invalid request body.",
    });
  }

  const parsed = createBusinessSchema.safeParse(payload);

  if (!parsed.success) {
    return jsonResponse<SetupResponse>(400, {
      success: false,
      data: null,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    });
  }

  const displayName = parsed.data.displayName;
  const legalName = parsed.data.legalName;
  const accountName = parsed.data.accountName?.trim() || "";
  const accountType = parsed.data.accountType ?? "checking";
  const slug = await buildUniqueSlug(supabase, displayName);
  const businessId = randomUUID();

  const businessInsert: TablesInsert<"businesses"> = {
    id: businessId,
    display_name: displayName,
    legal_name: legalName,
    owner_user_id: profile.id,
    slug,
  };

  const { error: businessError } = await supabase
    .from("businesses")
    .insert(businessInsert as never)

  if (businessError) {
    return jsonResponse<SetupResponse>(400, {
      success: false,
      data: null,
      error:
        process.env.NODE_ENV !== "production"
          ? businessError.message
          : "Unable to create the business.",
    });
  }

  const { error: userUpdateError } = await supabase
    .from("users")
    .update({
      business_id: businessId,
    } as never)
    .eq("id", profile.id);

  if (userUpdateError) {
    return jsonResponse<SetupResponse>(400, {
      success: false,
      data: null,
      error: "Business was created but could not be linked to your user.",
    });
  }

  let accountId: string | null = null;

  if (accountName) {
    const accountInsert: TablesInsert<"accounts"> = {
      account_mask: generateAccountMask(),
      account_type: accountType,
      business_id: businessId,
      created_by: profile.id,
      is_primary: true,
      name: accountName,
      status: "active",
    };

    const { data: createdAccount, error: accountError } = await supabase
      .from("accounts")
      .insert(accountInsert as never)
      .select("id")
      .single();

    if (accountError) {
      return jsonResponse<SetupResponse>(400, {
        success: false,
        data: null,
        error: "Business was linked, but the first account could not be created.",
      });
    }

    accountId = (createdAccount as Pick<Tables<"accounts">, "id"> | null)?.id ?? null;
  }

  return jsonResponse<SetupResponse>(200, {
    success: true,
    data: {
      accountId,
      businessId,
    },
    error: null,
  });
}
