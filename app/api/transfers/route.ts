import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createNotificationForBusiness } from "@/lib/notifications/server";
import type { ApiResponse, UserProfileRow } from "@/types";
import type { Tables, TablesInsert } from "@/types/database";

const amountPattern = /^\d+(?:\.\d{1,2})?$/;

const recipientDetailsSchema = z.object({
  accountNumber: z
    .string()
    .trim()
    .min(4, "Account number must be at least 4 digits.")
    .max(34, "Account number must be 34 digits or fewer."),
  bankAddress: z
    .string()
    .trim()
    .max(160, "Bank address must be 160 characters or fewer.")
    .optional()
    .nullable(),
  bankName: z
    .string()
    .trim()
    .max(80, "Bank name must be 80 characters or fewer.")
    .optional()
    .nullable(),
  name: z
    .string()
    .trim()
    .min(2, "Recipient name must be at least 2 characters.")
    .max(80, "Recipient name must be 80 characters or fewer."),
  routingNumber: z
    .string()
    .trim()
    .min(5, "Routing number must be at least 5 digits.")
    .max(12, "Routing number must be 12 digits or fewer."),
});

const createTransferSchema = z
  .object({
    amount: z
      .string()
      .trim()
      .refine((value) => amountPattern.test(value), "Enter a valid amount."),
    fromAccountId: z.string().uuid("Choose a valid source account."),
    memo: z
      .string()
      .trim()
      .max(140, "Memo must be 140 characters or fewer.")
      .optional()
      .nullable(),
    recipient: recipientDetailsSchema.optional(),
    recipientId: z.string().uuid().optional().nullable(),
    recipientMode: z.enum(["existing", "new"]),
    transferType: z.enum(["ach", "wire"]),
  })
  .superRefine((value, ctx) => {
    if (value.recipientMode === "existing" && !value.recipientId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Choose a saved recipient.",
        path: ["recipientId"],
      });
    }

    if (value.recipientMode === "new" && !value.recipient) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter recipient details.",
        path: ["recipient"],
      });
    }

    if (
      value.transferType === "wire" &&
      value.recipientMode === "new" &&
      !value.recipient?.bankAddress?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Bank address is required for wire transfers.",
        path: ["recipient", "bankAddress"],
      });
    }
  });

type RecipientLookup = Pick<
  Tables<"recipients">,
  "account_mask" | "bank_name" | "id" | "metadata" | "name" | "routing_number"
>;

type AccountLookup = Pick<Tables<"accounts">, "id" | "name">;

type TransferCreateResponse = {
  recipientId: string | null;
  status: "pending" | "completed" | "failed";
  transferId: string;
};

function jsonResponse<T>(status: number, payload: ApiResponse<T>) {
  return NextResponse.json(payload, { status });
}

function toAmountCents(value: string) {
  return Math.round(Number(value) * 100);
}

function maskAccountNumber(value: string) {
  return value.replace(/\s+/g, "").slice(-4);
}

function buildReference(transferType: "ach" | "wire") {
  return `${transferType.toUpperCase()}-${Date.now().toString().slice(-8)}`;
}

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(cents / 100);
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

