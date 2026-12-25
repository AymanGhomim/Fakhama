import { redirect } from "next/navigation";
import { signOutAdmin } from "./actions";
import { AdminDashboard } from "./dashboard";
import { getAdminContext } from "../../lib/admin-auth";

export const metadata = { title: "لوحة الإدارة | فخامة" };

export default async function AdminPage() {
  const context = await getAdminContext();
  if (!context.configured) redirect("/admin/login?error=setup");
  if (!context.user) redirect("/admin/login");
  if (!context.isAdmin) redirect("/admin/login?error=not-admin");
  return <AdminDashboard email={context.user.email ?? ""} signOutAction={signOutAdmin} />;
}
