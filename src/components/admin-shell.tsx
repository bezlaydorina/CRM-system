"use client";

import { useState, useMemo } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { NavLink } from "./nav-link";
import { impersonateAction, logoutAction } from "@/lib/actions/auth-actions";

type Member = {
  id: string;
  name: string;
  email: string;
  jobRole: string;
  avatarColor: string;
  systemRole: string;
};

type AccountLite = { id: string; name: string; status: string } | null;
type OrgBranding = { name: string; logoUrl: string | null; primaryColor: string | null };

export function AdminShell({
  member,
  accounts,
  impersonatedAccount,
  org,
  children,
}: {
  member: Member;
  accounts: { id: string; name: string; status: string }[];
  impersonatedAccount: AccountLite;
  org: OrgBranding;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isSales = pathname.startsWith("/admin/sales");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(
    () => accounts.filter((a) => a.name.toLowerCase().includes(query.toLowerCase())).slice(0, 8),
    [accounts, query]
  );

  return (
    <div className="flex min-h-screen w-full bg-brand-bg" style={org.primaryColor ? ({ "--color-brand-maroon": org.primaryColor } as React.CSSProperties) : undefined}>
      <aside className="flex w-64 flex-shrink-0 flex-col bg-brand-maroon text-white">
        <div className="flex items-center gap-2 px-4 py-4">
          {org.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- felhasználó által feltöltött logó
            <img src={org.logoUrl} alt={org.name} className="h-8 w-8 rounded-lg object-contain" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- statikus alapértelmezett Bezlay Solutions embléma
            <img src="/icons/icon-512.png" alt={org.name} className="h-8 w-8 rounded-lg object-contain" />
          )}
          <div>
            <p className="text-sm font-semibold leading-tight">{org.name}</p>
            <p className="text-[11px] text-white/50 leading-tight">Admin felület</p>
          </div>
        </div>

        <div className="mx-3 mb-3 flex rounded-lg bg-white/5 p-1 text-xs font-semibold">
          <Link
            href="/admin"
            className={`flex-1 rounded-md px-2 py-1.5 text-center ${!isSales ? "bg-brand-gold text-white" : "text-white/50 hover:text-white"}`}
          >
            Service
          </Link>
          <Link
            href="/admin/sales"
            className={`flex-1 rounded-md px-2 py-1.5 text-center ${isSales ? "bg-brand-gold text-white" : "text-white/50 hover:text-white"}`}
          >
            Sales
          </Link>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
          {!isSales ? (
            <>
              <NavLink href="/admin" exact>
                Dashboard
              </NavLink>
              <NavLink href="/admin/uzenetek">Üzenetek</NavLink>
              <NavLink href="/admin/feladatok">Feladatok</NavLink>
              <NavLink href="/admin/jovahagyas">Jóváhagyások</NavLink>
              <NavLink href="/admin/naptar">Naptár</NavLink>
              <NavLink href="/admin/ugyfelek">Ügyfelek</NavLink>
              <NavLink href="/admin/crm">CRM</NavLink>
              <NavLink href="/admin/fizetesek">Fizetések</NavLink>
              <NavLink href="/admin/ajanlatok">Ajánlatok</NavLink>
              <NavLink href="/admin/szerzodesek">Szerződések</NavLink>
              <div className="my-2 border-t border-white/10" />
              <NavLink href="/admin/projektek/weboldalak">Weboldalak</NavLink>
              <NavLink href="/admin/projektek/webshopok">Webshopok</NavLink>
              <NavLink href="/admin/projektek/applikaciok">Applikációk</NavLink>
              <NavLink href="/admin/projektek/automatizaciok">Automatizációk</NavLink>
              <NavLink href="/admin/projektek/egyedi-rendszerek">Egyedi rendszerek</NavLink>
              <div className="my-2 border-t border-white/10" />
              <NavLink href="/admin/csapat">Csapat</NavLink>
              <NavLink href="/admin/uj-ugyfelek">Új ügyfelek</NavLink>
              <NavLink href="/admin/beallitasok">Beállítások</NavLink>
            </>
          ) : (
            <>
              <NavLink href="/admin/sales" exact>
                Sales dashboard
              </NavLink>
              <NavLink href="/admin/sales/fizetesek">Payments</NavLink>
              <NavLink href="/admin/sales/szerzodesek">Szerződések</NavLink>
            </>
          )}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-2 rounded-lg bg-white/5 px-2 py-2">
            <div
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold"
              style={{ backgroundColor: member.avatarColor }}
            >
              {member.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">{member.name}</p>
              <p className="truncate text-[11px] text-white/50">{member.jobRole}</p>
            </div>
            <form action={logoutAction}>
              <button title="Kijelentkezés" className="text-white/50 hover:text-white">
                ⏻
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-3 dark:border-zinc-700 dark:bg-zinc-900">
          <div className="relative w-80">
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              placeholder="Admin nézet – keress ügyfelet..."
              className="w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm focus:border-brand-gold focus:outline-none"
            />
            {open && query && (
              <div className="absolute z-20 mt-1 w-full rounded-lg border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
                {filtered.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-zinc-400">Nincs találat</p>
                ) : (
                  filtered.map((a) => (
                    <form action={impersonateAction} key={a.id}>
                      <input type="hidden" name="accountId" value={a.id} />
                      <button
                        type="submit"
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-brand-gold/10"
                      >
                        <span>{a.name}</span>
                        <span className="text-[10px] text-zinc-400">{a.status === "ACTIVE" ? "Aktív" : "Archív"}</span>
                      </button>
                    </form>
                  ))
                )}
              </div>
            )}
          </div>

          {impersonatedAccount ? (
            <div className="flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800">
              👁 Nézet: {impersonatedAccount.name}
              <Link href="/portal" className="underline">
                Megnyitás
              </Link>
            </div>
          ) : (
            <p className="text-xs text-zinc-400">Bejelentkezve mint {member.systemRole === "ADMIN" ? "Admin" : member.jobRole}</p>
          )}
        </header>

        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
