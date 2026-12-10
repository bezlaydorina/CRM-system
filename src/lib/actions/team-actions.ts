"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireStaffSession } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { staffInviteEmail } from "@/lib/email-templates";
import { createStaffSetupPath, createStaffSetupToken } from "@/lib/auth-tokens";

const COLORS = ["#6366f1", "#0ea5e9", "#14b8a6", "#f59e0b", "#ec4899", "#8b5cf6", "#22c55e", "#ef4444"];

export async function createTeamMemberAction(formData: FormData) {
  const session = await requireStaffSession();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!name || !email) return;

  const member = await prisma.teamMember.create({
    data: {
      organizationId: session.organizationId,
      name,
      email,
      phone: String(formData.get("phone") ?? "") || null,
      jobRole: String(formData.get("jobRole") ?? "Ügyfélfelelős"),
      avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)],
    },
  });

  const setupUrl = await createStaffSetupToken(member.id);
  await sendEmail({
    to: email,
    subject: "Meghívó – Bezlay Solutions CRM",
    html: staffInviteEmail({ name, setupUrl }),
  });

  revalidatePath("/admin/csapat");
}

export async function createTeamMemberSetupLinkAction(id: string): Promise<{ path: string } | { error: string }> {
  const session = await requireStaffSession();
  const member = await prisma.teamMember.findUnique({ where: { id } });
  if (!member || member.organizationId !== session.organizationId) return { error: "Csapattag nem található." };
  if (member.passwordHash) return { error: "Ez a csapattag már beállította a jelszavát." };
  return { path: await createStaffSetupPath(id) };
}

export async function deleteTeamMemberAction(id: string) {
  const session = await requireStaffSession();
  if (id === session.teamMemberId) return;

  const member = await prisma.teamMember.findUnique({ where: { id } });
  if (!member || member.organizationId !== session.organizationId) return;

  await prisma.$transaction([
    prisma.teamAssignment.deleteMany({ where: { teamMemberId: id } }),
    prisma.teamMember.delete({ where: { id } }),
  ]);

  revalidatePath("/admin/csapat");
}