export async function POST(request: Request) {
  const { error, profile, supabase } = await getCurrentProfile();

  if (error || !profile) {
    return jsonResponse<TransferCreateResponse>(401, {
      success: false,
      data: null,
      error: error ?? "Unauthorized.",
    });
  }

  if (!profile.business_id) {
    return jsonResponse<TransferCreateResponse>(400, {
      success: false,
      data: null,
      error: "Link a business before sending money.",
    });
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return jsonResponse<TransferCreateResponse>(400, {
      success: false,
      data: null,
      error: "Invalid request body.",
    });
  }

  const parsed = createTransferSchema.safeParse(payload);

  if (!parsed.success) {
    return jsonResponse<TransferCreateResponse>(400, {
      success: false,
      data: null,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    });
  }

  const transferInput = parsed.data;
  const amountCents = toAmountCents(transferInput.amount);

  if (amountCents <= 0) {
    return jsonResponse<TransferCreateResponse>(400, {
      success: false,
      data: null,
      error: "Transfer amount must be greater than zero.",
    });
  }

  const { data: sourceAccountData, error: accountError } = await supabase
    .from("accounts")
    .select("id, name")
    .eq("id", transferInput.fromAccountId)
    .eq("business_id", profile.business_id)
    .single();

  if (accountError || !sourceAccountData) {
    return jsonResponse<TransferCreateResponse>(404, {
      success: false,
      data: null,
      error: "The selected source account was not found.",
    });
  }

  const sourceAccount = sourceAccountData as AccountLookup;

  let recipientId: string | null = null;
  let recipientName = "";
  let recipientBankName: string | null = null;
  let recipientRoutingNumber: string | null = null;
  let recipientAccountMask: string | null = null;
  let recipientBankAddress: string | null = null;

  if (transferInput.recipientMode === "existing") {
    const existingRecipientId = transferInput.recipientId as string;
    const { data: recipientData, error: recipientError } = await supabase
      .from("recipients")
      .select("id, name, bank_name, routing_number, account_mask, metadata")
      .eq("id", existingRecipientId)
      .eq("business_id", profile.business_id)
      .single();

    if (recipientError || !recipientData) {
      return jsonResponse<TransferCreateResponse>(404, {
        success: false,
        data: null,
        error: "The selected recipient was not found.",
      });
    }

    const recipient = recipientData as RecipientLookup;
    const metadata =
      recipient.metadata && typeof recipient.metadata === "object"
        ? (recipient.metadata as Record<string, string | null>)
        : ({} as Record<string, string | null>);

    recipientId = recipient.id;
    recipientName = recipient.name;
    recipientBankName = recipient.bank_name;
    recipientRoutingNumber = recipient.routing_number;
    recipientAccountMask = recipient.account_mask;
    recipientBankAddress = metadata.bank_address ?? null;
  } else {
    const recipientInput = transferInput.recipient!;
    const recipientInsert: TablesInsert<"recipients"> = {
      account_mask: maskAccountNumber(recipientInput.accountNumber),
      bank_name: recipientInput.bankName?.trim() || null,
      business_id: profile.business_id,
      created_by: profile.id,
      delivery_method: transferInput.transferType,
      metadata: {
        bank_address: recipientInput.bankAddress?.trim() || null,
      },
      name: recipientInput.name,
      routing_number: recipientInput.routingNumber,
      status: "active",
    };

    const { data: recipientData, error: recipientError } = await supabase
      .from("recipients")
      .upsert(recipientInsert as never, {
        onConflict: "business_id,name",
      })
      .select("id, name, bank_name, routing_number, account_mask, metadata")
      .single();

    if (recipientError || !recipientData) {
      return jsonResponse<TransferCreateResponse>(400, {
        success: false,
        data: null,
        error: "Unable to save the recipient.",
      });
    }

    const recipient = recipientData as RecipientLookup;
    const metadata =
      recipient.metadata && typeof recipient.metadata === "object"
        ? (recipient.metadata as Record<string, string | null>)
        : ({} as Record<string, string | null>);

    recipientId = recipient.id;
    recipientName = recipient.name;
    recipientBankName = recipient.bank_name;
    recipientRoutingNumber = recipient.routing_number;
    recipientAccountMask = recipient.account_mask;
    recipientBankAddress = metadata.bank_address ?? null;
  }

  if (transferInput.transferType === "wire" && !recipientBankAddress) {
    return jsonResponse<TransferCreateResponse>(400, {
      success: false,
      data: null,
      error: "Bank address is required for wire transfers.",
    });
  }

  const transferInsert: TablesInsert<"transfers"> = {
    amount_cents: amountCents,
    business_id: profile.business_id,
    description: transferInput.memo?.trim() || null,
    from_account_id: sourceAccount.id,
    initiated_by: profile.id,
    metadata: {
      recipient_account_mask: recipientAccountMask,
      recipient_bank_address: recipientBankAddress,
      recipient_bank_name: recipientBankName,
      recipient_name: recipientName,
      recipient_routing_number: recipientRoutingNumber,
      source_account_name: sourceAccount.name,
    },
    recipient_id: recipientId,
    reference: buildReference(transferInput.transferType),
    status: "pending",
    transfer_rail: transferInput.transferType,
    transfer_type: transferInput.transferType,
  };

  const { data: transferData, error: transferError } = await supabase
    .from("transfers")
    .insert(transferInsert as never)
    .select("id, status")
    .single();

  if (transferError || !transferData) {
    return jsonResponse<TransferCreateResponse>(400, {
      success: false,
      data: null,
      error: "Unable to create the transfer.",
    });
  }

  const createdTransfer = transferData as Pick<Tables<"transfers">, "id" | "status">;

  try {
    await createNotificationForBusiness(supabase as never, {
      businessId: profile.business_id,
      message: `${transferInput.transferType.toUpperCase()} of ${formatCurrency(
        amountCents
      )} created.`,
      type: "transaction",
    });
  } catch {
    // Notification delivery is non-blocking for transfer creation.
  }

  return jsonResponse<TransferCreateResponse>(200, {
    success: true,
    data: {
      recipientId,
      status: "pending",
      transferId: createdTransfer.id,
    },
    error: null,
  });
}
