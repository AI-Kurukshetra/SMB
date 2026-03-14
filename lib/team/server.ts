import { normalizeTeamRole, type TeamRole } from "@/lib/team/roles";

export type CurrentTeamContext = {
  businessId: string | null;
  profileId: string | null;
  role: TeamRole | null;
  user: { id: string } | null;
};

export async function getCurrentTeamContext(
  supabase: any
): Promise<CurrentTeamContext> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { businessId: null, profileId: null, role: null, user: null };
  }

  const { data: profileData, error: profileError } = await supabase
    .from("users")
    .select("id, business_id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (profileError || !profileData) {
    return { businessId: null, profileId: null, role: null, user };
  }

  const profileId = String(profileData.id ?? "");
  const businessId = profileData.business_id
    ? String(profileData.business_id)
    : null;

  if (!businessId || !profileId) {
    return { businessId: null, profileId: profileId || null, role: null, user };
  }

  const { data: businessData } = await supabase
    .from("businesses")
    .select("owner_user_id")
    .eq("id", businessId)
    .maybeSingle();

  const ownerUserId = businessData?.owner_user_id
    ? String(businessData.owner_user_id)
    : null;

  if (ownerUserId && ownerUserId === profileId) {
    return { businessId, profileId, role: "owner", user };
  }

  const { data: membershipData, error: membershipError } = await supabase
    .from("team_members")
    .select("role, status")
    .eq("business_id", businessId)
    .eq("user_id", profileId)
    .maybeSingle();

  if (!membershipError && membershipData?.role && membershipData.status === "active") {
    return {
      businessId,
      profileId,
      role: normalizeTeamRole(String(membershipData.role)),
      user,
    };
  }

  if (membershipError?.code && membershipError.code !== "PGRST116") {
    if (membershipError.code === "42P01") {
      return { businessId, profileId, role: "admin", user };
    }
    return { businessId, profileId, role: "admin", user };
  }

  return { businessId, profileId, role: "admin", user };
}
