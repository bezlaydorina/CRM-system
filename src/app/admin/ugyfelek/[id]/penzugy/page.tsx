import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Card, Badge } from "@/components/ui";
import { formatHUF, labelFor, PAYMENT_STATUSES } from "@/lib/enums";
import { updateAccountDetailsAction } from "@/lib/actions/account-actions";
import { updatePaymentStatusAction, issueInvoiceForPaymentAction } from "@/lib/actions/finance-actions";
import { resolveFileUrls } from "@/lib/storage";

export default async function AccountFinancePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const { error } = await searchParams;
  const [account, contract, payments] = await Promise.all([
    prisma.account.findUnique({ where: { id } }),
    prisma.contract.findFirst({ where: { accountId: id }, orderBy: { createdAt: "desc" } }),
    prisma.payment.findMany({ where: { accountId: id }, orderBy: { createdAt: "desc" } }),
  ]);
  if (!account) notFound();

  const contractUrl = contract?.documentUrl ? (await resolveFileUrls([contract.documentUrl]))[contract.documentUrl] ?? null : null;
  const paidPayments = payments.filter((p) => p.status === "PAID");
  const lastPayment = paidPayments.sort((a, b) => (b.paidAt?.getTime() ?? 0) - (a.paidAt?.getTime() ?? 0))[0] ?? null;
  const totalPaid = paidPayments.reduce((sum, p) => sum + p.amount, 0);
  const companyInfoUrl = `https://www.google.com/search?q=${encodeURIComponent(`"${account.name}" cégkivonat árbevétel`)}`;

  return (
    <div>
      {error ? (
        <div className="mb-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {error === "barion_not_configured"
            ? "A bankkártyás fizetés (Barion) nincs beállítva – lásd a README-t a BARION_* env változókról."
            : "A fizetési link indítása sikertelen volt, próbáld újra."}
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-zinc-700">Összesített pénzügyi adatok</h2>
          <form action={updateAccountDetailsAction.bind(null, id)} className="grid grid-cols-2 gap-3 text-sm">
            <Field label="Havi díj (Ft)" name="monthlyFee" defaultValue={account.monthlyFee} />
            <Field label="Setup díj (Ft)" name="setupFee" defaultValue={account.setupFee} />
            <button className="col-span-2 mt-2 rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white">Mentés</button>
          </form>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold text-zinc-700">Állapot</h2>
          <dl className="space-y-1.5 text-sm">
            <Row label="Szerződés aláírva" value={account.contractSignedAt ? account.contractSignedAt.toLocaleDateString("hu-HU") : "Nincs aláírva"} />
            <Row label="Legutóbbi fizetés" value={lastPayment ? `${lastPayment.paidAt!.toLocaleDateString("hu-HU")} · ${formatHUF(lastPayment.amount)}` : "—"} />
            <Row label="Összesen befizetve" value={formatHUF(totalPaid)} />
            <Row label="Kezdés" value={account.startDate ? account.startDate.toLocaleDateString("hu-HU") : "—"} />
            <Row label="Éves díjbázis (havi × 12)" value={formatHUF(account.monthlyFee * 12)} />
          </dl>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold text-zinc-700">Szerződés</h2>
          {contract ? (
            <div className="text-sm">
              <p className="font-medium text-zinc-800">{contract.templateName}</p>
              <p className="mt-1 text-zinc-500">{formatHUF(contract.amount)} · {contract.status}</p>
              {contractUrl ? (
                <a href={contractUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-medium text-brand-gold hover:underline">
                  Szerződés megnyitása
                </a>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-zinc-400">Nincs még szerződés – lásd a Szerződések oldalt.</p>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold text-zinc-700">Céginformáció</h2>
          <p className="mb-2 text-sm text-zinc-500">Nincs bekötve céginformációs API – kereső link a hivatalos céginfó-forrásokhoz (pl. e-beszámoló, Opten).</p>
          <a href={companyInfoUrl} target="_blank" rel="noreferrer" className="text-xs font-medium text-brand-gold hover:underline">
            Céginfó keresése: {account.name} →
          </a>
        </Card>
      </div>

      <Card className="mt-6 overflow-x-auto p-0">
        <h2 className="px-4 py-3 text-sm font-semibold text-zinc-700">Számlák / fizetési előzmények</h2>
        <table className="w-full text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-semibold uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2">Dátum</th>
              <th className="px-4 py-2">Típus</th>
              <th className="px-4 py-2">Összeg</th>
              <th className="px-4 py-2">Állapot</th>
              <th className="px-4 py-2">Számla</th>
              <th className="px-4 py-2">Akciók</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-2 text-zinc-500">{p.createdAt.toLocaleDateString("hu-HU")}</td>
                <td className="px-4 py-2 text-zinc-500">{p.type}</td>
                <td className="px-4 py-2 font-medium text-zinc-800">{formatHUF(p.amount)}</td>
                <td className="px-4 py-2">
                  <Badge color={p.status === "PAID" ? "green" : p.status === "EXPIRED" ? "red" : "gray"}>{labelFor(PAYMENT_STATUSES, p.status)}</Badge>
                </td>
                <td className="px-4 py-2">
                  {p.billingoPdfUrl ? (
                    <a href={p.billingoPdfUrl} target="_blank" rel="noreferrer" className="text-xs font-medium text-brand-gold hover:underline">
                      {p.billingoInvoiceNumber ?? "Megnyitás"}
                    </a>
                  ) : (
                    <form action={issueInvoiceForPaymentAction.bind(null, p.id)}>
                      <button className="text-xs font-medium text-brand-gold hover:underline">Számla kiállítása</button>
                    </form>
                  )}
                </td>
                <td className="px-4 py-2">
                  {p.status !== "PAID" ? (
                    <form action={updatePaymentStatusAction.bind(null, p.id, "PAID")}>
                      <button className="text-xs font-medium text-brand-gold hover:underline">Fizetve jelölés</button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {payments.length === 0 ? <p className="px-4 py-6 text-center text-sm text-zinc-400">Nincs még fizetési rekord</p> : null}
      </Card>
    </div>
  );
}

function Field({ label, name, defaultValue }: { label: string; name: string; defaultValue: number }) {
  return (
    <label>
      <span className="text-xs text-zinc-500">{label}</span>
      <input
        type="number"
        name={name}
        defaultValue={defaultValue}
        className="mt-1 w-full rounded-lg border border-zinc-300 px-2 py-1.5"
      />
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="font-medium text-zinc-800">{value}</dd>
    </div>
  );
}
