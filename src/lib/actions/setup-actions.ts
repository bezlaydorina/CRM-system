"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { createStaffSession } from "@/lib/auth";

/**
 * Az első admin fiók létrehozása: a csapattag (TeamMember) rekordok
 * kizárólag egy már bejelentkezett admin meghívójával jönnek létre
 * (lásd team-actions.ts), ami egy friss, éles telepítésen (üres
 * adatbázis) lehetetlenné teszi az első bejelentkezést. Ez a form
 * csak addig érhető el, amíg a rendszerben egyetlen csapattag sincs -
 * utána a /setup oldal automatikusan /login-ra irányít.
 */
export async function bootstrapFirstAdminAction(formData: FormData) {
  const existing = await prisma.teamMember.count();
  if (existing > 0) {
    redirect("/login?error=already_setup");
  }

  const orgName = String(formData.get("orgName") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!orgName || !name || !email || password.length < 6 || password !== confirmPassword) {
    redirect("/setup?error=1");
  }

  const org = await prisma.organization.create({ data: { name: orgName } });
  const passwordHash = await hashPassword(password);
  const member = await prisma.teamMember.create({
    data: {
      organizationId: org.id,
      name,
      email,
      passwordHash,
      jobRole: "Admin",
      systemRole: "ADMIN",
    },
  });

  await createStaffSession(member.id, member.organizationId, member.systemRole);
  redirect("/admin");
}
