"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/monitors", label: "Monitors" },
  { href: "/incidents", label: "Incidents" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({
  children,
  name,
}: {
  children: React.ReactNode;
  name?: string | null;
}) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-[var(--line)] bg-[var(--bg-elev)] p-5 lg:border-b-0 lg:border-r">
        <Link href="/dashboard" className="mb-8 flex items-center gap-2 text-lg font-semibold">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-sm text-[#04211d]">
            AT
          </span>
          ApiTracker
        </Link>
        <nav className="flex gap-2 overflow-x-auto lg:flex-col">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3 py-2 text-sm font-medium ${
                  active ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "muted"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-8 hidden lg:block">
          <p className="muted text-sm">{name ?? "Account"}</p>
          <button className="btn btn-ghost mt-3 w-full" onClick={() => signOut({ callbackUrl: "/" })}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="p-4 sm:p-8">{children}</main>
    </div>
  );
}
