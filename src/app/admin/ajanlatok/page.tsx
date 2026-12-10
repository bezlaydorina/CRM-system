import { prisma } from "@/lib/prisma";
import { PageHeader, Card, Badge, EmptyState } from "@/components/ui";
import { formatHUF, labelFor, QUOTE_STATUSES } from "@/lib/enums";
import { createQuoteAction, updateQuoteStatusAction } from "@/lib/actions/quote-actions";

export default async function QuotesPage() {
  const [quotes, accounts] = await Promise.all([
    prisma.quote.findMany({ where: { account: { isInternalSales: false } }, include: { account: true }, orderBy: { createdAt: "desc" } }),
    prisma.account.findMany({ where: { isInternalSales: false }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  const totalAmount = quotes.reduce((sum, q) => sum + q.amount, 0);
  const acceptedAmount = quotes.filter((q) => q.status === "ACCEPTED").reduce((sum, q) => sum + q.amount, 0);

  return (
    <div>
      <PageHeader title="Ajánlatok" subtitle="Kiküldött árajánlatok nyilvántartása – teljesen egyedi árazás" />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        <Card>
          <p className="text-xs font-medium text-zinc-500">Kiküldött ajánlatok</p>
          <p className="mt-1 text-2xl font-semibold">{quotes.length}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-zinc-500">Összérték</p>
          <p className="mt-1 text-2xl font-semibold">{formatHUF(totalAmount)}</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-zinc-500">Elfogadott érték</p>
          <p className="mt-1 text-2xl font-semibold text-green-700">{formatHUF(acceptedAmount)}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-semibold uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-2">Ügyfél</th>
                  <th className="px-4 py-2">Cím</th>
                  <th className="px-4 py-2">Összeg</th>
                  <th className="px-4 py-2">Állapot</th>
                  <th className="px-4 py-2">Dátum</th>
                  <th className="px-4 py-2">Akciók</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {quotes.map((q) => (
                  <tr key={q.id}>
                    <td className="px-4 py-2 font-medium text-zinc-800">{q.account.name}</td>
                    <td className="px-4 py-2 text-zinc-500">{q.title}</td>
                    <td className="px-4 py-2">{formatHUF(q.amount)}</td>
                    <td className="px-4 py-2">
                      <Badge color={q.status === "ACCEPTED" ? "green" : q.status === "REJECTED" ? "red" : "gray"}>
                        {labelFor(QUOTE_STATUSES, q.status)}
                      </Badge>
                    </td>
                    <td className="px-4 py-2 text-zinc-500">{q.createdAt.toLocaleDateString("hu-HU")}</td>
                    <td className="px-4 py-2">
                      {q.status === "SENT" ? (
                        <div className="flex gap-2 text-xs">
                          <form action={updateQuoteStatusAction.bind(null, q.id, "ACCEPTED")}>
                            <button className="text-green-700 hover:underline">Elfogadva</button>
                          </form>
                          <form action={updateQuoteStatusAction.bind(null, q.id, "REJECTED")}>
                            <button className="text-red-600 hover:underline">Elutasítva</button>
                          </form>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {quotes.length === 0 ? <EmptyState text="Nincs ajánlat" /> : null}
          </Card>
        </div>

        <Card>
          <h3 className="mb-3 text-sm font-semibold text-zinc-700">+ Új ajánlat</h3>
          <form action={createQuoteAction} className="flex flex-col gap-2 text-sm">
            <select name="accountId" required className="rounded-lg border border-zinc-300 px-2 py-1.5">
              <option value="" disabled>
                Ügyfél...
              </option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <input name="title" placeholder="Cím (pl. Webshop fejlesztés)" required className="rounded-lg border border-zinc-300 px-2 py-1.5" />
            <input name="amount" type="number" min={0} placeholder="Összeg (Ft)" required className="rounded-lg border border-zinc-300 px-2 py-1.5" />
            <button className="rounded-lg bg-brand-gold px-3 py-1.5 font-semibold text-white">Ajánlat rögzítése</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
