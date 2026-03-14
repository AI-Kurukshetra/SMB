import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { generateStatementPdf } from "@/lib/statements/pdf";
import type { UserProfileRow } from "@/types";
import type { Tables } from "@/types/database";

const querySchema = z.object({
  account: z.string().optional().nullable(),
  accountId: z.string().uuid("Invalid account id."),
  category: z.string().optional().nullable(),
  from: z.string().optional().nullable(),
  month: z.coerce.number().int().min(1).max(12),
  q: z.string().optional().nullable(),
  to: z.string().optional().nullable(),
  year: z.coerce.number().int().min(2000).max(2100),
});

function toMonthLabel(year: number, month: number) {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function signedAmount(amountCents: number, direction: string) {
  return direction === "inflow" ? amountCents : -Math.abs(amountCents);
}

function normalizeDate(value: string | null | undefined) {
  if (!value) return "";
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

export async function GET(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return new NextResponse("Unauthorized.", { status: 401 });
  }

  const { data: profileData, error: profileError } = await supabase
    .from("users")
    .select("business_id")
    .eq("auth_user_id", user.id)
    .single();

  if (profileError || !profileData) {
    return new NextResponse("Profile not found.", { status: 404 });
  }

  const profile = profileData as Pick<NonNullable<UserProfileRow>, "business_id">;
  if (!profile.business_id) {
    return new NextResponse("Business is not linked.", { status: 400 });
  }

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    account: url.searchParams.get("account"),
    accountId: url.searchParams.get("accountId"),
    category: url.searchParams.get("category"),
    from: url.searchParams.get("from"),
    month: url.searchParams.get("month"),
    q: url.searchParams.get("q"),
    to: url.searchParams.get("to"),
    year: url.searchParams.get("year"),
  });

  if (!parsed.success) {
    return new NextResponse(parsed.error.issues[0]?.message ?? "Invalid statement request.", {
      status: 400,
    });
  }

  const { account: accountFilter, accountId, category, from, month, q, to, year } =
    parsed.data;
  const periodStart = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const periodEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  const fromDate = normalizeDate(from);
  const toDate = normalizeDate(to);

  const [{ data: businessData }, { data: accountData }, { data: categoryRows }] =
    await Promise.all([
    supabase
      .from("businesses")
      .select("display_name")
      .eq("id", profile.business_id)
      .single(),
    supabase
      .from("accounts")
      .select("id, name, account_mask")
      .eq("id", accountId)
      .eq("business_id", profile.business_id)
      .single(),
    supabase
      .from("categories")
      .select("id, name, slug")
      .eq("business_id", profile.business_id),
  ]);

  if (!accountData) {
    return new NextResponse("Account not found.", { status: 404 });
  }

  const accountRow = accountData as Pick<Tables<"accounts">, "account_mask" | "id" | "name">;
  const businessName =
    (businessData as Pick<Tables<"businesses">, "display_name"> | null)?.display_name ??
    "SMB Business";

  const categories = (categoryRows ?? []) as Array<
    Pick<Tables<"categories">, "id" | "name" | "slug">
  >;
  const selectedCategory = categories.find((row) => row.slug === (category ?? "").trim());
  const categoryMap = new Map(categories.map((row) => [row.id, row.name]));

  let txQuery = supabase
    .from("transactions")
    .select(
      "posted_at, description, amount_cents, direction, category_id, account_id, pending, status"
    )
    .eq("business_id", profile.business_id)
    .eq("account_id", accountRow.id)
    .lte("posted_at", periodEnd.toISOString())
    .order("pending", { ascending: false })
    .order("posted_at", { ascending: true });

  if (accountFilter) {
    txQuery = txQuery.eq("account_id", accountFilter);
  }

  if (selectedCategory) {
    txQuery = txQuery.eq("category_id", selectedCategory.id);
  }

  if (fromDate) {
    txQuery = txQuery.gte("posted_at", `${fromDate}T00:00:00.000Z`);
  }

  if (toDate) {
    txQuery = txQuery.lte("posted_at", `${toDate}T23:59:59.999Z`);
  }

  if ((q ?? "").trim()) {
    const safeSearch = (q ?? "").trim().replace(/[%_]/g, "");
    txQuery = txQuery.ilike("description", `%${safeSearch}%`);
  }

  const { data: txRows, error: txError } = await txQuery;

  if (txError) {
    return new NextResponse("Unable to load statement transactions.", { status: 500 });
  }

  const allTransactions = (txRows ?? []) as Array<
    Pick<
      Tables<"transactions">,
      | "account_id"
      | "amount_cents"
      | "category_id"
      | "description"
      | "direction"
      | "pending"
      | "posted_at"
      | "status"
    >
  >;

  let transferRows: Array<
    Pick<
      Tables<"transfers">,
      | "amount_cents"
      | "created_at"
      | "description"
      | "from_account_id"
      | "metadata"
      | "reference"
      | "status"
      | "transfer_rail"
    >
  > = [];

  if (!selectedCategory) {
    let transferQuery = supabase
      .from("transfers")
      .select(
        "from_account_id, created_at, amount_cents, description, metadata, reference, status, transfer_rail"
      )
      .eq("business_id", profile.business_id)
      .eq("from_account_id", accountRow.id)
      .lte("created_at", periodEnd.toISOString())
      .order("created_at", { ascending: true });

    if (accountFilter) {
      transferQuery = transferQuery.eq("from_account_id", accountFilter);
    }

    if (fromDate) {
      transferQuery = transferQuery.gte("created_at", `${fromDate}T00:00:00.000Z`);
    }

    if (toDate) {
      transferQuery = transferQuery.lte("created_at", `${toDate}T23:59:59.999Z`);
    }

    if ((q ?? "").trim()) {
      const safeSearch = (q ?? "").trim().replace(/[%_]/g, "");
      transferQuery = transferQuery.or(
        `description.ilike.%${safeSearch}%,reference.ilike.%${safeSearch}%`
      );
    }

    const { data: transferData } = await transferQuery;
    transferRows = (transferData ?? []) as typeof transferRows;
  }

  const mappedTransferTransactions = transferRows.map((row) => {
    const metadata =
      row.metadata && typeof row.metadata === "object"
        ? (row.metadata as Record<string, string | null>)
        : ({} as Record<string, string | null>);
    const recipientName = metadata.recipient_name?.trim() || null;
    const fallbackDescription = `Transfer ${row.transfer_rail.toUpperCase()}${
      recipientName ? ` to ${recipientName}` : ""
    }`;
    return {
      account_id: row.from_account_id,
      amount_cents: row.amount_cents,
      category_id: null as string | null,
      description: row.description?.trim() || fallbackDescription,
      direction: "outflow",
      pending: row.status === "pending",
      posted_at: row.created_at,
      status: row.status,
    };
  });

  const allRows = [...allTransactions, ...mappedTransferTransactions].sort(
    (a, b) => new Date(a.posted_at).getTime() - new Date(b.posted_at).getTime()
  );

  let openingBalanceCents = 0;
  const statementTransactions: Array<{
    amountCents: number;
    categoryName: string | null;
    date: string;
    description: string;
    direction: "inflow" | "outflow";
    pending: boolean;
  }> = [];

  for (const transaction of allRows) {
    const txDate = new Date(transaction.posted_at);
    const amount = signedAmount(transaction.amount_cents, transaction.direction);
    if (txDate < periodStart) {
      openingBalanceCents += amount;
      continue;
    }
    if (txDate > periodEnd) {
      continue;
    }
    statementTransactions.push({
      amountCents: transaction.amount_cents,
      categoryName: transaction.category_id
        ? categoryMap.get(transaction.category_id) ?? "Uncategorized"
        : "Uncategorized",
      date: transaction.posted_at,
      description: transaction.description,
      direction: transaction.direction === "inflow" ? "inflow" : "outflow",
      pending: Boolean(transaction.pending || transaction.status === "pending"),
    });
  }

  const periodNet = statementTransactions.reduce((sum, transaction) => {
    return sum + signedAmount(transaction.amountCents, transaction.direction);
  }, 0);
  const closingBalanceCents = openingBalanceCents + periodNet;

  const accountLabel = `${accountRow.name} - **** ${accountRow.account_mask ?? "----"}`;
  const monthLabel = toMonthLabel(year, month);
  const pdf = generateStatementPdf({
    accountLabel,
    businessName,
    closingBalanceCents,
    monthLabel,
    openingBalanceCents,
    transactions: statementTransactions,
  });

  const fileName = `statement-${accountRow.name
    .replace(/\s+/g, "-")
    .toLowerCase()}-${year}-${String(month).padStart(2, "0")}.pdf`;

  return new NextResponse(pdf, {
    status: 200,
    headers: {
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Content-Type": "application/pdf",
    },
  });
}
