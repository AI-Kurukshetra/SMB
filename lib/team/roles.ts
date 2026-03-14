export const TEAM_ROLES = ["owner", "admin", "member", "view_only"] as const;

export type TeamRole = (typeof TEAM_ROLES)[number];

export function normalizeTeamRole(value: string | null | undefined): TeamRole {
  switch (value) {
    case "owner":
    case "admin":
    case "member":
    case "view_only":
      return value;
    default:
      return "member";
  }
}

export function formatTeamRole(role: TeamRole): string {
  switch (role) {
    case "owner":
      return "Owner";
    case "admin":
      return "Admin";
    case "member":
      return "Member";
    default:
      return "View-only";
  }
}

export function canInviteMembers(role: TeamRole | null): boolean {
  return role === "owner" || role === "admin";
}

export function canCreateAccounts(role: TeamRole | null): boolean {
  return role !== "view_only";
}

export function canSendMoney(role: TeamRole | null): boolean {
  return role !== "view_only";
}

