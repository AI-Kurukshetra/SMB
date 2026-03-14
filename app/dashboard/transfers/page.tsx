import { createClient } from "@/lib/supabase/server";
import { TransfersPageClient } from "@/components/dashboard/transfers-page-client";
import type { BusinessDisplayRow, UserProfileRow } from "@/types";
import type { Tables } from "@/types/database";

type AccountOption = {
  accountMask: string | null;
  accountType: string;
  availableBalanceCents: number;
  id: string;
  name: string;
};

type RecipientOption = {
  accountMask: string | null;
  bankAddress: string | null;
  bankName: string | null;
  deliveryMethod: "ach" | "wire";
  id: string;
  name: string;
  routingNumber: string | null;
};

type TransferHistoryItem = {
  accountName: string;
  amountCents: number;
  createdAt: string;
  id: string;
  memo: string | null;
  recipientName: string;
  reference: string | null;
  status: "pending" | "completed" | "failed";
  transferType: "ach" | "wire";
};

export default async function TransfersPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profileData } = await supabase
    .from("users")
    .select("business_id")
    .eq("auth_user_id", user.id)
    .single();

  const profile = profileData as UserProfileRow;
  const businessId = profile?.business_id ?? null;
  let business: BusinessDisplayRow = null;
  let accounts: AccountOption[] = [];
  let recipients: RecipientOption[] = [];
  let history: TransferHistoryItem[] = [];

  if (businessId) {
    const [
      { data: businessData },
      { data: accountsData },
      { data: recipientsData },
      { data: transfersData },
    ] = await Promise.all([
      supabase
        .from("businesses")
        .select("display_name, legal_name")
        .eq("id", businessId)
        .single(),
      supabase
        .from("accounts")
        .select("id, name, account_type, available_balance_cents, account_mask")
        .eq("business_id", businessId)
        .in("status", ["active", "pending"])
        .in("account_type", ["checking", "savings"])
        .order("is_primary", { ascending: false })
        .order("opened_at", { ascending: false }),
      supabase
        .from("recipients")
        .select("id, name, delivery_method, bank_name, routing_number, account_mask, metadata")
        .eq("business_id", businessId)
        .eq("status", "active")
        .order("name", { ascending: true }),
      supabase
        .from("transfers")
        .select("id, from_account_id, recipient_id, amount_cents, status, transfer_rail, description, created_at, reference")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(12),
    ]);

    business = businessData as BusinessDisplayRow;

    accounts = ((accountsData ?? []) as Array<
      Pick<
        Tables<"accounts">,
        "account_mask" | "account_type" | "available_balance_cents" | "id" | "name"
      >
    >).map((account) => ({
      accountMask: account.account_mask,
      accountType: account.account_type,
      availableBalanceCents: account.available_balance_cents,
      id: account.id,
      name: account.name,
    }));

    recipients = ((recipientsData ?? []) as Array<
      Pick<
        Tables<"recipients">,
        "account_mask" | "bank_name" | "delivery_method" | "id" | "metadata" | "name" | "routing_number"
      >
    >).map((recipient) => {
      const metadata =
        recipient.metadata && typeof recipient.metadata === "object"
          ? (recipient.metadata as Record<string, string | null>)
          : ({} as Record<string, string | null>);

      return {
        accountMask: recipient.account_mask,
        bankAddress: metadata.bank_address ?? null,
        bankName: recipient.bank_name,
        deliveryMethod: recipient.delivery_method === "wire" ? "wire" : "ach",
        id: recipient.id,
        name: recipient.name,
        routingNumber: recipient.routing_number,
      };
    });

    const accountMap = new Map(accounts.map((account) => [account.id, account.name]));
    const recipientMap = new Map(
      recipients.map((recipient) => [recipient.id, recipient.name])
    );

    history = ((transfersData ?? []) as Array<
      Pick<
        Tables<"transfers">,
        | "amount_cents"
        | "created_at"
        | "description"
        | "from_account_id"
        | "id"
        | "recipient_id"
        | "reference"
        | "status"
        | "transfer_rail"
      >
    >).map((transfer) => ({
      accountName: accountMap.get(transfer.from_account_id) ?? "Unknown account",
      amountCents: transfer.amount_cents,
      createdAt: transfer.created_at,
      id: transfer.id,
      memo: transfer.description,
      recipientName:
        (transfer.recipient_id ? recipientMap.get(transfer.recipient_id) : null) ??
        "Recipient",
      reference: transfer.reference,
      status: (["completed", "failed"].includes(transfer.status)
        ? transfer.status
        : "pending") as "pending" | "completed" | "failed",
      transferType: (transfer.transfer_rail === "wire" ? "wire" : "ach") as
        | "ach"
        | "wire",
    }));
  }

  return (
    <TransfersPageClient
      accounts={accounts}
      businessLinked={Boolean(businessId)}
      businessName={business?.display_name ?? null}
      history={history}
      recipients={recipients}
    />
  );
}
