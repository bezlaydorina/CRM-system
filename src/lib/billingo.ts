const API_KEY = process.env.BILLINGO_API_KEY;
const BLOCK_ID = process.env.BILLINGO_BLOCK_ID; // a Billingo fiók "sorszámtartomány" (document block) azonosítója
const BASE_URL = "https://api.billingo.hu/v3";

export function isBillingoConfigured() {
  return Boolean(API_KEY && BLOCK_ID);
}

function headers() {
  return {
    "X-API-KEY": API_KEY!,
    "Content-Type": "application/json",
  };
}

type IssueInvoiceParams = {
  accountName: string;
  contactEmail: string | null;
  itemName: string;
  netAmount: number;
  dueDate?: Date | null;
};

type IssuedInvoice = {
  id: number;
  invoiceNumber: string;
  pdfUrl: string;
};

async function findOrCreatePartner(name: string, email: string | null): Promise<number | null> {
  if (email) {
    const searchRes = await fetch(`${BASE_URL}/partners?search=${encodeURIComponent(email)}`, { headers: headers() });
    if (searchRes.ok) {
      const data = (await searchRes.json()) as { data?: { id: number; emails?: string[] }[] };
      const existing = data.data?.find((p) => p.emails?.includes(email));
      if (existing) return existing.id;
    }
  }

  const createRes = await fetch(`${BASE_URL}/partners`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ name, emails: email ? [email] : [] }),
  });
  if (!createRes.ok) return null;
  const created = (await createRes.json()) as { id: number };
  return created.id;
}

/**
 * Valódi, hivatalos e-számlát állít ki és küld ki a Billingo API-ján
 * keresztül. Nélküle (nincs BILLINGO_API_KEY/BILLINGO_BLOCK_ID) null-t ad
 * vissza és csak logol - a hívó fél (finance-actions.ts) ez alapján tud
 * hibaüzenetet mutatni, a fizetési rekord kézi nyilvántartása eközben
 * változatlanul elérhető marad.
 */
export async function issueInvoice({ accountName, contactEmail, itemName, netAmount, dueDate }: IssueInvoiceParams): Promise<IssuedInvoice | null> {
  if (!isBillingoConfigured()) {
    console.warn("[billingo] BILLINGO_API_KEY/BILLINGO_BLOCK_ID nincs beállítva - számlakiállítás kihagyva.");
    return null;
  }

  try {
    const partnerId = await findOrCreatePartner(accountName, contactEmail);
    if (!partnerId) {
      console.error("[billingo] Partner létrehozása/keresése sikertelen.");
      return null;
    }

    const today = new Date().toISOString().slice(0, 10);
    const due = (dueDate ?? new Date(Date.now() + 8 * 24 * 60 * 60 * 1000)).toISOString().slice(0, 10);

    const res = await fetch(`${BASE_URL}/documents`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        partner_id: partnerId,
        block_id: Number(BLOCK_ID),
        type: "invoice",
        fulfillment_date: today,
        due_date: due,
        payment_method: "wire_transfer",
        language: "hu",
        currency: "HUF",
        electronic: true,
        items: [{ name: itemName, quantity: 1, unit_price: netAmount, unit: "db", vat: "27%" }],
      }),
    });
    if (!res.ok) {
      console.error(`[billingo] Számla kiállítása sikertelen: ${res.status} ${await res.text()}`);
      return null;
    }

    const doc = (await res.json()) as { id: number; invoice_number: string };
    return {
      id: doc.id,
      invoiceNumber: doc.invoice_number,
      pdfUrl: `${BASE_URL}/documents/${doc.id}/download`,
    };
  } catch (error) {
    console.error("[billingo] Számla kiállítása sikertelen:", error);
    return null;
  }
}
