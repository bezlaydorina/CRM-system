import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { bootstrapFirstAdminAction } from "@/lib/actions/setup-actions";

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  const existing = await prisma.teamMember.count();
  if (existing > 0) {
    redirect("/login");
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-gradient-to-br from-brand-maroon to-brand-text px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- statikus Bezlay Solutions logó, teljes egészében */}
          <img src="/brand/bezlay-logo-full.png" alt="Bezlay Solutions" className="mx-auto mb-3 h-36 w-36 rounded-full object-cover" />
          <h1 className="text-xl font-semibold text-brand-text">Első admin fiók létrehozása</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Ez a form csak addig jelenik meg, amíg a rendszerben egyetlen csapattag sincs - utána eltűnik, és minden további csapattagot a Csapat oldal meghívójával kell felvenni.
          </p>
        </div>
        {error ? (
          <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            Hiányzó vagy hibás adatok - a jelszó legalább 6 karakter legyen, és egyezzen a megerősítéssel.
          </p>
        ) : null}
        <form action={bootstrapFirstAdminAction} className="flex flex-col gap-3">
          <label className="text-sm font-medium text-zinc-700">
            Ügynökség neve
            <input name="orgName" required className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none" />
          </label>
          <label className="text-sm font-medium text-zinc-700">
            Neved
            <input name="name" required className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none" />
          </label>
          <label className="text-sm font-medium text-zinc-700">
            Email
            <input name="email" type="email" required className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none" />
          </label>
          <label className="text-sm font-medium text-zinc-700">
            Jelszó
            <input name="password" type="password" required minLength={6} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none" />
          </label>
          <label className="text-sm font-medium text-zinc-700">
            Jelszó megerősítése
            <input name="confirmPassword" type="password" required minLength={6} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none" />
          </label>
          <button type="submit" className="mt-2 rounded-lg bg-brand-gold px-3 py-2 text-sm font-semibold text-white hover:bg-brand-gold-dark">
            Fiók létrehozása
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-zinc-400">
          Már van fiókod? <Link href="/login" className="text-brand-gold hover:underline">Bejelentkezés</Link>
        </p>
      </div>
    </div>
  );
}
