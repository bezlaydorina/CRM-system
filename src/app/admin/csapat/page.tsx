import { prisma } from "@/lib/prisma";
import { PageHeader, Card, Avatar, Badge } from "@/components/ui";
import { TEAM_ROLES } from "@/lib/enums";
import { getSession } from "@/lib/auth";
import { createTeamMemberAction } from "@/lib/actions/team-actions";
import { connectGoogleCalendarAction, disconnectGoogleCalendarAction } from "@/lib/actions/google-calendar-actions";
import { DeleteTeamMemberButton } from "@/components/admin/delete-team-member-button";
import { SetupLinkButton } from "@/components/admin/setup-link-button";

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ q?: string; error?: string; connected?: string }> }) {
  const { q = "", error, connected } = await searchParams;
  const session = await getSession();
  const currentTeamMemberId = session?.kind === "staff" ? session.teamMemberId : null;
  const members = await prisma.teamMember.findMany({
    where: q
      ? { OR: [{ name: { contains: q } }, { jobRole: { contains: q } }] }
      : undefined,
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <PageHeader title="Csapat" subtitle={`${members.length} csapattag`} />

      {connected ? (
        <div className="mb-4 rounded-lg bg-green-50 px-4 py-2 text-sm text-green-700">Google Calendar sikeresen csatlakoztatva.</div>
      ) : null}
      {error ? (
        <div className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {error === "google_not_configured"
            ? "A Google Calendar integráció nincs beállítva – lásd a README-t a GOOGLE_* env változókról."
            : "A Google Calendar csatlakoztatása sikertelen volt, próbáld újra."}
        </div>
      ) : null}

      <form className="mb-4">
        <input
          name="q"
          defaultValue={q}
          placeholder="Keresés név vagy szerepkör szerint..."
          className="w-72 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
        />
      </form>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {members.map((m) => (
          <Card key={m.id} className="text-center">
            <div className="mx-auto mb-2">
              <Avatar name={m.name} color={m.avatarColor} size={14} />
            </div>
            <p className="text-sm font-semibold text-zinc-800">{m.name}</p>
            <p className="text-xs text-brand-gold">{m.jobRole}</p>
            <p className="mt-1 text-[11px] text-zinc-400">{m.email}</p>
            <p className="text-[11px] text-zinc-400">{m.phone ?? "—"}</p>
            {!m.passwordHash ? (
              <div className="mt-2 border-t border-zinc-100 pt-2">
                <Badge color="amber">Jelszó még nincs beállítva</Badge>
                <div className="mt-1.5">
                  <SetupLinkButton teamMemberId={m.id} />
                </div>
              </div>
            ) : null}
            <div className="mt-2 border-t border-zinc-100 pt-2">
              {m.googleCalendarConnected ? (
                <div className="flex items-center justify-center gap-1.5">
                  <Badge color="green">Calendar csatlakoztatva</Badge>
                  <form action={disconnectGoogleCalendarAction.bind(null, m.id)}>
                    <button className="text-[11px] text-red-600 hover:underline">Leválasztás</button>
                  </form>
                </div>
              ) : (
                <form action={connectGoogleCalendarAction.bind(null, m.id)}>
                  <button className="text-[11px] font-medium text-brand-gold hover:underline">Google Calendar csatlakoztatása</button>
                </form>
              )}
            </div>
            {m.id !== currentTeamMemberId ? (
              <div className="mt-2 border-t border-zinc-100 pt-2">
                <DeleteTeamMemberButton teamMemberId={m.id} name={m.name} />
              </div>
            ) : null}
          </Card>
        ))}

        <Card className="flex items-center justify-center border-dashed">
          <details className="w-full text-center">
            <summary className="cursor-pointer text-sm font-medium text-brand-gold">+ Új csapattag</summary>
            <form action={createTeamMemberAction} className="mt-3 flex flex-col gap-2 text-left">
              <input name="name" placeholder="Név" required className="rounded-lg border border-zinc-300 px-2 py-1.5 text-sm" />
              <input name="email" type="email" placeholder="Email" required className="rounded-lg border border-zinc-300 px-2 py-1.5 text-sm" />
              <input name="phone" placeholder="Telefon" className="rounded-lg border border-zinc-300 px-2 py-1.5 text-sm" />
              <select name="jobRole" className="rounded-lg border border-zinc-300 px-2 py-1.5 text-sm">
                {TEAM_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <button className="rounded-lg bg-brand-gold px-3 py-1.5 text-sm font-semibold text-white">Létrehozás</button>
            </form>
          </details>
        </Card>
      </div>
    </div>
  );
}
