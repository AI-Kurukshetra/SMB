"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CreditCard,
  ArrowRightLeft,
  SendHorizonal,
  Users,
  Settings,
  FileText,
} from "lucide-react";

const navSections = [
  {
    label: "Main",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/dashboard/accounts", label: "Accounts", icon: CreditCard },
      { href: "/dashboard/transactions", label: "Transactions", icon: ArrowRightLeft },
      { href: "/dashboard/transfers", label: "Transfers", icon: SendHorizonal },
    ],
  },
  {
    label: "Manage",
    items: [
      { href: "/dashboard/team", label: "Team", icon: Users },
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
];

type DashboardNavProps = {
  canSendMoney?: boolean;
};

export function DashboardNav({ canSendMoney = true }: DashboardNavProps) {
  const pathname = usePathname();

  return (
    <div className="space-y-5 px-3">
      {navSections.map(({ label, items }) => (
        <div key={label}>
          <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-widest text-[var(--sidebar-muted)]">
            {label}
          </p>
          <div className="space-y-0.5">
            {items.map(({ href, label: itemLabel, icon: Icon }) => {
              const isActive =
                href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`sidebar-nav-item${isActive ? " active" : ""}`}
                >
                  <Icon />
                  {itemLabel}
                </Link>
              );
            })}
          </div>
        </div>
      ))}

      {/* Quick-send CTA */}
      {canSendMoney && (
        <div className="pt-2">
          <Link
            href="/dashboard/transfers"
            className="flex w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--moss)] px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--moss-deep)]"
          >
            <SendHorizonal className="h-4 w-4" />
            Send money
          </Link>
        </div>
      )}

      {/* Statements shortcut */}
      <div className="border-t border-white/10 pt-4">
        <Link
          href="/dashboard/statements"
          className="sidebar-nav-item"
        >
          <FileText />
          Statements
        </Link>
      </div>
    </div>
  );
}
