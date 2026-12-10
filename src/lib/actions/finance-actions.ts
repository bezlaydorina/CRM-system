"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireStaffSession } from "@/lib/auth";
import { generateContractPdf } from "@/lib/contract-pdf";
import { isDropboxSignConfigured, sendContractForSignature } from "@/lib/dropbox-sign";
import { rewardReferralIfSigned } from "@/lib/referrals";
import { uploadObject } from "@/lib/storage";
import { issueInvoice } from "@/lib/billingo";

function revalidateFinanceSurfaces() {
  revalidatePath("/admin/fizetesek");
  revalidatePath("/admin/szerzodesek");
  revalidatePath("/admin/sales/fizetesek");
  revalidatePath("/admin/sales/szerzodesek");
}

/**
 * A fizetési rekord rögzítése után, ha a Billingo (BILLINGO_API_KEY/
 * BILLINGO_BLOCK_ID) be van állítva, automatikusan kiállít és kiküld egy
 * valódi e-számlát az ügyfélnek. Nélküle a fizetési rekord ugyanúgy
 * létrejön, csak a Billingo-mezők (billingoInvoiceId/Number/PdfUrl)
 * maradnak üresen.
 */
export async function createPaymentAction(formData: FormData) {
  await requireStaffSession();
  const accountId = String(formData.get("accountId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  if (!accountId || !amount) return;

  const dueDate = formData.get("dueDate") ? new Date(String(formData.get("dueDate"))) : null;

  const payment = await prisma.payment.create({
    data: {
      accountId,
      amount,
      type: String(formData.get("type") ?? "ONE_TIME"),
      status: "CREATED",
      dueDate,
    },
  });

  const [account, primaryContact] = await Promise.all([
    prisma.account.findUnique({ where: { id: accountId } }),
    prisma.contact.findFirst({ where: { accountId, isPrimary: true } }),
  ]);
  if (account) {
    const invoice = await issueInvoice({
      accountName: account.name,
      contactEmail: primaryContact?.email ?? null,
      itemName: `${payment.type === "MONTHLY" ? "Havi díj" : payment.type === "DEPOSIT" ? "Előleg" : "Szolgáltatási díj"} – ${account.name}`,
      netAmount: amount,
      dueDate,
    });
    if (invoice) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { billingoInvoiceId: String(invoice.id), billingoInvoiceNumber: invoice.invoiceNumber, billingoPdfUrl: invoice.pdfUrl },
      });
    }
  }

  revalidateFinanceSurfaces();
}

export async function updatePaymentStatusAction(paymentId: string, status: string) {
  await requireStaffSession();
  await prisma.payment.update({ where: { id: paymentId }, data: { status, paidAt: status === "PAID" ? new Date() : undefined } });
  revalidateFinanceSurfaces();
}

/** Utólagos/manuális számla-kiállítás egy már létrehozott fizetési rekordhoz (ha az automatikus kiküldés nem történt meg, pl. mert akkor még nem volt beállítva a Billingo). */
export async function issueInvoiceForPaymentAction(paymentId: string) {
  await requireStaffSession();
  const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: { account: true } });
  if (!payment) return;

  const primaryContact = await prisma.contact.findFirst({ where: { accountId: payment.accountId, isPrimary: true } });
  const invoice = await issueInvoice({
    accountName: payment.account.name,
    contactEmail: primaryContact?.email ?? null,
    itemName: `${payment.type === "MONTHLY" ? "Havi díj" : payment.type === "DEPOSIT" ? "Előleg" : "Szolgáltatási díj"} – ${payment.account.name}`,
    netAmount: payment.amount,
    dueDate: payment.dueDate,
  });
  if (invoice) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { billingoInvoiceId: String(invoice.id), billingoInvoiceNumber: invoice.invoiceNumber, billingoPdfUrl: invoice.pdfUrl },
    });
  }
  revalidatePath(`/admin/ugyfelek/${payment.accountId}/penzugy`);
}

export async function createContractAction(formData: FormData) {
  await requireStaffSession();
  const accountId = String(formData.get("accountId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  if (!accountId) return;

  await prisma.contract.create({
    data: {
      accountId,
      amount,
      templateName: String(formData.get("templateName") ?? "Alap szolgáltatási szerződés"),
      status: "DRAFT",
    },
  });
  revalidateFinanceSurfaces();
}

export async function updateContractStatusAction(contractId: string, status: string) {
  await requireStaffSession();
  const contract = await prisma.contract.update({
    where: { id: contractId },
    data: { status, signedAt: status === "SIGNED" ? new Date() : undefined },
  });
  if (status === "SIGNED") await rewardReferralIfSigned(contract.accountId);
  revalidateFinanceSurfaces();
}

/**
 * Valódi e-aláírásra küldés Dropbox Sign-on keresztül: a szerződésből generált
 * PDF-et elküldi az account elsődleges kapcsolattartójának aláírásra. Innentől
 * az állapotot (SENT → VIEWED → SIGNED/DECLINED) a Dropbox Sign webhook
 * (/api/dropbox-sign/callback) vezérli automatikusan, nem kézi gombok.
 */
export async function sendContractForSignatureAction(contractId: string) {
  await requireStaffSession();

  const contract = await prisma.contract.findUnique({ where: { id: contractId }, include: { account: true } });
  if (!contract) return;
  const returnPath = contract.account.isInternalSales ? "/admin/sales/szerzodesek" : "/admin/szerzodesek";

  if (!isDropboxSignConfigured()) {
    redirect(`${returnPath}?error=dropbox_sign_not_configured`);
  }

  const signer = await prisma.contact.findFirst({ where: { accountId: contract.accountId, isPrimary: true } });
  if (!signer?.email) {
    redirect(`${returnPath}?error=dropbox_sign_no_signer`);
  }

  const pdf = await generateContractPdf({
    accountName: contract.account.name,
    templateName: contract.templateName,
    amount: contract.amount,
    contractId: contract.id,
  });

  const objectPath = `${contract.accountId}/contracts/${contract.id}-${Date.now()}.pdf`;
  const uploaded = await uploadObject(objectPath, pdf, "application/pdf");

  const result = await sendContractForSignature({
    pdf,
    title: `${contract.templateName} - ${contract.account.name}`,
    subject: `Aláírásra vár: ${contract.templateName}`,
    message: `Kérjük, tekintsd át és írd alá a(z) ${contract.account.name} részére készült szerződést.`,
    signerEmail: signer!.email!,
    signerName: signer!.fullName,
  });

  if (!result) {
    redirect(`${returnPath}?error=dropbox_sign_failed`);
  }

  await prisma.contract.update({
    where: { id: contract.id },
    data: {
      status: "SENT",
      ...(uploaded ? { documentUrl: objectPath } : {}),
      dropboxSignRequestId: result.signatureRequestId,
    },
  });
  revalidateFinanceSurfaces();
}
