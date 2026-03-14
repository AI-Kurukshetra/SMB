"use client";

import { useState } from "react";
import { MailPlus, ShieldCheck, Trash2, Users } from "lucide-react";
import type { ApiResponse } from "@/types";
import { canInviteMembers, type TeamRole } from "@/lib/team/roles";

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

type TeamPageClientProps = {
  businessLinked: boolean;
  businessName: string | null;
  currentRole: TeamRole | null;
  initialMembers: TeamMemberListItem[];
};

export function TeamPageClient({
  businessLinked,
  businessName,
  currentRole,
  initialMembers,
}: TeamPageClientProps) {
  const [members, setMembers] = useState<TeamMemberListItem[]>(initialMembers);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "member" | "view_only">(
    "member"
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canInvite = canInviteMembers(currentRole);

  async function handleInvite(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setBusy(true);

    try {
      const response = await fetch("/api/team-members", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          email: inviteEmail,
          fullName: inviteName,
          role: inviteRole,
        }),
      });

      const result = (await response.json()) as ApiResponse<TeamMemberListItem[]>;
      setBusy(false);

      if (!response.ok || !result.success || !result.data) {
        setError(result.error ?? "Unable to send invite.");
        return;
      }

      setMembers(result.data);
      setInviteName("");
      setInviteEmail("");
      setInviteRole("member");
      setShowInviteForm(false);
      setSuccess("Invite sent and team role assigned.");
    } catch (inviteError) {
      setBusy(false);
      setError(
        inviteError instanceof Error ? inviteError.message : "Unable to send invite."
      );
    }
  }

  async function handleRemove(memberId: string) {
    setError(null);
    setSuccess(null);
    setBusy(true);

    try {
      const response = await fetch("/api/team-members", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({ memberId }),
      });

      const result = (await response.json()) as ApiResponse<null>;
      setBusy(false);

      if (!response.ok || !result.success) {
        setError(result.error ?? "Unable to remove team member.");
        return;
      }

      setMembers((previous) => previous.filter((member) => member.id !== memberId));
      setSuccess("Team member removed.");
    } catch (removeError) {
      setBusy(false);
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Unable to remove team member."
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="section-label">Team</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[var(--ink)]">
            Team access
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
            {businessLinked
              ? `Manage member roles and invite collaborators for ${
                  businessName ?? "your business"
                }.`
              : "Link a business before inviting team members."}
          </p>
        </div>

        {canInvite && businessLinked && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setError(null);
              setSuccess(null);
              setShowInviteForm((current) => !current);
            }}
          >
            <MailPlus className="h-4 w-4" />
            Invite Member
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-[var(--radius)] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-[var(--radius)] border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {showInviteForm && canInvite && businessLinked && (
        <form
          onSubmit={handleInvite}
          className="card space-y-4 border border-[var(--border)] bg-white"
        >
          <div>
            <p className="section-label">Invite member</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-[var(--ink)]">
              Send invite email
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="inviteName"
                className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
              >
                Name
              </label>
              <input
                id="inviteName"
                type="text"
                className="input-base"
                placeholder="Alex Carter"
                value={inviteName}
                onChange={(event) => setInviteName(event.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="inviteEmail"
                className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
              >
                Email
              </label>
              <input
                id="inviteEmail"
                type="email"
                required
                className="input-base"
                placeholder="alex@example.com"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="inviteRole"
                className="mb-1.5 block text-sm font-medium text-[var(--ink)]"
              >
                Role
              </label>
              <select
                id="inviteRole"
                className="input-base"
                value={inviteRole}
                onChange={(event) =>
                  setInviteRole(event.target.value as "admin" | "member" | "view_only")
                }
              >
                <option value="admin">Admin</option>
                <option value="member">Member</option>
                <option value="view_only">View-only</option>
              </select>
            </div>
          </div>

          <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--moss-faint)] px-4 py-3 text-sm text-[var(--ink-secondary)]">
            Invites are sent by email. Admin users can invite members but cannot remove
            the owner.
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => setShowInviteForm(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={busy}>
              <MailPlus className="h-4 w-4" />
              {busy ? "Sending..." : "Send invite"}
            </button>
          </div>
        </form>
      )}

      {!businessLinked ? (
        <div className="card text-center text-[var(--muted)]">
          Link a business first, then invite members from this page.
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-5">
            <div>
              <p className="section-label">Members</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--ink)]">
                Team directory
              </h2>
            </div>
            <div className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--canvas)] px-3 py-2 text-sm text-[var(--muted)]">
              <span className="font-semibold text-[var(--ink)]">{members.length}</span>{" "}
              total
            </div>
          </div>

          {members.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--moss-faint)] text-[var(--moss)]">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-sm text-[var(--muted)]">No team members yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[var(--border)]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                      Name
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                      Email
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                      Role
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                      Status
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] bg-white">
                  {members.map((member) => {
                    const showRemoveButton = canInvite && !member.isOwner;
                    return (
                      <tr key={member.id}>
                        <td className="px-6 py-4 text-sm font-medium text-[var(--ink)]">
                          {member.name}
                        </td>
                        <td className="px-6 py-4 text-sm text-[var(--muted)]">
                          {member.email}
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--moss-faint)] px-2.5 py-1 text-xs font-semibold text-[var(--moss-deep)]">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {member.roleLabel}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              member.status === "active"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {member.statusLabel}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {showRemoveButton ? (
                            <button
                              type="button"
                              className="btn-ghost text-sm"
                              onClick={() => handleRemove(member.id)}
                              disabled={busy}
                            >
                              <Trash2 className="h-4 w-4" />
                              Remove
                            </button>
                          ) : (
                            <span className="text-xs text-[var(--muted)]">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

