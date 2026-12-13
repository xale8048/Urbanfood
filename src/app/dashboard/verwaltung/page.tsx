import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/access";
import { prisma } from "@/lib/db";
import AdminManager from "./admin-manager";

export const dynamic = "force-dynamic";

export default async function AdministrationPage() {
  if (!(await requireAdmin())) redirect("/dashboard");
  const [vendors, users] = await Promise.all([
    prisma.vendor.findMany({ orderBy: { name: "asc" } }),
    prisma.user.findMany({
      select: { id: true, email: true, role: true, vendorId: true, active: true },
      orderBy: { email: "asc" },
    }),
  ]);
  return (
    <>
      <h1>Betreiber und Benutzer</h1>
      <p>Deaktivierte Foodstände erscheinen nicht öffentlich. Deaktivierte Benutzer können sich nicht mehr anmelden.</p>
      <AdminManager vendors={vendors} users={users} />
    </>
  );
}
