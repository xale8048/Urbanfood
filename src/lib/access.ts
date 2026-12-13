import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function currentDatabaseUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  return prisma.user.findUnique({ where: { id: session.user.id } });
}

export async function requireAdmin() {
  const user = await currentDatabaseUser();
  return user?.active && user.role === "ADMIN" ? user : null;
}

export async function requireStaff() {
  const user = await currentDatabaseUser();
  return user?.active && (user.role === "ADMIN" || user.role === "VENDOR") ? user : null;
}
