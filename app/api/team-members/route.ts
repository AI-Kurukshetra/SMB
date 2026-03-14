import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createNotificationForBusiness } from "@/lib/notifications/server";
import { canInviteMembers, formatTeamRole, normalizeTeamRole, type TeamRole } from "@/lib/team/roles";
import { getCurrentTeamContext } from "@/lib/team/server";
import type { ApiResponse } from "@/types";
import type { Tables, TablesInsert } from "@/types/database";

const inviteSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  fullName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(120, "Name must be 120 characters or fewer.")
    .optional()
    .nullable(),
  role: z.enum(["owner", "admin", "member", "view_only"]),
});

const removeSchema = z.object({
  memberId: z.string().uuid("Invalid member id."),
});

type TeamMemberRecord = Pick<
  Tables<"team_members">,
  "accepted_at" | "business_id" | "created_at" | "email" | "full_name" | "id" | "role" | "status" | "user_id"
>;

type UserLookup = Pick<
  Tables<"users">,
  "business_id" | "id" | "legal_first_name" | "legal_last_name" | "work_email"
>;
type BusinessOwnerLookup = Pick<Tables<"businesses">, "owner_user_id">;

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

function jsonResponse<T>(status: number, payload: ApiResponse<T>) {
  return NextResponse.json(payload, { status });
}

function toDisplayName(name: string | null | undefined, fallbackEmail: string) {
  const trimmedName = name?.trim();
  return trimmedName && trimmedName.length > 0 ? trimmedName : fallbackEmail;
}

function getBaseUrl(request: Request) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (appUrl) return appUrl.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

