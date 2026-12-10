"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireStaffSession } from "@/lib/auth";

/**
 * Kézi mérőszám-rögzítés (weboldal látogatók, webshop rendelések/bevétel, AI
 * automatizáció-futások) egy adott hónapra - amíg nincs valós analitika-API
 * (Google Analytics/Shopify/n8n stb.) bekötve, staff havonta kézzel tölti ki
 * ezeket, és a riport-generálás ezt veszi fel a projekt-adatok mellé.
 */
export async function recordAccountMetricAction(accountId: string, formData: FormData) {
  const session = await requireStaffSession();
  const period = String(formData.get("period") ?? "").trim();
  if (!/^\d{4}-\d{2}$/.test(period)) return;

  const toIntOrNull = (key: string) => {
    const v = formData.get(key);
    if (v === null || v === "") return null;
    return Number(v);
  };

  await prisma.accountMetric.upsert({
    where: { accountId_period: { accountId, period } },
    create: {
      accountId,
      period,
      websiteVisitors: toIntOrNull("websiteVisitors"),
      webshopOrders: toIntOrNull("webshopOrders"),
      webshopRevenue: toIntOrNull("webshopRevenue"),
      automationRuns: toIntOrNull("automationRuns"),
      note: String(formData.get("note") ?? "") || null,
      recordedById: session.teamMemberId,
    },
    update: {
      websiteVisitors: toIntOrNull("websiteVisitors"),
      webshopOrders: toIntOrNull("webshopOrders"),
      webshopRevenue: toIntOrNull("webshopRevenue"),
      automationRuns: toIntOrNull("automationRuns"),
      note: String(formData.get("note") ?? "") || null,
      recordedById: session.teamMemberId,
    },
  });

  revalidatePath(`/admin/ugyfelek/${accountId}/szolgaltatasok`);
}
