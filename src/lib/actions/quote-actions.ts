"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireStaffSession } from "@/lib/auth";

export async function createQuoteAction(formData: FormData) {
  const session = await requireStaffSession();
  const accountId = String(formData.get("accountId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const amount = Number(formData.get("amount") ?? 0);
  if (!accountId || !title || !amount) return;

  await prisma.quote.create({
    data: { accountId, title, amount, createdById: session.teamMemberId },
  });
  revalidatePath("/admin/ajanlatok");
  revalidatePath("/admin");
}

export async function updateQuoteStatusAction(quoteId: string, status: "ACCEPTED" | "REJECTED") {
  await requireStaffSession();
  await prisma.quote.update({ where: { id: quoteId }, data: { status, respondedAt: new Date() } });
  revalidatePath("/admin/ajanlatok");
  revalidatePath("/admin");
}
