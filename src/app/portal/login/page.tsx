import Link from "next/link";
import { clientLoginAction } from "@/lib/actions/auth-actions";

export default async function ClientLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="flex flex-1 items-center justify-center bg-gradient-to-br from-brand-maroon to-brand-text px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- statikus Bezlay Solutions logó, teljes egészében */}
          <img src="/brand/bezlay-logo-full.png" alt="Bezlay Solutions" className="mx-auto mb-3 h-36 w-36 rounded-full object-cover" />
          <h1 className="text-xl font-semibold text-brand-text">Ügyfélportál</h1>
          <p className="mt-1 text-sm text-zinc-500">Jelentkezz be a saját fiókodba</p>
        </div>
        {error ? (
          <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            Hibás email vagy jelszó.
          </p>
        ) : null}
        <form action={clientLoginAction} className="flex flex-col gap-3">
          <label className="text-sm font-medium text-zinc-700">
            Email
            <input
              name="email"
              type="email"
              required
              defaultValue="kapcsolat@zoldkert.hu"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none"
            />
          </label>
          <label className="text-sm font-medium text-zinc-700">
            Jelszó
            <input
              name="password"
              type="password"
              required
              defaultValue="ugyfel123"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-brand-gold focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="mt-2 rounded-lg bg-brand-gold px-3 py-2 text-sm font-semibold text-white hover:bg-brand-gold-dark"
          >
            Bejelentkezés
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-zinc-400">
          Bezlay Solutions csapattag vagy? <Link href="/login" className="text-brand-gold hover:underline">Belső bejelentkezés</Link>
        </p>
      </div>
    </div>
  );
}
