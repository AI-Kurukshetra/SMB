import { createClient } from "@/lib/supabase/server";
import { TeamPageClient } from "@/components/dashboard/team-page-client";
import { formatTeamRole, normalizeTeamRole, type TeamRole } from "@/lib/team/roles";
import { getCurrentTeamContext } from "@/lib/team/server";
import type { Tables } from "@/types/database";

type TeamMemberListItem = {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  roleLabel: string;
  status: "active" | "invited";
  statusLabel: "Active" | "Invited";
  isOwner: boolean;
};

type TeamMemberRecord = Pick<
  Tables<"team_members">,
  "business_id" | "created_at" | "email" | "full_name" | "id" | "role" | "status" | "user_id"
>;

type UserLookup = Pick<
  Tables<"users">,
  "id" | "legal_first_name" | "legal_last_name" | "work_email"
>;

function getDisplayName(name: string | null | undefined, email: string) {
  const trimmed = name?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : email;
}

async function getInitialTeamMembers(
  supabase: ReturnType<typeof createClient>,
  businessId: string,
  ownerUserId: string | null
) {
  const { data: memberRows, error: memberError } = await supabase
    .from("team_members")
    .select("id, business_id, user_id, email, full_name, role, status, created_at")
    .eq("business_id", businessId)
    .order("created_at", { ascending: true });

  if (memberError && memberError.code !== "42P01") {
    return [] as TeamMemberListItem[];
  }

  const members = (memberRows ?? []) as TeamMemberRecord[];
  const linkedUserIds = Array.from(
    new Set(
      members
        .map((member) => member.user_id)
        .filter((memberId): memberId is string => Boolean(memberId))
    )
  );
  const userMap = new Map<string, UserLookup>();

  if (linkedUserIds.length > 0) {
    const { data: linkedUsers } = await supabase
      .from("users")
      .select("id, legal_first_name, legal_last_name, work_email")
      .in("id", linkedUserIds);

    for (const user of (linkedUsers ?? []) as UserLookup[]) {
      userMap.set(user.id, user);
    }
  }

  const list: TeamMemberListItem[] = members.map((member) => {
    const linkedUser = member.user_id ? userMap.get(member.user_id) : undefined;
    const linkedName =
      linkedUser && (linkedUser.legal_first_name || linkedUser.legal_last_name)
        ? `${linkedUser.legal_first_name ?? ""} ${linkedUser.legal_last_name ?? ""}`.trim()
        : null;
    const normalizedRole = normalizeTeamRole(member.role);
    const isOwner =
      normalizedRole === "owner" ||
      (ownerUserId !== null && member.user_id === ownerUserId);
    const role = isOwner ? "owner" : normalizedRole;
    const status = member.status === "active" ? "active" : "invited";

    return {
      id: member.id,
      name: getDisplayName(member.full_name ?? linkedName, member.email),
      email: member.email,
      role,
      roleLabel: formatTeamRole(role),
      status,
      statusLabel: status === "active" ? "Active" : "Invited",
      isOwner,
    };
  });

  if (
    ownerUserId &&
    !list.some((member) => member.isOwner || member.role === "owner")
  ) {
    const { data: ownerDataRaw } = await supabase
      .from("users")
      .select("id, legal_first_name, legal_last_name, work_email")
      .eq("id", ownerUserId)
      .maybeSingle();
    const ownerData = (ownerDataRaw ?? null) as UserLookup | null;

    if (ownerData?.work_email) {
      const ownerName = `${ownerData.legal_first_name ?? ""} ${
        ownerData.legal_last_name ?? ""
      }`.trim();

      list.push({
        id: `owner-${ownerData.id}`,
        name: getDisplayName(ownerName, ownerData.work_email),
        email: ownerData.work_email,
        role: "owner",
        roleLabel: "Owner",
        status: "active",
        statusLabel: "Active",
        isOwner: true,
      });
    }
  }

  list.sort((a, b) => {
    if (a.role === "owner" && b.role !== "owner") return -1;
    if (a.role !== "owner" && b.role === "owner") return 1;
    return a.name.localeCompare(b.name);
  });

  return list;
}

export default async function TeamPage() {
  const supabase = createClient();
  const current = await getCurrentTeamContext(supabase);
  const businessId = current.businessId;

  let ownerUserId: string | null = null;
  let businessName: string | null = null;
  let initialMembers: TeamMemberListItem[] = [];

  if (businessId) {
    const { data: businessDataRaw } = await supabase
      .from("businesses")
      .select("display_name, owner_user_id")
      .eq("id", businessId)
      .maybeSingle();
    const businessData = (businessDataRaw ?? null) as Pick<
      Tables<"businesses">,
      "display_name" | "owner_user_id"
    > | null;

    businessName = businessData?.display_name ?? null;
    ownerUserId = businessData?.owner_user_id ?? null;
    initialMembers = await getInitialTeamMembers(supabase, businessId, ownerUserId);
  }

  return (
    <TeamPageClient
      businessLinked={Boolean(businessId)}
      businessName={businessName}
      currentRole={current.role}
      initialMembers={initialMembers}
    />
  );
}
