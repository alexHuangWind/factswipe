import { hasAdminSession } from "@/lib/admin-auth";
import { AdminCardsPage } from "./AdminCardsPage";
import { AdminLogin } from "./AdminLogin";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authorized = await hasAdminSession();

  if (!authorized) {
    return <AdminLogin />;
  }

  return <AdminCardsPage />;
}