async function buildTeamMembersList(
  supabase: ReturnType<typeof createClient>,
  businessId: string,
  ownerUserId: string | null
) {
  const { data: membershipRows, error: membershipError } = await supabase
    .from("team_members")
    .select("id, business_id, user_id, email, full_name, role, status, accepted_at, created_at")
    .eq("business_id", businessId)
    .order("created_at", { ascending: true });

  if (membershipError && membershipError.code !== "42P01") {
    throw new Error(membershipError.message || "Unable to load team members.");
  }

  const memberships = (membershipRows ?? []) as TeamMemberRecord[];
  const userIds = memberships
    .map((member) => member.user_id)
    .filter((value): value is string => Boolean(value));

  const uniqueUserIds = Array.from(new Set(userIds));
  const userMap = new Map<string, UserLookup>();

  if (uniqueUserIds.length > 0) {
    const { data: userRows } = await supabase
      .from("users")
      .select("id, legal_first_name, legal_last_name, work_email, business_id")
      .in("id", uniqueUserIds);

    for (const user of (userRows ?? []) as UserLookup[]) {
      userMap.set(user.id, user);
    }
  }

  const list: TeamMemberListItem[] = memberships.map((member) => {
    const linkedUser = member.user_id ? userMap.get(member.user_id) : undefined;
    const fallbackName =
      linkedUser && (linkedUser.legal_first_name || linkedUser.legal_last_name)
        ? `${linkedUser.legal_first_name ?? ""} ${linkedUser.legal_last_name ?? ""}`.trim()
        : null;
    const role = normalizeTeamRole(member.role);
    const isOwner = role === "owner" || (ownerUserId !== null && member.user_id === ownerUserId);
    const finalRole: TeamRole = isOwner ? "owner" : role;
    const finalStatus: "active" | "invited" =
      member.status === "active" ? "active" : "invited";

    return {
      id: member.id,
      name: toDisplayName(member.full_name ?? fallbackName, member.email),
      email: member.email,
      role: finalRole,
      roleLabel: formatTeamRole(finalRole),
      status: finalStatus,
      statusLabel: finalStatus === "active" ? "Active" : "Invited",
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
        name: toDisplayName(ownerName, ownerData.work_email),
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

async function getBusinessContext(supabase: ReturnType<typeof createClient>) {
  const current = await getCurrentTeamContext(supabase);
  if (!current.user || !current.profileId) {
    return { error: "Unauthorized.", status: 401 as const, current: null, ownerUserId: null };
  }
  if (!current.businessId) {
    return {
      error: "Link a business before managing team members.",
      status: 400 as const,
      current,
      ownerUserId: null,
    };
  }

  const { data: businessDataRaw, error: businessError } = await supabase
    .from("businesses")
    .select("owner_user_id")
    .eq("id", current.businessId)
    .maybeSingle();
  const businessData = (businessDataRaw ?? null) as BusinessOwnerLookup | null;

  if (businessError || !businessData) {
    return {
      error: "Business not found.",
      status: 404 as const,
      current,
      ownerUserId: null,
    };
  }

  return {
    error: null,
    status: 200 as const,
    current,
    ownerUserId: businessData.owner_user_id ? String(businessData.owner_user_id) : null,
  };
}

export async function GET() {
  const supabase = createClient();
  const context = await getBusinessContext(supabase);

  if (context.error || !context.current?.businessId) {
    return jsonResponse<TeamMemberListItem[]>(context.status, {
      success: false,
      data: null,
      error: context.error,
    });
  }

  try {
    const members = await buildTeamMembersList(
      supabase,
      context.current.businessId,
      context.ownerUserId
    );
    return jsonResponse<TeamMemberListItem[]>(200, {
      success: true,
      data: members,
      error: null,
    });
  } catch (error) {
    return jsonResponse<TeamMemberListItem[]>(500, {
      success: false,
      data: null,
      error: error instanceof Error ? error.message : "Unable to load team members.",
    });
  }
}

export async function POST(request: Request) {
  const supabase = createClient();
  const context = await getBusinessContext(supabase);

  if (context.error || !context.current?.businessId || !context.current.profileId) {
    return jsonResponse<TeamMemberListItem[]>(context.status, {
      success: false,
      data: null,
      error: context.error,
    });
  }

  if (!canInviteMembers(context.current.role)) {
    return jsonResponse<TeamMemberListItem[]>(403, {
      success: false,
      data: null,
      error: "Only owner or admin users can invite team members.",
    });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse<TeamMemberListItem[]>(400, {
      success: false,
      data: null,
      error: "Invalid request body.",
    });
  }

  const parsed = inviteSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonResponse<TeamMemberListItem[]>(400, {
      success: false,
      data: null,
      error: parsed.error.issues[0]?.message ?? "Invalid invite payload.",
    });
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const role = parsed.data.role;
  if (role === "owner" && context.current.role !== "owner") {
    return jsonResponse<TeamMemberListItem[]>(403, {
      success: false,
      data: null,
      error: "Only the current owner can assign the owner role.",
    });
  }

  if (role === "owner" && context.ownerUserId) {
    return jsonResponse<TeamMemberListItem[]>(400, {
      success: false,
      data: null,
      error: "This business already has an owner.",
    });
  }

  const { data: existingUserRaw, error: existingUserError } = await supabase
    .from("users")
    .select("id, business_id, legal_first_name, legal_last_name, work_email")
    .eq("work_email", normalizedEmail)
    .maybeSingle();
  const existingUser = (existingUserRaw ?? null) as UserLookup | null;

  if (existingUserError && existingUserError.code !== "PGRST116") {
    return jsonResponse<TeamMemberListItem[]>(500, {
      success: false,
      data: null,
      error: "Unable to validate invite email.",
    });
  }

  if (existingUser?.business_id && existingUser.business_id !== context.current.businessId) {
    return jsonResponse<TeamMemberListItem[]>(400, {
      success: false,
      data: null,
      error: "This user is already assigned to another business.",
    });
  }

  let inviteErrorMessage: string | null = null;
  let invitedAuthUserId: string | null = null;
  const status: "active" | "invited" = existingUser ? "active" : "invited";

  if (!existingUser) {
    try {
      const adminClient = createAdminClient();
      const { data: inviteData, error: inviteError } =
        await adminClient.auth.admin.inviteUserByEmail(normalizedEmail, {
          data: {
            business_id: context.current.businessId,
            invited_role: role,
          },
          redirectTo: `${getBaseUrl(request)}/auth/callback`,
        });

      if (inviteError) {
        inviteErrorMessage = inviteError.message ?? "Unable to send invite email.";
      } else {
        invitedAuthUserId = inviteData.user?.id ?? null;
      }
    } catch (error) {
      inviteErrorMessage =
        error instanceof Error ? error.message : "Unable to send invite email.";
    }
  }

  if (inviteErrorMessage) {
    return jsonResponse<TeamMemberListItem[]>(500, {
      success: false,
      data: null,
      error: inviteErrorMessage,
    });
  }

  const fullName =
    parsed.data.fullName?.trim() ||
    (existingUser
      ? `${existingUser.legal_first_name ?? ""} ${existingUser.legal_last_name ?? ""}`.trim()
      : null) ||
    null;

  const teamInsert: TablesInsert<"team_members"> = {
    accepted_at: status === "active" ? new Date().toISOString() : null,
    business_id: context.current.businessId,
    email: normalizedEmail,
    full_name: fullName,
    invited_by: context.current.profileId,
    invited_at: new Date().toISOString(),
    role,
    status,
    user_id: existingUser?.id ?? null,
  };

  const { error: upsertError } = await supabase
    .from("team_members")
    .upsert(teamInsert as never, { onConflict: "business_id,email" });

  if (upsertError) {
    return jsonResponse<TeamMemberListItem[]>(500, {
      success: false,
      data: null,
      error: upsertError.message ?? "Unable to save team member invite.",
    });
  }

  if (invitedAuthUserId && !existingUser) {
    const { data: invitedProfileRaw } = await supabase
      .from("users")
      .select("id")
      .eq("auth_user_id", invitedAuthUserId)
      .maybeSingle();
    const invitedProfile = (invitedProfileRaw ?? null) as Pick<Tables<"users">, "id"> | null;

    if (invitedProfile?.id) {
      await supabase
        .from("team_members")
        .update({ user_id: invitedProfile.id } as never)
        .eq("business_id", context.current.businessId)
        .eq("email", normalizedEmail);
    }
  }

  const members = await buildTeamMembersList(
    supabase,
    context.current.businessId,
    context.ownerUserId
  );

  try {
    await createNotificationForBusiness(supabase as never, {
      businessId: context.current.businessId,
      message: `New team member invited: ${normalizedEmail} (${formatTeamRole(
        normalizeTeamRole(role)
      )}).`,
      type: "team",
    });
  } catch {
    // Notification delivery is non-blocking for team invite flow.
  }

  return jsonResponse<TeamMemberListItem[]>(200, {
    success: true,
    data: members,
    error: null,
  });
}

export async function DELETE(request: Request) {
  const supabase = createClient();
  const context = await getBusinessContext(supabase);

  if (context.error || !context.current?.businessId) {
    return jsonResponse<null>(context.status, {
      success: false,
      data: null,
      error: context.error,
    });
  }

  if (!canInviteMembers(context.current.role)) {
    return jsonResponse<null>(403, {
      success: false,
      data: null,
      error: "Only owner or admin users can manage team membership.",
    });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse<null>(400, {
      success: false,
      data: null,
      error: "Invalid request body.",
    });
  }

  const parsed = removeSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonResponse<null>(400, {
      success: false,
      data: null,
      error: parsed.error.issues[0]?.message ?? "Invalid member id.",
    });
  }

  const { data: memberDataRaw, error: memberError } = await supabase
    .from("team_members")
    .select("id, role, user_id, business_id")
    .eq("id", parsed.data.memberId)
    .eq("business_id", context.current.businessId)
    .maybeSingle();
  const memberData = (memberDataRaw ?? null) as Pick<
    Tables<"team_members">,
    "business_id" | "id" | "role" | "user_id"
  > | null;

  if (memberError || !memberData) {
    return jsonResponse<null>(404, {
      success: false,
      data: null,
      error: "Team member not found.",
    });
  }

  const targetRole = normalizeTeamRole(memberData.role);
  if (targetRole === "owner") {
    return jsonResponse<null>(403, {
      success: false,
      data: null,
      error: "The owner cannot be removed.",
    });
  }

  const { error: deleteError } = await supabase
    .from("team_members")
    .delete()
    .eq("id", parsed.data.memberId)
    .eq("business_id", context.current.businessId);

  if (deleteError) {
    return jsonResponse<null>(500, {
      success: false,
      data: null,
      error: deleteError.message ?? "Unable to remove team member.",
    });
  }

  return jsonResponse<null>(200, {
    success: true,
    data: null,
    error: null,
  });
}
