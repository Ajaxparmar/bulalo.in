import "server-only";

import { createSession, verifyPassword } from "@/app/lib/auth";
import { phoneLookupCandidates } from "@/app/lib/phone";
import { prisma } from "@/app/lib/prisma";

const invalidLogin = "/login?error=" + encodeURIComponent("Invalid phone number, email or password.");

async function findAccount(identifier: string) {
  if (!identifier.includes("@")) {
    return prisma.user.findFirst({
      where: { phone: { in: phoneLookupCandidates(identifier) } },
    });
  }

  // Email is optional and not unique. Only an unambiguous admin email can sign in.
  // Prisma's case-insensitive MongoDB filter treats characters such as + as regex.
  const admins = await prisma.user.findMany({
    where: { role: "ADMIN" },
    select: { id: true, email: true },
  });
  const email = identifier.toLowerCase();
  const matches = admins.filter((admin) => admin.email?.trim().toLowerCase() === email);
  if (matches.length !== 1) return null;

  return prisma.user.findUnique({
    where: { id: matches[0].id, role: "ADMIN", email: matches[0].email },
  });
}

export async function loginDestination(formData: FormData) {
  // Keep accepting the phone field from existing API clients.
  const identifier = String(formData.get("identifier") || formData.get("email") || formData.get("phone") || "").trim();
  const password = String(formData.get("password") || "");
  if (!identifier || !password) return invalidLogin;

  const user = await findAccount(identifier);
  if (!user?.isActive || !verifyPassword(password, user.passwordHash)) {
    return invalidLogin;
  }

  await createSession(user.id);
  if (user.role === "ADMIN") return "/admin?welcome=1";

  const pendingPayment = await prisma.payment.findFirst({
    where: {
      userId: user.id,
      status: { in: ["CREATED", "AUTHORIZED", "FAILED"] },
      business: { is: { status: "PENDING_PAYMENT" } },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  const destination = pendingPayment ? `/register/payment/${pendingPayment.id}` : "/dashboard";
  return destination + "?welcome=1";
}
